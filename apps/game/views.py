"""O'yindan kelgan natijalar, reyting va yutuqlar."""
import re

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Gender, Player
from apps.core.api import ApiError, api
from apps.live import bridge
from apps.social.models import Friendship

from . import scoring
from .models import Home


@api(role="any")
def sync(request):
    """O'yindan kelgan saqlash va natijalar. Bir xil id ikki marta yozilmaydi."""
    bridge.limit(f"sync|{request.user.id}", 240, 600)
    b, t = request.data, timezone.now()
    items = b.get("items") if isinstance(b.get("items"), list) else []
    play = b.get("play") if type(b.get("play")) in (int, float) else 0
    with transaction.atomic():
        user = Player.objects.select_for_update().get(id=request.user.id)
        for item in items[:50]:
            if not isinstance(item, dict) or not isinstance(item.get("d"), dict):
                continue
            cid, kind, data = item.get("id"), item.get("k"), item["d"]
            if not isinstance(cid, str) or not re.fullmatch(r"[A-Za-z0-9_-]{8,40}", cid) or len(str(data)) > 8000 \
                    or cid.startswith("co-"):  # "co-" faqat serverning o'zi yozadigan jamoa natijalari
                continue
            if kind == "save":
                user.progress = data
            elif kind == "profile":
                profile = scoring.clean_profile(data)
                if profile:
                    if "got" in profile:
                        profile["got"] = min(profile["got"], user.grant)
                    user.profile = profile
                    if profile["wear"].get("jins") in Gender.values:
                        user.gender = profile["wear"]["jins"]
            elif kind in ("day", "week", "mission", "exam"):
                scoring.record(user.id, cid, kind, data)
        user.play += int(max(0, min(play, 120, (t - user.seen).total_seconds() + 5)))
        user.seen = t
        user.save(update_fields=["progress", "profile", "gender", "play", "seen"])
        fresh = scoring.new_awards(user.id) if items and not user.is_staff else []
    return {"awards": fresh, "grant": user.grant}


@api("GET", role="any")
def rating(request):
    return scoring.rating(request.user.id, "week" if request.GET.get("period") == "week" else "all")


@api("GET", role="any")
def awards(request):
    return scoring.awards(request.user.id)


@api("GET", role="any")
def records(request):
    return scoring.records()


# --- "Mening uyim". Tashqi ko'rinish: har bir belgi uchun nechta tur bor (static/uy.js bilan bir xil)
LOOK = {"wall": 7, "gate": 4, "tint": 4, "roof": 8, "floors": 3}


@api("GET", role="any")
def home(request):
    mine = Home.objects.filter(player=request.user).first()
    friends = Home.objects.filter(player__in=Friendship.ids(request.user.id), shared=True, player__is_active=True).select_related("player")[:60]
    return {"mine": mine and {"x": mine.x, "z": mine.z, "look": mine.look, "start": mine.start, "shared": mine.shared},
            "friends": [{"name": h.player.name, "x": h.x, "z": h.z, "look": h.look} for h in friends]}


@api(role="player")
def home_save(request):
    bridge.limit(f"home|{request.user.id}", 120, 600)
    b = request.data
    place = [b.get("x"), b.get("z")]
    if any(type(v) not in (int, float) or not -60000 <= v <= 60000 for v in place):
        raise ApiError(400, "Uy joyi noto‘g‘ri.")
    asked = b.get("look") if isinstance(b.get("look"), dict) else {}
    look = {k: asked[k] for k, n in LOOK.items() if type(asked.get(k)) is int and 0 <= asked[k] < n}
    Home.objects.update_or_create(player=request.user, defaults={
        "x": round(place[0], 1), "z": round(place[1], 1), "look": look, "start": b.get("start") is True, "shared": b.get("shared") is True})
    return {"ok": True}


@api(role="player")
def home_drop(request):
    Home.objects.filter(player=request.user).delete()
    return {"ok": True}
