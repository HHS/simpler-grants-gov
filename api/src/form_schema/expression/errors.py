"""ExpressionError: an expression that can't be evaluated, and its location."""


class ExpressionError(ValueError):
    """An expression that can't be evaluated, such as a ``$match`` value with no case.

    ``location`` is the expression's place in the document, such as
    ``$.Root.Kind.$match``, and the message starts with it.
    """

    def __init__(self, location: str, message: str):
        super().__init__(f"{location}: {message}")
        self.location = location
