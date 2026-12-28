"""The shared words: one handler per ``$`` word, registered in ``WORDS``.

$get        the value at a path, or ``$$INDEX``, an item's position
$literal    its argument, unevaluated
$is         whether ``left operator right`` holds, with both sides read ``as`` a type
$and        whether every condition holds
$or         whether any condition holds
$not        whether a condition doesn't hold
$exists     whether a value isn't MISSING
$each       each item of a list, mapped
$filter     the items of a list a condition holds for
$count      the number of a list's items
$if         ``then`` or ``else``, as a condition holds
$lookup     the entry of ``in`` keyed by a value, or ``else``
$sum        the sum of a list's numbers
$subtract   ``value`` minus each of ``minus``
$multiply   the product of a list's numbers
$divide     ``value`` divided by ``by``
$round      a number rounded half away from zero
$transform  a value changed by a function in ``value_transformers``
"""

from collections.abc import Mapping
from types import MappingProxyType

from src.form_schema.expression.context import Handler
from src.form_schema.expression.handlers.arithmetic import (
    evaluate_divide,
    evaluate_multiply,
    evaluate_subtract,
    evaluate_sum,
)
from src.form_schema.expression.handlers.branch import evaluate_if
from src.form_schema.expression.handlers.comparison import evaluate_is
from src.form_schema.expression.handlers.count import evaluate_count
from src.form_schema.expression.handlers.each import evaluate_each
from src.form_schema.expression.handlers.exists import evaluate_exists
from src.form_schema.expression.handlers.filter import evaluate_filter
from src.form_schema.expression.handlers.get import evaluate_get
from src.form_schema.expression.handlers.literal import evaluate_literal
from src.form_schema.expression.handlers.logic import evaluate_and, evaluate_not, evaluate_or
from src.form_schema.expression.handlers.lookup import evaluate_lookup
from src.form_schema.expression.handlers.round import evaluate_round
from src.form_schema.expression.handlers.transform import evaluate_transform

WORDS: Mapping[str, Handler] = MappingProxyType(
    {
        "$get": evaluate_get,
        "$literal": evaluate_literal,
        "$is": evaluate_is,
        "$and": evaluate_and,
        "$or": evaluate_or,
        "$not": evaluate_not,
        "$exists": evaluate_exists,
        "$each": evaluate_each,
        "$filter": evaluate_filter,
        "$count": evaluate_count,
        "$if": evaluate_if,
        "$lookup": evaluate_lookup,
        "$sum": evaluate_sum,
        "$subtract": evaluate_subtract,
        "$multiply": evaluate_multiply,
        "$divide": evaluate_divide,
        "$round": evaluate_round,
        "$transform": evaluate_transform,
    }
)
