from rest_framework.exceptions import ValidationError
from rest_framework.views import exception_handler as drf_exception_handler


def exception_handler(exc, context):
    """Give every API error one shape: {"error": {"code", "message", "fields"}}."""
    response = drf_exception_handler(exc, context)
    if response is None:
        return None

    if isinstance(exc, ValidationError):
        fields = response.data if isinstance(response.data, dict) else {}
        general = fields.pop("non_field_errors", None) if fields else response.data
        error = {
            "code": "validation_error",
            "message": str(general[0]) if general else "Check the highlighted fields.",
            "fields": fields,
        }
    else:
        detail = response.data.get("detail", "Request failed.")
        error = {
            "code": getattr(detail, "code", "error"),
            "message": str(detail),
            "fields": {},
        }
    response.data = {"error": error}
    return response
