"""One shape for every "no": a code for programs, a message for people, a hint for what to do."""

from api.schemas import ErrorDetail, ErrorOutput

HINTS = {
    "allergen": "Pick another dish. This cannot be overridden.",
    "allergen_unknown": "Pick a dish whose allergens are listed.",
    "diet": "Pick a dish that fits the user's diet. This cannot be overridden.",
    "out_of_area": "Search again: results only include restaurants that deliver to the user.",
    "closed": "Pick a restaurant where accepting_orders is true.",
    "over_budget": "Pick something cheaper or fewer items. "
    "Only send a higher max_total if the user asks for one.",
    "empty_cart": "Add dishes with add_to_cart first.",
}

# Every reason place_order can refuse a confirmation has the same fix.
PREVIEW_AGAIN = "Call preview_order again, show the user the new preview and wait for their yes."


class Refusal(Exception):
    def __init__(self, code: str, message: str, hint: str | None = None) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.hint = hint or HINTS[code]

    def to_output(self) -> ErrorOutput:
        detail = ErrorDetail(code=self.code, message=self.message, hint=self.hint)
        return ErrorOutput(error=detail)
