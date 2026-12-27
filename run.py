"""VDS yoki Docker: python run.py. WebSocket bilan ishlaydi, bitta jarayon 100+ o'yinchiga yetadi."""
import os
import sys

import uvicorn

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
from config.settings import ALLOWED_HOSTS, env  # noqa: E402

if __name__ == "__main__":
    if not ALLOWED_HOSTS:
        sys.exit("run.py server uchun: .env faylida DOMAIN yozilmagan.\n"
                 "O'z kompyuteringizda sinash uchun:\n  python manage.py migrate\n  python manage.py runserver")
    uvicorn.run("config.asgi:application", host=env("HOST", "127.0.0.1"), port=int(env("PORT", "3000")), workers=1,
                ws_max_size=2048, proxy_headers=False, access_log=False, lifespan="off")
