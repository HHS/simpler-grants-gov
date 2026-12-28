"""``$each {items, return?}``: each item of a list replaced by ``return``, read against the
item. An item ``return`` gives MISSING for is MISSING_ENTRY, so items keep their positions.
MISSING for no list."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_value, object_argument
from src.form_schema.expression.missing import MISSING, MISSING_ENTRY


def evaluate_each(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "items")
    items = list_value(context.evaluate(argument["items"], "items"), context)
    if items is None:
        return MISSING
    if "return" not in argument:
        return items
    mapped = (
        context.evaluate(argument["return"], f"return[{i}]", item, i)
        for i, item in enumerate(items)
    )
    return [MISSING_ENTRY if value is MISSING else value for value in mapped]
