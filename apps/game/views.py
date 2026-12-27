"""O'yindan kelgan natijalar, reyting va yutuqlar."""
import re

from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Gender, Player
from apps.core.api import api
from apps.live import bridge

from . import scoring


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
