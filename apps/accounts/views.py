"""Ro'yxatdan o'tish, kirish, chiqish va parolni tiklash."""
import re

from django.contrib.auth import authenticate, login as open_session, logout as close_session, views as auth
from django.contrib.auth.hashers import make_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import IntegrityError, transaction
from django.shortcuts import render

from apps.core.api import ApiError, api, clean_text, client_ip
from apps.game.scoring import clean_profile
from apps.live import bridge

from .models import START_MONEY, Gender, Player, Region


def public(user) -> dict:
    return {"id": user.id, "name": str(user), "login": user.username, "role": "admin" if user.is_staff else "user",
            "team": user.team, "save": user.progress, "profile": user.profile, "grant": user.grant}


@api("GET")
def me(request):
    return public(request.user) if request.user.is_authenticated else None


@api()
def register(request):
    # Mobil internet va umumiy Wi-Fi'da ko'p odam bitta IP'dan kiradi, shuning uchun chegara keng
    bridge.limit(f"reg|{client_ip(request)}", 200, 3600)
    b = request.data
    login = clean_text(b.get("login"), 30, "Login").lower()
    if not re.fullmatch(r"[a-z0-9_.]{3,30}", login):
        raise ApiError(400, "Login 3–30 belgi: lotin harflari, raqam, nuqta yoki pastki chiziq.")
    name = clean_text(b.get("name"), 40, "O‘yindagi isming", 2)
    if b.get("gender") not in Gender.values:
        raise ApiError(400, "Qahramoning jinsini tanla.")
    region, team = b.get("region") or "", clean_text(b.get("team"), 40, "Jamoa", 0)
    if region and region not in Region.values:
        raise ApiError(400, "Hududni ro‘yxatdan tanla.")
    email = clean_text(b.get("email"), 254, "Email", 0)
    try:
        if email:
            validate_email(email)
    except ValidationError:
        raise ApiError(400, "Email noto‘g‘ri yozilgan.") from None
    password = b.get("pass")
    if not isinstance(password, str) or not 8 <= len(password) <= 100:
        raise ApiError(400, "Parol kamida 8 belgi bo‘lsin.")
    if b.get("agree") is not True:
        raise ApiError(400, "Rozilik belgisini qo‘y.")
    wear = b.get("wear") if isinstance(b.get("wear"), dict) else {}
    # Tanlangan obrazdagi kiyimlar sovg'a: darrov o'yinchiniki bo'ladi
    profile = clean_profile({"money": START_MONEY, "own": [], "wear": {**wear, "jins": b["gender"]}})
    profile["own"] = sorted({v for k, v in profile["wear"].items() if k != "jins"})
    try:
        # Parol bazaga yozishdan OLDIN shifrlanadi: bu 0,1-0,3 soniya oladi va tranzaksiya ichida bo'lsa, baza qulflanib,
        # bir vaqtda kirayotgan hamma o'yinchi navbatda turib qoladi
        user = Player(username=login, email=Player.objects.normalize_email(email), password=make_password(password),
                      name=name, gender=b["gender"], region=region, team=team, profile=profile)
        with transaction.atomic():
            user.save(force_insert=True)
    except IntegrityError:
        raise ApiError(409, "Bu login band. Boshqasini tanla.") from None
    open_session(request, user, "django.contrib.auth.backends.ModelBackend")
    return public(user)


@api()
def login(request):
    name = str(request.data.get("login") or "").strip().lower()[:30]
    bridge.limit(f"login|{client_ip(request)}|{name}", 10, 600)
    bridge.limit(f"login|{name}", 60, 600)
    user = authenticate(request, username=name, password=str(request.data.get("pass") or "")[:100])
    if not user:
        raise ApiError(401, "Login yoki parol noto‘g‘ri.")
    open_session(request, user)
    return public(user)


@api()
def logout(request):
    if request.user.is_authenticated:
        bridge.ask("kick", request.user.id)
    close_session(request)
    return {}


class PasswordReset(auth.PasswordResetView):
    """Emailiga havola yuboradi. Bunday email bor-yo'qligi hech qachon aytilmaydi."""
    subject_template_name = "registration/xat_mavzu.txt"
    email_template_name = "registration/xat.txt"
    template_name = "registration/tiklash.html"

    def post(self, request, *args, **kwargs):
        try:
            bridge.limit(f"xat|{client_ip(request)}", 10, 3600)
        except ApiError as e:
            return render(request, "registration/xabar.html", {"text": e.message}, status=e.code)
        return super().post(request, *args, **kwargs)
