"""``$round {value, places?}``: a number rounded half away from zero to ``places`` decimal
places, 0 by default. MISSING for MISSING and ``None`` for ``null``. Any other value that isn't
a number or a decimal string, such as ``""``, is an error, and so are negative ``places``."""

from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from src.form_schema.expression.context import Context
from src.form_schema.expression.handlers.arguments import object_argument
from src.form_schema.expression.missing import MISSING
from src.form_schema.expression.values import to_decimal


def evaluate_round(argument: Any, context: Context) -> Any:
    argument = object_argument(argument, context, "value")
    places = argument.get("places", 0)
    if isinstance(places, bool) or not isinstance(places, int) or places < 0:
        raise context.error("places must be a whole number, 0 or more")
    value = context.evaluate(argument["value"], "value")
    if value is MISSING or value is None:
        return value
    amount = to_decimal(value)
    if amount is None:
        raise context.error(f"expected a number, not {value!r}")
    return amount.quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)
