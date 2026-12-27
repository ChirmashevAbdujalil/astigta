"""Jonli ulanish. Brauzer avval open so'raydi; javobda ws=true bo'lsa WebSocket ochadi, bo'lmasa poll bilan ishlaydi."""
from apps.core.api import api

from . import bridge


@api(role="player")
def open(request):
    sid = bridge.ask("open", request.user.id, str(request.user))
    return {"sid": sid, "ws": bridge.WEBSOCKET and bridge.local() is not None}


@api()
def poll(request):
    """sid faqat egasiga berilgan maxfiy kalit, shuning uchun har safar bazadan sessiya qidirilmaydi."""
    sid, messages = request.data.get("sid"), request.data.get("m")
    return bridge.ask("poll", sid if isinstance(sid, str) else "", messages if isinstance(messages, list) else [])


@api()
def close(request):
    sid = request.data.get("sid")
    bridge.ask("shut", sid if isinstance(sid, str) else "")
    return {}
