"""``$if {condition, then, else?}``: ``then`` when ``condition`` is ``true``, otherwise
``else``, or MISSING without one. A MISSING condition is ``false``, and any other value that
isn't a boolean is an error."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.handlers.logic import truth
from src.form_schema.expression.missing import MISSING


def evaluate_if(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "condition", "then")
    condition = context.evaluate(argument["condition"], "condition")
    return choose_branch(argument, context, truth(condition, context))


def choose_branch(argument: dict[str, Any], context: Context, condition_holds: bool) -> Any:
    """Return the value of ``then`` or ``else``, as ``condition_holds``."""
    if condition_holds:
        return context.evaluate(argument["then"], "then")
    if "else" in argument:
        return context.evaluate(argument["else"], "else")
    return MISSING
