"""Hub'ga ko'prik. Django bir nechta jarayonda ishlasa ham (cPanel, Passenger), hub bitta bo'lib qoladi.

Birinchi bo'lib hub.lock ni egallagan jarayon hub'ni o'zida yuritadi, qolganlari unga Unix socket orqali
murojaat qiladi. O'sha jarayon to'xtasa, qulf bo'shaydi va navbatdagi so'rov hub'ni boshqa jarayonda ko'taradi.
"""
import hashlib
import json
import logging
import os
import socket
import socketserver
import tempfile
import threading
import time
from concurrent.futures import TimeoutError as NoAnswer

from django.conf import settings

from apps.core.api import ApiError

try:
    import fcntl
except ImportError:  # Windows: faqat o'z kompyuterida, bitta jarayonda
    fcntl = None

log = logging.getLogger("asti.live")
WEBSOCKET = False  # config/asgi.py yoqadi
OPERATIONS = {"limit", "status", "online", "open", "poll", "shut", "kick", "push_to", "appoint", "paid"}
_hub, _held, _guard = None, None, threading.Lock()


def _address() -> str:
    path = str(settings.DATA_DIR.resolve() / "hub.sock")
    if len(path) > 100:  # Unix socket yo'li 108 belgidan oshmasligi kerak
        folder = os.path.join(tempfile.gettempdir(), "asti-" + hashlib.sha256(path.encode()).hexdigest()[:16])
        os.makedirs(folder, mode=0o700, exist_ok=True)
        if os.stat(folder).st_uid != os.getuid():
            raise RuntimeError("Vaqtinchalik papka boshqa foydalanuvchiniki. DATA_DIR ni qisqaroq yo'lga ko'chiring.")
        path = os.path.join(folder, "hub.sock")
    return path


class _Request(socketserver.StreamRequestHandler):
    timeout = 10

    def handle(self):
        name, args = json.loads(self.rfile.readline(500_000))
        try:
            reply = [True, _hub.call(name, *args) if name in OPERATIONS else None]
        except Exception:
            reply = [False, None]
        self.wfile.write(json.dumps(reply, separators=(",", ":")).encode() + b"\n")


def _after_fork():
    """Ajralgan jarayonda hub oqimi yo'q: u ham oddiy mijoz bo'ladi."""
    global _hub, _held, _guard
    if _held is not None:
        os.close(_held)
    _hub, _held, _guard = None, None, threading.Lock()


if fcntl:
    os.register_at_fork(after_in_child=_after_fork)


def _become_owner():
    """Qulf bo'sh bo'lsa, hub'ni shu jarayonda ishga tushiradi."""
    global _hub, _held
    with _guard:
        if _hub:
            return _hub
        if fcntl:
            held = os.open(settings.DATA_DIR / "hub.lock", os.O_CREAT | os.O_RDWR, 0o600)
            try:
                fcntl.flock(held, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError:
                os.close(held)
                return None
            _held = held
        from .hub import Hub

        hub = Hub()
        threading.Thread(target=hub.run, name="hub", daemon=True).start()
        _hub = hub
        if fcntl:
            path = _address()
            if os.path.exists(path):
                os.unlink(path)

            class Server(socketserver.ThreadingUnixStreamServer):
                daemon_threads, request_queue_size = True, 128

            server = Server(path, _Request)
            os.chmod(path, 0o600)
            threading.Thread(target=server.serve_forever, name="hub-socket", daemon=True).start()
        return hub


def _remote(name, args):
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
        s.settimeout(10)
        s.connect(_address())
        s.sendall(json.dumps([name, args], separators=(",", ":")).encode() + b"\n")
        with s.makefile("rb") as f:
            line = f.readline()
    if not line:
        raise ConnectionResetError
    return json.loads(line)


def local():
    """Shu jarayondagi hub yoki None (hub boshqa jarayonda bo'lsa)."""
    return _hub or _become_owner()


def ask(name: str, *args):
    for attempt in range(20):
        hub = local()
        try:
            if hub:
                return hub.call(name, *args)
            ok, value = _remote(name, args)
        except (FileNotFoundError, ConnectionError):  # egasi endi ko'tarilyapti yoki hozirgina to'xtadi
            time.sleep(0.05)
            continue
        except (TimeoutError, NoAnswer):
            break
        if ok:
            return value
        break
    log.error("Hub javob bermadi: %s", name)
    raise ApiError(503, "Server band. Birozdan keyin qayta urinib ko‘r.")


def limit(key: str, count: int, seconds: float) -> None:
    if not ask("limit", key, count, seconds):
        raise ApiError(429, "Juda ko‘p urinish. Birozdan keyin qayta urinib ko‘r.")
