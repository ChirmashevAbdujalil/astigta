"""JSON API uchun umumiy qism: so'rovni o'qish, tekshirish va xatoni qaytarish."""
import functools
import json
import logging
import re
from urllib.parse import urlsplit

from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt

log = logging.getLogger("asti")
MAX_BODY = 65536


class ApiError(Exception):
    def __init__(self, code: int, message: str):
        super().__init__(message)
        self.code, self.message = code, message


def api(method: str = "POST", role: str = ""):
    """role: "" — hammaga, "any" — kirgan odamga, "player" — faqat o'yinchiga.

    CSRF tokeni o'rniga: faqat application/json va o'z saytimizdan kelgan so'rov qabul qilinadi.
    """
    def decorate(view):
        @csrf_exempt
        @functools.wraps(view)
        def wrapped(request, *args, **kwargs):
            try:
                if request.method != method:
                    raise ApiError(405, "Noto‘g‘ri so‘rov.")
                if method == "POST":
                    request.data = read_body(request)
                if role and not request.user.is_authenticated:
                    raise ApiError(401, "Avval hisobingizga kiring.")
                if role == "player" and request.user.is_staff:
                    raise ApiError(403, "Bu bo‘lim o‘yinchi hisobi uchun.")
                data, code = view(request, *args, **kwargs), 200
            except ApiError as e:
                data, code = {"error": e.message}, e.code
            except Exception:
                log.exception("API xatosi: %s", request.path)
                data, code = {"error": "Serverda xato. Qayta urinib ko‘ring."}, 500
            response = JsonResponse(data, safe=False, status=code, json_dumps_params={"ensure_ascii": False})
            response["Cache-Control"] = "no-store"
            return response
        return wrapped
    return decorate


def client_ip(request) -> str:
    direct = request.META.get("REMOTE_ADDR") or ""
    if settings.TRUST_PROXY:
        return request.headers.get("x-forwarded-for", "").split(",")[-1].strip() or direct
    return direct


# --- so'rovni o'qish
def _reject_constant(_):
    raise ValueError("NaN/Infinity")


def _finite(text):
    value = float(text)
    if value in (float("inf"), float("-inf")):  # masalan 1e999: bazadagi JSON'ni buzadi
        raise ValueError("cheksiz son")
    return value


def _scrub(value):
    """Bazalar qabul qilmaydigan belgilarni (yarim surrogat, NUL) olib tashlaydi."""
    if isinstance(value, str):
        return value.encode("utf-8", "ignore").decode().replace("\0", "")
    if isinstance(value, list):
        return [_scrub(v) for v in value]
    if isinstance(value, dict):
        return {_scrub(k): _scrub(v) for k, v in value.items()}
    return value


def parse_json(raw):
    return _scrub(json.loads(raw, parse_constant=_reject_constant, parse_float=_finite))


def read_body(request) -> dict:
    if request.content_type != "application/json":
        raise ApiError(415, "JSON kerak.")
    origin = request.headers.get("origin")
    if origin and urlsplit(origin).netloc != request.get_host():
        raise ApiError(403, "Begona sahifadan so‘rov.")
    size = request.META.get("CONTENT_LENGTH") or "0"
    if not size.isdigit() or int(size) > MAX_BODY or len(request.body) > MAX_BODY:
        raise ApiError(413, "So‘rov juda katta.")
    try:
        data = parse_json(request.body or b"{}")
    except (ValueError, RecursionError):
        raise ApiError(400, "Noto‘g‘ri so‘rov.") from None
    if not isinstance(data, dict):
        raise ApiError(400, "Noto‘g‘ri so‘rov.")
    return data


def to_int(value) -> int:
    """Xavfsiz butun son: noto'g'ri qiymat 0 bo'ladi."""
    ok = isinstance(value, (int, str)) and not isinstance(value, bool) and re.fullmatch(r"[0-9]{1,15}", str(value)[:20])
    return int(value) if ok else 0


def clean_text(value, maximum: int, label: str, minimum: int = 1) -> str:
    text = " ".join(re.sub(r"[\x00-\x1f\x7f]", " ", value if isinstance(value, str) else "").split())
    if len(text) < minimum:
        raise ApiError(400, f"{label}: to‘ldiring.")
    if len(text) > maximum:
        raise ApiError(400, f"{label}: juda uzun.")
    return text
