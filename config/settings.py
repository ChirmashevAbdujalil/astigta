"""Sozlamalar. Serverga xos hamma narsa .env faylida (namuna: .env.example)."""
import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_env(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


_load_env(BASE_DIR / ".env")


def env(name: str, default: str = "") -> str:
    return os.environ.get(name) or default


def _secret_key(folder: Path) -> str:
    """Kalit .env da bo'lmasa, bir marta yaratilib, DATA_DIR ichida saqlanadi."""
    path = folder / "secret.key"
    try:
        with open(path, "x", encoding="ascii", opener=lambda p, f: os.open(p, f, 0o600)) as f:
            f.write(secrets.token_urlsafe(50))
    except FileExistsError:
        pass
    return path.read_text(encoding="ascii").strip()


DEBUG = env("DEBUG") == "1"  # faqat o'z kompyuteringizda
HTTPS = env("HTTPS", "0" if DEBUG else "1") == "1"
TRUST_PROXY = env("TRUST_PROXY") == "1"  # faqat nginx orqasida (VDS)
DATA_DIR = Path(env("DATA_DIR", str(BASE_DIR / "data")))
DATA_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
SECRET_KEY = env("SECRET_KEY") or _secret_key(DATA_DIR)

DOMAINS = [d.strip().lower() for d in env("DOMAIN").split(",") if d.strip()]
ALLOWED_HOSTS = [h for d in DOMAINS for h in (d, "www." + d)]
if DEBUG:
    ALLOWED_HOSTS.append("*")  # telefondan Wi-Fi orqali sinash uchun
CSRF_TRUSTED_ORIGINS = ["https://" + h for h in ALLOWED_HOSTS if h != "*"]

INSTALLED_APPS = [
    "django.contrib.admin", "django.contrib.auth", "django.contrib.contenttypes",
    "django.contrib.sessions", "django.contrib.messages",
    "whitenoise.runserver_nostatic",  # runserver ham "no-cache" bersin: git pull dan keyin brauzer eski faylni ishlatmaydi
    "django.contrib.staticfiles",
    "apps.core", "apps.accounts", "apps.game", "apps.social", "apps.live",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "DIRS": [BASE_DIR / "templates"],
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request", "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages"]},
}]

# ---------------------------------------------------------------- baza
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
DB_ENGINE = env("DB_ENGINE", "sqlite")
if DB_ENGINE == "sqlite":
    DATABASES = {"default": {
        "ENGINE": "django.db.backends.sqlite3", "NAME": DATA_DIR / "asti.sqlite3",
        "OPTIONS": {"timeout": 20, "transaction_mode": "IMMEDIATE",
                    "init_command": "PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL;"},
    }}
elif DB_ENGINE in ("mysql", "postgresql"):
    DATABASES = {"default": {
        "ENGINE": "django.db.backends." + DB_ENGINE, "NAME": env("DB_NAME"), "USER": env("DB_USER"),
        "PASSWORD": env("DB_PASSWORD"), "HOST": env("DB_HOST", "localhost"), "PORT": env("DB_PORT"),
    }}
    if DB_ENGINE == "mysql":
        import pymysql

        pymysql.version_info = (2, 2, 7, "final", 0)  # Django mysqlclient versiyasini so'raydi
        pymysql.install_as_MySQLdb()
        DATABASES["default"]["OPTIONS"] = {"charset": "utf8mb4"}
else:
    raise RuntimeError("DB_ENGINE: sqlite, mysql yoki postgresql bo'lsin.")

# ---------------------------------------------------------------- hisob va xavfsizlik
AUTH_USER_MODEL = "accounts.Player"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.ScryptPasswordHasher",
                    "django.contrib.auth.hashers.PBKDF2PasswordHasher"]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}}]
SESSION_COOKIE_AGE = 30 * 86400
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = SECURE_SSL_REDIRECT = HTTPS
if TRUST_PROXY:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"

# ---------------------------------------------------------------- pochta (parolni tiklash uchun, ixtiyoriy)
EMAIL_HOST = env("EMAIL_HOST")
EMAIL_PORT = int(env("EMAIL_PORT", "465"))
EMAIL_HOST_USER = env("EMAIL_USER")
EMAIL_HOST_PASSWORD = env("EMAIL_PASSWORD")
EMAIL_USE_SSL = EMAIL_PORT == 465
EMAIL_USE_TLS = EMAIL_PORT == 587
EMAIL_TIMEOUT = 10
DEFAULT_FROM_EMAIL = SERVER_EMAIL = EMAIL_HOST_USER or "asti@localhost"
if env("EMAIL_BACKEND"):
    EMAIL_BACKEND = env("EMAIL_BACKEND")
PASSWORD_RESET_TIMEOUT = 3 * 3600

# ---------------------------------------------------------------- til va fayllar
LANGUAGE_CODE = "uz"
TIME_ZONE = "Asia/Tashkent"
USE_TZ = USE_I18N = True
LOCALE_PATHS = [BASE_DIR / "locale"]  # admin paneldagi tarjima qilinmagan so'zlar

STATIC_URL = "/static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
# cPanel'da domen papkasi ichidagi "static" ko'rsatilsa, fayllarni Python emas, veb-serverning o'zi beradi
STATIC_ROOT = Path(env("STATIC_ROOT", str(BASE_DIR / "staticfiles")))
STORAGES = {"default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
            "staticfiles": {"BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"}}


def _cache_header(headers, path, url):
    headers["Cache-Control"] = ("public, max-age=2592000" if "/vendor/" in url else
                                "public, max-age=86400" if "/city/" in url else "no-cache")


WHITENOISE_ADD_HEADERS_FUNCTION = _cache_header

LOGGING = {
    "version": 1, "disable_existing_loggers": False,
    "formatters": {"f": {"format": "{asctime} {levelname} {name}: {message}", "style": "{"}},
    "handlers": {
        "console": {"class": "logging.StreamHandler", "formatter": "f"},
        "file": {"class": "logging.handlers.RotatingFileHandler", "filename": DATA_DIR / "xatolar.log", "formatter": "f",
                 "maxBytes": 1_000_000, "backupCount": 3, "encoding": "utf-8", "delay": True, "level": "ERROR"},
    },
    "root": {"handlers": ["console", "file"], "level": "WARNING"},
    "loggers": {"django": {"handlers": [], "propagate": True}, "django.server": {"level": "WARNING"}},
}
