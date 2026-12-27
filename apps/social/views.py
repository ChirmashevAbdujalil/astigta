"""Do'stlik so'rovlari."""
from django.db import transaction
from django.db.models import Q

from apps.accounts.models import Player
from apps.core.api import ApiError, api, to_int
from apps.game import scoring
from apps.live import bridge

from .models import Friendship

ASKED, FRIENDS, REFUSED = Friendship.State


def listing(uid: int) -> dict:
    links = list(Friendship.of(uid).select_related("asker", "target"))
    data = sorted(((f, f.target if f.asker_id == uid else f.asker) for f in links), key=lambda x: str(x[1]).lower())
    live = bridge.ask("status", [u.id for f, u in data if f.state == FRIENDS])

    def card(u):
        return {"id": u.id, "name": str(u), "team": u.team}

    return {
        "friends": [{**card(u), **live[str(u.id)]} for f, u in data if f.state == FRIENDS],
        "incoming": [card(u) for f, u in data if f.state == ASKED and f.target_id == uid],
        # Rad etilgan so'rov yuborgan odamga "javob kutilmoqda" bo'lib ko'rinaveradi
        "outgoing": [card(u) for f, u in data if f.state != FRIENDS and f.asker_id == uid],
    }


def find_player(value):
    user = Player.objects.filter(id=to_int(value), is_staff=False, is_active=True).first()
    if not user:
        raise ApiError(404, "O‘yinchi topilmadi.")
    return user


@api("GET", role="player")
def friends(request):
    return listing(request.user.id)


@api(role="player")
def find(request):
    bridge.limit(f"find|{request.user.id}", 60, 60)
    text = request.data.get("q")
    text = text.strip().lower()[:60] if isinstance(text, str) else ""
    if len(text) < 3:
        raise ApiError(400, "Kamida 3 ta harf yoz.")
    found = Player.objects.filter(Q(username__startswith=text) | Q(name__icontains=text), is_staff=False, is_active=True)
    return [{"id": u.id, "name": str(u), "team": u.team} for u in found.exclude(id=request.user.id).order_by("name")[:10]]


@api(role="player")
def add(request):
    bridge.limit(f"add|{request.user.id}", 40, 3600)
    me, other = request.user, find_player(request.data.get("id"))
    if me.id == other.id:
        raise ApiError(400, "O‘zingga so‘rov yuborib bo‘lmaydi.")
    news = None
    with transaction.atomic():
        # Ikkalasi bir vaqtda so'rasa ham, bitta juftlik uchun bitta yozuv qoladi
        list(Player.objects.select_for_update().filter(id__in=[me.id, other.id]).order_by("id"))
        f = Friendship.between(me.id, other.id)
        if f and f.target_id == me.id and f.state == ASKED:  # u ham so'ragan: darrov do'st bo'lishadi
            f.state = FRIENDS
            f.save()
            news = {"t": "friends", "ok": str(me)}
        elif not f or f.target_id == me.id and f.state == REFUSED:  # ilgari rad etgan odam endi o'zi so'rayapti
            if f:
                f.delete()
            Friendship.objects.create(asker=me, target=other)
            news = {"t": "friends", "new": str(me), "id": me.id}
    if news:
        bridge.ask("push_to", other.id, news)
    return listing(me.id)


@api(role="player")
def answer(request):
    me, asker, ok = request.user, to_int(request.data.get("id")), request.data.get("ok") is True
    if not Friendship.objects.filter(asker=asker, target=me, state=ASKED).update(state=FRIENDS if ok else REFUSED):
        raise ApiError(404, "So‘rov topilmadi.")
    if ok:
        bridge.ask("push_to", asker, {"t": "friends", "ok": str(me)})
        for uid in (asker, me.id):
            names = scoring.new_awards(uid)
            if names:
                bridge.ask("push_to", uid, {"t": "award", "names": names})
    return listing(me.id)


@api(role="player")
def remove(request):
    me, other = request.user, find_player(request.data.get("id"))
    f = Friendship.between(me.id, other.id)
    if f and (f.state == FRIENDS or f.state == ASKED and f.asker_id == me.id):
        f.delete()
        bridge.ask("push_to", other.id, {"t": "friends"})
    return listing(me.id)
