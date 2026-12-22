"""ExpressionError: an expression that can't be evaluated, and its location."""


class ExpressionError(ValueError):
    """An expression that can't be evaluated, such as a ``$lookup`` value that's a list.

    ``location`` is the expression's place in the document, such as
    ``$.Root.Kind.$lookup``, and the message starts with it.
    """

    def __init__(self, location: str, message: str):
        super().__init__(f"{location}: {message}")
        self.location = location
