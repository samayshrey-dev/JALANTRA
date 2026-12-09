import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import urlparse
from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def _env_bool(name, default=False):
    val = os.environ.get(name)
    if val is None:
        return default
    return str(val).strip().lower() in ('1', 'true', 'yes', 'on')


def _env_list(name, default_csv=''):
    raw = os.environ.get(name, default_csv)
    return [item.strip() for item in raw.split(',') if item.strip()]


def _parse_database_url(url_str):
    parsed = urlparse(url_str)
    scheme = parsed.scheme.lower()
    if scheme in ('postgis', 'postgres', 'postgresql'):
        engine = 'django.contrib.gis.db.backends.postgis'
    else:
        raise ValueError(f"Unsupported DATABASE_URL scheme: {scheme}")

    statement_timeout_ms = int(os.environ.get('DB_STATEMENT_TIMEOUT_MS', '30000'))
    connect_timeout_s = int(os.environ.get('DB_CONNECT_TIMEOUT_S', '5'))

    return {
        'ENGINE': engine,
        'NAME': parsed.path.lstrip('/'),
        'USER': parsed.username or '',
        'PASSWORD': parsed.password or '',
        'HOST': parsed.hostname or 'localhost',
        'PORT': str(parsed.port or 5432),
        'CONN_MAX_AGE': int(os.environ.get('DB_CONN_MAX_AGE', '60')),
        'CONN_HEALTH_CHECKS': True,
        'OPTIONS': {
            'connect_timeout': connect_timeout_s,
            'options': f'-c statement_timeout={statement_timeout_ms}',
        },
    }


DEBUG = _env_bool('DJANGO_DEBUG', default=True)
SECRET_KEY = os.environ.get(
    'DJANGO_SECRET_KEY',
    'insecure-dev-only-override-via-env-before-production',
)

_WEAK_SECRET_PREFIXES = (
    'insecure-',
    'replace-with-',
    'jalnetra-local-dev-secret',
    'django-insecure-',
)
if not DEBUG:
    if (
        not SECRET_KEY
        or len(SECRET_KEY) < 32
        or any(SECRET_KEY.startswith(prefix) for prefix in _WEAK_SECRET_PREFIXES)
    ):
        raise ImproperlyConfigured(
            'DJANGO_SECRET_KEY must be set to a strong >=32-char secret when DJANGO_DEBUG=false.'
        )

ALLOWED_HOSTS = _env_list('ALLOWED_HOSTS', 'localhost,127.0.0.1,backend')
if not DEBUG and (not ALLOWED_HOSTS or '*' in ALLOWED_HOSTS):
    raise ImproperlyConfigured(
        'ALLOWED_HOSTS must explicitly enumerate production hostnames without "*" when DJANGO_DEBUG=false.'
    )

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django.contrib.gis',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'django_filters',
    'apps.users',
    'apps.locations',
    'apps.analytics',
    'apps.groundwater',
    'apps.scarcity',
    'apps.flooding',
    'apps.contamination',
    'apps.ml_engine',
    'apps.alerts',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'jalnetra_backend.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'jalnetra_backend.wsgi.application'
ASGI_APPLICATION = 'jalnetra_backend.asgi.application'

DEFAULT_DB_URL = os.environ.get(
    'DATABASE_URL',
    'postgis://jalnetra_user:jalnetra_dev_pass@db:5432/jalnetra_db',
)
DATABASES = {
    'default': _parse_database_url(DEFAULT_DB_URL),
}

AUTH_USER_MODEL = 'users.User'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'
os.makedirs(STATIC_ROOT, exist_ok=True)
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedStaticFilesStorage',
    },
}
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

CORS_ALLOWED_ORIGINS = _env_list(
    'CORS_ALLOWED_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173',
)
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOW_CREDENTIALS = True
CSRF_TRUSTED_ORIGINS = _env_list(
    'CSRF_TRUSTED_ORIGINS',
    'http://localhost:5173,http://127.0.0.1:5173',
)

# Transport, Cookie & Header Hardening (auto-strict when DJANGO_DEBUG=false, env-overridable)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
USE_X_FORWARDED_HOST = _env_bool('USE_X_FORWARDED_HOST', default=not DEBUG)
SECURE_SSL_REDIRECT = _env_bool('SECURE_SSL_REDIRECT', default=not DEBUG)
SESSION_COOKIE_SECURE = _env_bool('SESSION_COOKIE_SECURE', default=not DEBUG)
CSRF_COOKIE_SECURE = _env_bool('CSRF_COOKIE_SECURE', default=not DEBUG)
SESSION_COOKIE_HTTPONLY = True
CSRF_COOKIE_HTTPONLY = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_REFERRER_POLICY = 'same-origin'
SECURE_HSTS_SECONDS = int(os.environ.get('SECURE_HSTS_SECONDS', '31536000' if not DEBUG else '0'))
SECURE_HSTS_INCLUDE_SUBDOMAINS = _env_bool('SECURE_HSTS_INCLUDE_SUBDOMAINS', default=not DEBUG)
SECURE_HSTS_PRELOAD = _env_bool('SECURE_HSTS_PRELOAD', default=False)

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_PAGINATION_CLASS': 'jalnetra_backend.pagination.JalnetraPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
    ),
    'EXCEPTION_HANDLER': 'jalnetra_backend.exceptions.standardized_exception_handler',
    'URL_FORMAT_OVERRIDE': None,
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(
        minutes=int(os.environ.get('JWT_ACCESS_TOKEN_MINUTES', '15'))
    ),
    'REFRESH_TOKEN_LIFETIME': timedelta(
        days=int(os.environ.get('JWT_REFRESH_TOKEN_DAYS', '7'))
    ),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'filters': {
        'redact_sensitive': {
            '()': 'jalnetra_backend.logging_utils.SensitiveDataFilter',
        },
    },
    'formatters': {
        'structured': {
            'format': '%(asctime)s %(levelname)s [%(name)s] %(message)s',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'structured',
            'filters': ['redact_sensitive'],
        },
    },
    'root': {
        'handlers': ['console'],
        'level': os.environ.get('DJANGO_LOG_LEVEL', 'INFO'),
    },
    'loggers': {
        'django.request': {
            'handlers': ['console'],
            'level': 'WARNING',
            'propagate': False,
        },
        'jalnetra': {
            'handlers': ['console'],
            'level': os.environ.get('DJANGO_LOG_LEVEL', 'INFO'),
            'propagate': False,
        },
    },
}

# Domain & Integrity Configuration (AGENTS.md + .env.example)
JALNETRA_CONFIG = {
    'DEFAULT_STUDY_CITY': os.environ.get('DEFAULT_STUDY_CITY', 'Chennai'),
    'DEFAULT_STUDY_REGION': os.environ.get('DEFAULT_STUDY_REGION', 'Tamil Nadu, India'),
    'DEFAULT_ADMIN_AUTHORITY': os.environ.get(
        'DEFAULT_ADMIN_AUTHORITY', 'Greater Chennai Corporation'
    ),
    'DEFAULT_GEOJSON_CRS': os.environ.get('DEFAULT_GEOJSON_CRS', 'EPSG:4326'),
    'DEFAULT_LOCAL_PROJECTED_CRS': os.environ.get('DEFAULT_LOCAL_PROJECTED_CRS', ''),
    'ALLOW_MOCK_ML': _env_bool('ALLOW_MOCK_ML', default=True),
    'ALLOW_DEMO_PUBLIC_WRITES': _env_bool(
        'ALLOW_DEMO_PUBLIC_WRITES',
        default=DEBUG,
    ),
    'GIS_PROCESSED_DIR': os.environ.get('GIS_PROCESSED_DIR', ''),
    'ML_MODELS_DIR': os.environ.get(
        'ML_MODELS_DIR',
        str(BASE_DIR.parent / 'ml_integration' / 'artifacts'),
    ),
    'ML_CONTRACTS_DIR': os.environ.get(
        'ML_CONTRACTS_DIR',
        str(BASE_DIR.parent / 'ml_integration' / 'contracts'),
    ),
    'RISK_BANDS': {
        'low': (0.00, float(os.environ.get('RISK_BAND_LOW_MAX', '0.29'))),
        'moderate': (0.30, float(os.environ.get('RISK_BAND_MODERATE_MAX', '0.49'))),
        'high': (0.50, float(os.environ.get('RISK_BAND_HIGH_MAX', '0.74'))),
        'critical': (0.75, float(os.environ.get('RISK_BAND_CRITICAL_MAX', '1.00'))),
    },
}
