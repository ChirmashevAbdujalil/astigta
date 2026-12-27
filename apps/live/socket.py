"""WebSocket (VDS). Birinchi xabar — /api/live/open bergan sid, qolganlari o'yin xabarlari."""
import asyncio
import json
import time

from apps.core.api import parse_json

from . import bridge


async def serve(scope, receive, send):
    if (await receive())["type"] != "websocket.connect":
        return
    hub = await asyncio.to_thread(bridge.local) if scope["path"] == "/ws" else None
    if not hub:
        return await send({"type": "websocket.close", "code": 1008})
    await send({"type": "websocket.accept"})
    loop, news = asyncio.get_running_loop(), asyncio.Event()

    def wake():
        try:
            loop.call_soon_threadsafe(news.set)
        except RuntimeError:  # server to'xtayapti
            pass

    client = None
    try:
        first = await asyncio.wait_for(receive(), 10)
        if first["type"] == "websocket.receive":
            client = await asyncio.to_thread(hub.call, "attach", str(first.get("text"))[:100], wake)
    except asyncio.TimeoutError:
        pass
    if not client:
        return await send({"type": "websocket.close", "code": 4000})

    async def writer():
        while client.code is None:
            messages = client.drain()
            if messages:
                await send({"type": "websocket.send",
                            "text": json.dumps(messages, ensure_ascii=False, separators=(",", ":"))})
            await news.wait()
            news.clear()

    async def reader():
        count, window = 0, 0.0
        while True:
            event = await receive()
            if event["type"] != "websocket.receive":
                return
            raw, t = event.get("text") or "", time.monotonic()
            if t - window > 1:
                count, window = 0, t
            count += 1
            if count > 50 or len(raw) > 1024:
                client.close(1008)
                return
            try:
                msg = parse_json(raw)
            except (ValueError, RecursionError):
                continue
            if isinstance(msg, dict):
                hub.post("receive", client, msg)

    tasks = [asyncio.create_task(writer()), asyncio.create_task(reader())]
    try:
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        code = client.code
        hub.post("shut", client.sid)
        try:
            await send({"type": "websocket.close", "code": code or 1000})
        except Exception:  # brauzer allaqachon uzilgan
            pass
