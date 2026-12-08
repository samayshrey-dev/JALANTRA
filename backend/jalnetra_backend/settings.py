import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import urlparse

BASE_DIR = Path(__file__).resolve().parent.parent


def _env_bool(name, default=False):
    val = os.environ.get(name)
    if val is None:
        return default
    return str(val).strip().lower() in ('1', 'true', 'yes', 'on')


def _parse_database_url(url_str):
    parsed = urlparse(url_str)
    scheme = parsed.scheme.lower()
    if scheme in ('postgis', 'postgres', 'postgresql'):
        engine = 'django.contrib.gis.db.backends.postgis'
    else:
        raise ValueError(f"Unsupported DATABASE_URL scheme: {scheme}")
    return {
        'ENGINE': engine,
        'NAME': parsed.path.lstrip('/'),
        'USER': parsed.username or '',
        'PASSWORD': parsed.password or '',
        'HOST': parsed.hostname or 'localhost',
        'PORT': str(parsed.port or 5432),
        'CONN_MAX_AGE': int(os.environ.get('DB_CONN_MAX_AGE', '60')),
    }


SECRET_KEY = os.environ.get(
    'DJANGO_SECRET_KEY',
    'insecure-dev-only-override-via-env-before-production',
)
DEBUG = _env_bool('DJANGO_DEBUG', default=True)

ALLOWED_HOSTS = [
    h.strip()
    for h in os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1,backend').split(',')
    if h.strip()
]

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
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        'CORS_ALLOWED_ORIGINS',
        'http://localhost:5173,http://127.0.0.1:5173',
    ).split(',')
    if origin.strip()
]
CORS_ALLOW_CREDENTIALS = True

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
        'rest_framework.authentication.SessionAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_FILTER_BACKENDS': (
        'django_filters.rest_framework.DjangoFilterBackend',
    ),
    'EXCEPTION_HANDLER': 'jalnetra_backend.exceptions.standardized_exception_handler',
    'URL_FORMAT_OVERRIDE': None,
}

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=60),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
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
    'ALLOW_DEMO_PUBLIC_WRITES': _env_bool('ALLOW_DEMO_PUBLIC_WRITES', default=True),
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
