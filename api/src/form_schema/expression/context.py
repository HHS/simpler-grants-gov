"""The evaluation context: the scope and root a word reads, its location, and its vocabulary.

A handler receives its argument and a ``Context``, and calls ``context.evaluate`` for each
input that is itself an expression.
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass, replace
from typing import Any

from src.form_schema.expression.errors import ExpressionError
from src.form_schema.expression.missing import MISSING, MISSING_ENTRY

Handler = Callable[[Any, "Context"], Any]
"""A ``$`` word: ``handler(argument, context)`` returns its value, or MISSING."""

Transform = Callable[[Any, dict[str, Any]], Any]
"""A function ``$transform`` calls by name: ``transform(value, params)`` returns the new
value."""

Transforms = Mapping[str, Transform]
"""The functions ``$transform`` can call, by name, such as ``"boolean_to_yes_no"``."""

ObjectBuilder = Callable[[dict[str, Any], "Context"], Any]
"""Evaluate an object with no ``$`` key: ``build(node, context)`` returns its value."""

_SAME_SCOPE: Any = object()


@dataclass(frozen=True)
class Vocabulary:
    """The words an evaluation accepts, and how it evaluates an object that isn't a word.

    Fields:
        words: each ``$`` word's handler, by name, such as ``"$get"``.
        build_object: evaluates an object with no ``$`` key, such as an output structure.
    """

    words: Mapping[str, Handler]
    build_object: ObjectBuilder


@dataclass(frozen=True)
class Context:
    """Where an expression is evaluated.

    Fields:
        scope: the value paths are read from: the data, or an item inside ``$each`` and
            ``$filter``.
        root: the data the evaluation started with, which ``$$INPUT`` paths read.
        index: the item's position in the innermost ``$each`` or ``$filter``, which ``$$INDEX``
            reads, or MISSING outside one.
        location: the expression's place in the document, such as ``$.total.$sum[1]``.
        vocabulary: the words and object builder in use.
        transforms: the functions ``$transform`` calls, by name.
    """

    scope: Any
    root: Any
    location: str
    vocabulary: Vocabulary
    transforms: Transforms
    index: Any = MISSING

    def evaluate(
        self, expression: Any, step: str, scope: Any = _SAME_SCOPE, index: Any = _SAME_SCOPE
    ) -> Any:
        """Return the value of ``expression``, found at ``step`` below this location. Read it
        against ``scope`` and ``index`` when given, such as a list item and its position, or
        else this context's. A MISSING_ENTRY item is MISSING."""
        if scope is MISSING_ENTRY:
            scope = MISSING
        child = replace(
            self,
            scope=self.scope if scope is _SAME_SCOPE else scope,
            index=self.index if index is _SAME_SCOPE else index,
            location=(
                f"{self.location}{step}" if step.startswith("[") else f"{self.location}.{step}"
            ),
        )
        return child.value_of(expression)

    def value_of(self, expression: Any) -> Any:
        """Return the value of ``expression`` at this location.

        A list's entries are evaluated in place, and an entry with no value becomes
        MISSING_ENTRY at its position. An object with one ``$`` key goes to that word's handler, and
        any other object to ``build_object``. Anything else is a literal.
        """
        if isinstance(expression, list):
            entries = (self.evaluate(entry, f"[{i}]") for i, entry in enumerate(expression))
            return [MISSING_ENTRY if entry is MISSING else entry for entry in entries]
        if not isinstance(expression, dict):
            return expression

        words = [key for key in expression if key.startswith("$")]
        if not words:
            return self.vocabulary.build_object(expression, self)
        if len(expression) != 1:
            raise self.error(f"a $ word must be the object's only key: {sorted(expression)}")
        handler = self.vocabulary.words.get(words[0])
        if handler is None:
            raise self.error(f"unknown word: {words[0]}")
        return handler(expression[words[0]], replace(self, location=f"{self.location}.{words[0]}"))

    def error(self, message: str) -> ExpressionError:
        """Return an ``ExpressionError`` at this location."""
        return ExpressionError(self.location, message)
