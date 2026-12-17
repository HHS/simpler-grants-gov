"""``$when {condition, then, else?}``: ``then`` when ``condition`` is ``true``, otherwise
``else``, or MISSING without one."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING


def evaluate_when(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "condition", "then")
    return choose_branch(
        argument, context, context.evaluate(argument["condition"], "condition") is True
    )


def choose_branch(argument: dict[str, Any], context: Context, condition_holds: bool) -> Any:
    """Return the value of ``then`` or ``else``, as ``condition_holds``."""
    if condition_holds:
        return context.evaluate(argument["then"], "then")
    if "else" in argument:
        return context.evaluate(argument["else"], "else")
    return MISSING
