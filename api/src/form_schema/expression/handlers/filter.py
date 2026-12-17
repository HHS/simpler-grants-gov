"""``$filter {items, where}``: the items of a list for which ``where``, read against each
item, is ``true``. An item ``where`` gives MISSING for is left out, and any other value that
isn't a boolean is an error. MISSING for no list."""

from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import list_value, object_argument
from src.form_schema.expression.handlers.logic import truth
from src.form_schema.expression.missing import MISSING


def evaluate_filter(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "items", "where")
    items = list_value(context.evaluate(argument["items"], "items"), context)
    if items is None:
        return MISSING
    return [
        item
        for i, item in enumerate(items)
        if truth(context.evaluate(argument["where"], f"where[{i}]", item, i), context)
    ]
