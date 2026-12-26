"""Parol, sessiya, so'rov tekshiruvlari va urinish cheklovlari."""
import asyncio
import hashlib
import hmac
import json
import re
import secrets
import time
from urllib.parse import urlsplit

from . import config, db

DAY = 86400


class ApiError(Exception):
    def __init__(self, code: int, message: str):
        super().__init__(message)
        self.code, self.message = code, message


# --- parol (scrypt)
def _scrypt(password: str, salt: bytes) -> bytes:
    return hashlib.scrypt(password.encode("utf-8", "surrogatepass"), salt=salt, n=16384, r=8, p=1, dklen=32)


def hash_password_sync(password: str) -> str:
    salt = secrets.token_bytes(16)
    return f"{salt.hex()}:{_scrypt(password, salt).hex()}"


def check_password_sync(password: str, stored: str) -> bool:
    salt, key = stored.split(":")
    return hmac.compare_digest(_scrypt(password, bytes.fromhex(salt)), bytes.fromhex(key))


async def hash_password(password: str) -> str:
    return await asyncio.to_thread(hash_password_sync, password)


async def check_password(password: str, stored: str) -> bool:
    return await asyncio.to_thread(check_password_sync, password, stored)


# Login topilmaganda ham bir xil vaqt ketishi uchun
DUMMY_HASH = hash_password_sync("x")


# --- cheklovlar
_hits = {}


def limit(key: str, count: int, seconds: float) -> None:
    t = time.monotonic()
    n, end = _hits.get(key, (0, 0))
    if end < t:
        n, end = 0, t + seconds
    _hits[key] = (n + 1, end)
    if n + 1 > count:
        raise ApiError(429, "Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘ring.")


def cleanup() -> None:
    t = time.monotonic()
    for key in [k for k, (_, end) in _hits.items() if end < t]:
        del _hits[key]
    db.run("DELETE FROM sessions WHERE exp<?", db.now())


def client_ip(request) -> str:
    direct = request.client.host if request.client else ""
    if config.TRUST_PROXY:
        return request.headers.get("x-forwarded-for", "").split(",")[-1].strip() or direct
    return direct


# --- sessiya
def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_user(conn):
    """conn — Request yoki WebSocket."""
    token = conn.cookies.get("sid")
    if not token or not re.fullmatch(r"[\w-]{20,100}", token, re.ASCII):
        return None
    return db.one("SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.exp>?",
                  _digest(token), db.now())


def require_user(request):
    user = current_user(request)
    if not user:
        raise ApiError(401, "Avval hisobingizga kiring.")
    return user


def require_admin(request):
    user = require_user(request)
    if user["role"] != "admin":
        raise ApiError(403, "Bu bo‘lim faqat admin uchun.")
    return user


def set_cookie(response, value: str, age: int) -> None:
    response.set_cookie("sid", value, max_age=age, path="/", httponly=True, samesite="lax",
                        secure=not config.INSECURE_HTTP)


def open_session(response, user) -> None:
    token, days = secrets.token_urlsafe(32), 1 if user["role"] == "admin" else 30
    t = db.now()
    db.run("INSERT INTO sessions VALUES(?,?,?)", _digest(token), user["id"], t + days * DAY * 1000)
    db.run("UPDATE users SET seen=? WHERE id=?", t, user["id"])
    set_cookie(response, token, days * DAY)


def close_session(request, response) -> None:
    token = request.cookies.get("sid")
    if token:
        db.run("DELETE FROM sessions WHERE token=?", _digest(token))
    set_cookie(response, "", 0)


# --- so'rovni o'qish
def same_host(conn, required: bool = False) -> bool:
    origin = conn.headers.get("origin")
    if not origin:
        return not required
    try:
        return urlsplit(origin).netloc == conn.headers.get("host")
    except ValueError:
        return False


def _reject_constant(_):
    raise ValueError("NaN/Infinity")


def _finite(text):
    value = float(text)
    if value in (float("inf"), float("-inf")):  # masalan 1e999: bazadagi JSON'ni buzadi
        raise ValueError("cheksiz son")
    return value


def parse_json(raw):
    return json.loads(raw, parse_constant=_reject_constant, parse_float=_finite)


async def read_body(request) -> dict:
    if not request.headers.get("content-type", "").startswith("application/json"):
        raise ApiError(415, "JSON kerak.")
    if not same_host(request):
        raise ApiError(403, "Begona sahifadan so‘rov.")
    raw = bytearray()
    async for chunk in request.stream():
        raw += chunk
        if len(raw) > 65536:
            raise ApiError(413, "So‘rov juda katta.")
    try:
        data = parse_json(bytes(raw) or b"{}")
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
    text = value if isinstance(value, str) else ""
    text = text.encode("utf-8", "ignore").decode()
    text = " ".join(re.sub(r"[\x00-\x1f\x7f]", " ", text).split())
    if len(text) < minimum:
        raise ApiError(400, f"{label}: to‘ldiring.")
    if len(text) > maximum:
        raise ApiError(400, f"{label}: juda uzun.")
    return text


def clean_password(value) -> str:
    if not isinstance(value, str) or not 8 <= len(value) <= 100:
        raise ApiError(400, "Parol kamida 8 belgi bo‘lsin.")
    return value
