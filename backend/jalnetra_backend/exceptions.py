"""Standardized DRF error response formatting and DB failure resilience."""
import logging
from django.db import DatabaseError, IntegrityError, OperationalError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger('jalnetra.api')

ERROR_CODE_MAP = {
    400: 'validation_error',
    401: 'authentication_error',
    403: 'permission_denied',
    404: 'not_found',
    405: 'method_not_allowed',
    409: 'conflict_error',
    422: 'missing_domain_features',
    503: 'service_unavailable',
}


def standardized_exception_handler(exc, context):
    """Wrap DRF and database errors into `{"error": {"code", "message", "details"}}`."""
    if isinstance(exc, OperationalError):
        logger.error('Database operational failure on %s: %s', context.get('view'), exc)
        return api_error_response(
            'service_unavailable',
            'Database service is temporarily unavailable.',
            details=None,
            http_status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    if isinstance(exc, IntegrityError):
        logger.warning('Database integrity error on %s: %s', context.get('view'), exc)
        return api_error_response(
            'conflict_error',
            'Request conflicts with existing database constraints.',
            details=None,
            http_status=status.HTTP_409_CONFLICT,
        )

    if isinstance(exc, DatabaseError):
        logger.error('Database query failure on %s: %s', context.get('view'), exc)
        return api_error_response(
            'database_error',
            'A database error occurred while executing the request.',
            details=None,
            http_status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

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
