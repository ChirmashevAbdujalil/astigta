"""Sozlamalar: muhit o'zgaruvchilari yoki loyiha papkasidagi .env fayli."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"


def _load_env_file(path: Path) -> None:
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


_load_env_file(ROOT / ".env")

HOST = os.environ.get("HOST") or "127.0.0.1"
PORT = int(os.environ.get("PORT") or 3000)
DATA_DIR = Path(os.environ.get("DATA_DIR") or ROOT / "data")
ADMIN_LOGIN = (os.environ.get("ADMIN_LOGIN") or "admin").lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD") or None
TRUST_PROXY = os.environ.get("TRUST_PROXY") == "1"  # faqat nginx/Caddy orqasida
INSECURE_HTTP = os.environ.get("INSECURE_HTTP") == "1"  # faqat sinov uchun
