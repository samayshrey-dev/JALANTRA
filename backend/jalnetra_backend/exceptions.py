"""Standardized DRF error response formatting per docs/api_architecture.md."""
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler


ERROR_CODE_MAP = {
    400: 'validation_error',
    401: 'authentication_error',
    403: 'permission_denied',
    404: 'not_found',
    405: 'method_not_allowed',
    422: 'missing_domain_features',
}


def standardized_exception_handler(exc, context):
    """Wrap DRF errors into `{"error": {"code", "message", "details"}}`."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    code = ERROR_CODE_MAP.get(response.status_code, 'api_error')
    raw_data = response.data

    if isinstance(raw_data, dict) and 'error' in raw_data:
        return response

    message = 'Request failed.'
    details = raw_data

    if response.status_code == status.HTTP_400_BAD_REQUEST:
        message = 'Invalid input parameters.'
    elif isinstance(raw_data, dict) and 'detail' in raw_data:
        message = str(raw_data['detail'])
        details = None
    elif isinstance(raw_data, list) and raw_data:
        message = str(raw_data[0])

    response.data = {
        'error': {
            'code': code,
            'message': message,
            'details': details,
        }
    }
    return response


def api_error_response(code, message, details=None, http_status=status.HTTP_400_BAD_REQUEST):
    """Return a consistent structured error payload outside DRF validation hooks."""
    return Response(
        {
            'error': {
                'code': code,
                'message': message,
                'details': details,
            }
        },
        status=http_status,
    )
