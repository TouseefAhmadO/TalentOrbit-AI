import os
import secrets
from datetime import timedelta
from pathlib import Path
from urllib.parse import urlsplit

BASE = Path(__file__).resolve().parent

CLOUD = os.getenv("VERCEL") == "1" or os.getenv("HIREFLOW_PRODUCTION") == "1"
if CLOUD:
    SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
    if len(SECRET_KEY) < 50:
        raise ValueError("Use a random DJANGO_SECRET_KEY of at least 50 characters")
else:
    KEY_FILE = BASE / ".local-key"
    if not KEY_FILE.exists():
        KEY_FILE.touch(mode=0o600, exist_ok=False)
        KEY_FILE.write_text(secrets.token_urlsafe(48))
    SECRET_KEY = KEY_FILE.read_text().strip()
DEBUG = False
ALLOWED_HOSTS = ["127.0.0.1", "localhost"]
ROOT_URLCONF = "urls"
INSTALLED_APPS = ["django.contrib.auth", "django.contrib.contenttypes", "rest_framework", "hiring"]
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE / "db.sqlite3"}}
REST_FRAMEWORK = {
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
}
MIDDLEWARE = ["django.middleware.common.CommonMiddleware"]


INSTALLED_APPS += ["rest_framework_simplejwt.token_blacklist"]
REST_FRAMEWORK.update(
    DEFAULT_AUTHENTICATION_CLASSES=["rest_framework_simplejwt.authentication.JWTAuthentication"],
    DEFAULT_PERMISSION_CLASSES=["rest_framework.permissions.IsAuthenticated"],
    DEFAULT_THROTTLE_RATES={"anon": "30/minute"},
)
SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(minutes=5),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=1),
    "ROTATE_REFRESH_TOKENS": True,
    "BLACKLIST_AFTER_ROTATION": True,
    "CHECK_REVOKE_TOKEN": True,
}
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation." + name}
    for name in [
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    ]
]


if CLOUD:
    import dj_database_url

    DATABASES["default"] = dj_database_url.parse(os.environ["DATABASE_URL"], ssl_require=True)
    if DATABASES["default"]["ENGINE"] != "django.db.backends.postgresql":
        raise ValueError("Production requires PostgreSQL")
    DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True
    DATABASES["default"]["OPTIONS"]["prepare_threshold"] = None
elif os.getenv("HIREFLOW_SQLITE"):
    DATABASES["default"]["NAME"] = os.environ["HIREFLOW_SQLITE"]
elif os.getenv("PGDATABASE") or (BASE / ".pgsocket").exists():
    DATABASES["default"] = {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.getenv("PGDATABASE", "hireflow"),
        "HOST": os.getenv("PGHOST", str(BASE / ".pgsocket")),
        "PORT": os.getenv("PGPORT", "5432"),
        "USER": os.getenv("PGUSER", "hireflow"),
        "PASSWORD": os.getenv("PGPASSWORD", ""),
    }
TIME_ZONE = "UTC"

# Only explicitly selected workspaces use the configured SMTP account.
MAIL_ORGS = set(os.getenv("HIREFLOW_MAIL_ORGS", "").split(","))
EMAIL_HOST = os.getenv("SMTP_HOST", "")
EMAIL_PORT = int(os.getenv("SMTP_PORT", "587"))
EMAIL_HOST_USER = os.getenv("SMTP_USER", "")
EMAIL_HOST_PASSWORD = os.getenv("SMTP_PASSWORD", "")
DEFAULT_FROM_EMAIL = os.getenv("SMTP_FROM", EMAIL_HOST_USER)
EMAIL_USE_SSL = EMAIL_PORT == 465
EMAIL_USE_TLS = not EMAIL_USE_SSL
EMAIL_TIMEOUT = 10
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"quiet": {"class": "logging.NullHandler"}},
    "loggers": {
        "django.server": {"handlers": ["quiet"], "propagate": False},
        "django.request": {"handlers": ["quiet"], "propagate": False},
    },
}

ORIGIN = os.getenv("HIREFLOW_ORIGIN", "http://127.0.0.1:8210").rstrip("/")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
CRON_SECRET = os.getenv("HIREFLOW_CRON_SECRET", "")
REGISTRATION_EMAILS = {
    v.strip().lower() for v in os.getenv("HIREFLOW_EMAILS", "").split(",") if v.strip()
}
if CLOUD:
    if not ORIGIN.startswith("https://") or not urlsplit(ORIGIN).hostname:
        raise ValueError("Set HIREFLOW_ORIGIN to your HTTPS production URL")
    ALLOWED_HOSTS = [urlsplit(ORIGIN).hostname]
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SECURE_HSTS_SECONDS = 86400
    SECURE_REFERRER_POLICY = "no-referrer"
    CSRF_COOKIE_SECURE = SESSION_COOKIE_SECURE = True
    MIDDLEWARE = [
        "django.middleware.security.SecurityMiddleware",
        "django.middleware.csrf.CsrfViewMiddleware",
        "django.middleware.clickjacking.XFrameOptionsMiddleware",
    ] + MIDDLEWARE
REGISTRATION_CODE = os.getenv("HIREFLOW_REGISTRATION_CODE", "")
