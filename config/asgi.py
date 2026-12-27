"""VDS uchun kirish nuqtasi: HTTP so'rovlar Django'ga, WebSocket jonli o'yinga boradi."""
import os

from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django = get_asgi_application()

from apps.live import bridge, socket  # noqa: E402  (Django tayyor bo'lgandan keyin)

bridge.WEBSOCKET = True


async def application(scope, receive, send):
    if scope["type"] == "websocket":
        await socket.serve(scope, receive, send)
    else:
        await django(scope, receive, send)
