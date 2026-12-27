"""Admin panel: ro'yxatdan o'tganlar, ularning natijalari, do'stlari va yutuqlari."""
import csv

from django import forms
from django.contrib import admin
from django.contrib.admin.forms import AdminAuthenticationForm
from django.contrib.admin.views.autocomplete import AutocompleteJsonView
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import AdminUserCreationForm, UserChangeForm
from django.contrib.auth.models import Group
from django.db import transaction
from django.db.models import Count, OuterRef, Q, Subquery, Sum
from django.http import HttpResponse
from django.utils import timezone
from django.utils.html import format_html, format_html_join
from django.utils.timezone import localtime, timedelta

from apps.core.api import ApiError, client_ip
from apps.game.models import Result
from apps.game.scoring import awards
from apps.live import bridge
from apps.social.models import Friendship

from .models import Hokim, Player

DAYS = ("Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma")
LIFE = {"dorm": "yotoqxona", "home": "uydan qatnov"}


class LoginForm(AdminAuthenticationForm):
    """Parolni ketma-ket taxmin qilishni cheklaydi."""

    def clean(self):
        name = str(self.cleaned_data.get("username") or "").lower()[:30]
        try:
            bridge.limit(f"login|{client_ip(self.request)}|{name}", 10, 600)
            bridge.limit(f"login|{name}", 60, 600)
        except ApiError as e:
            raise forms.ValidationError(e.message) from None
        return super().clean()


admin.site.login_form = LoginForm
admin.site.site_header = admin.site.site_title = "ASTI CITY GAME, admin"
admin.site.index_title = "Boshqaruv"
admin.site.unregister(Group)


def label(obj) -> str:
    """Ismlar takrorlanadi, shuning uchun tanlash ro'yxatida login ham ko'rinadi."""
    return f"{obj} ({obj.username})" if isinstance(obj, Player) else str(obj)


def announce():
    """O'yindagilar yangi hokimlarni darrov ko'radi. O'yin serveri javob bermasa ham, admin ishi saqlanadi."""
    transaction.on_commit(lambda: bridge.ask("appoint"), robust=True)


class Autocomplete(AutocompleteJsonView):
    def serialize_result(self, obj, to_field_name):
        return {**super().serialize_result(obj, to_field_name), "text": label(obj)}


admin.site.autocomplete_view = lambda request: Autocomplete.as_view(admin_site=admin.site)(request)


class CreationForm(AdminUserCreationForm):
    class Meta:
        model, fields = Player, ("username", "name")


class ChangeForm(UserChangeForm):
    class Meta:
        model, fields = Player, "__all__"


def duration(seconds: int) -> str:
    hours, minutes = seconds // 3600, seconds % 3600 // 60
    return f"{hours} soat {minutes} daq" if hours else f"{minutes} daq"


@admin.register(Player)
class PlayerAdmin(UserAdmin):
    form, add_form = ChangeForm, CreationForm
    list_display = ("name_", "username", "points", "region", "team", "gender", "seen", "played", "missions", "days",
                    "weeks", "grade", "now", "email", "date_joined")
    list_filter = ("region", "gender", "seen", "date_joined", "is_active", "is_staff")
    search_fields = ("username", "name", "team", "email")
    ordering, list_per_page, show_full_result_count = ("-seen",), 50, False
    actions = ("export",)
    fieldsets = (
        (None, {"fields": ("username", "password", "name", "gender", "region", "team", "email")}),
        ("O‘yindagi holati", {"fields": ("post", "played", "now", "money", "friend_list", "award_list", "history")}),
        ("Ruxsatlar", {"classes": ("collapse",), "fields": ("is_active", "is_staff", "is_superuser")}),
        ("Sanalar", {"fields": ("date_joined", "seen")}),
    )
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("username", "name", "password1", "password2")}),)
    readonly_fields = ("post", "played", "now", "money", "friend_list", "award_list", "history", "date_joined", "seen")
    filter_horizontal = ()

    def get_queryset(self, request):
        last = Result.objects.filter(player=OuterRef("pk"), kind="week").order_by("-at", "-id").values("data")[:1]
        return super().get_queryset(request).annotate(
            points_=Sum("results__pts", default=0), days_=Count("results", Q(results__kind="day")),
            weeks_=Count("results", Q(results__kind="week")),
            missions_=Count("results__name", Q(results__kind="mission"), distinct=True), last_=Subquery(last))

    def changelist_view(self, request, extra_context=None):
        players = Player.objects.filter(is_staff=False)
        try:
            online = bridge.ask("online")
        except ApiError:
            online = "?"
        text = (f"Jami {players.count()} o‘yinchi, oxirgi 24 soatda faol "
                f"{players.filter(seen__gt=timezone.now() - timedelta(days=1)).count()}, hozir onlayn {online}")
        return super().changelist_view(request, {**(extra_context or {}), "subtitle": text})

    # --- ustunlar
    @admin.display(description="Ism", ordering="name")
    def name_(self, u):
        return str(u)

    @admin.display(description="O‘yin vaqti", ordering="play")
    def played(self, u):
        return duration(u.play)

    @admin.display(description="Hozirgi kuni")
    def now(self, u):
        p = u.progress if isinstance(u.progress, dict) else {}
        day = p.get("day")
        return f"{DAYS[day]}, {LIFE.get(str(p.get('type')), '')}" if type(day) is int and 0 <= day < 5 else ""

    @admin.display(description="Kunlar", ordering="days_")
    def days(self, u):
        return u.days_

    @admin.display(description="Haftalar", ordering="weeks_")
    def weeks(self, u):
        return u.weeks_

    @admin.display(description="Oxirgi hafta")
    def grade(self, u):
        return f"{u.last_.get('grade', '')} ({u.last_.get('score', '')})" if isinstance(u.last_, dict) else ""

    @admin.display(description="Missiyalar", ordering="missions_")
    def missions(self, u):
        return u.missions_

    @admin.display(description="Ochko", ordering="points_")
    def points(self, u):
        return u.points_

    # --- bitta o'yinchi sahifasi
    @admin.display(description="Lavozimi")
    def post(self, u):
        hokim = getattr(u, "hokim", None)
        return f"{hokim} hokimi" if hokim else "Yo‘q"

    @admin.display(description="Hamyoni")
    def money(self, u):
        return f"{(u.profile or {}).get('money', 0):,} so‘m".replace(",", " ")

    @admin.display(description="Do‘stlari")
    def friend_list(self, u):
        return ", ".join(map(str, Player.objects.filter(id__in=Friendship.ids(u.id)))) or "Hali yo‘q"

    @admin.display(description="Yutuqlari")
    def award_list(self, u):
        return ", ".join(f"{a['icon']} {a['name']}" for a in awards(u.id) if a["at"]) or "Hali yo‘q"

    @admin.display(description="Oxirgi natijalari")
    def history(self, u):
        rows = format_html_join("", "<tr><td>{}</td><td>{}</td><td>{}</td><td>{}</td></tr>", (
            (f"{localtime(r.at):%d.%m.%Y %H:%M}", str(r), "do‘stlar bilan" if r.coop else "", f"{r.pts} ochko")
            for r in u.results.all()[:30]))
        link = format_html('<a href="/admin/game/result/?player__id__exact={}">Hammasini ko‘rish</a>', u.id)
        return format_html("<table>{}</table>{}", rows, link) if rows else "Hali yo‘q"

    # --- amallar
    @admin.action(description="Tanlanganlarni Excel uchun yuklab olish (CSV)")
    def export(self, request, queryset):
        def safe(value):  # Excel'da formula bo'lib ketmasligi uchun
            text = "" if value is None else str(value)
            return "'" + text if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text

        response = HttpResponse("\ufeff", content_type="text/csv; charset=utf-8",
                                headers={"Content-Disposition": 'attachment; filename="oyinchilar.csv"'})
        out = csv.writer(response, delimiter=";")
        out.writerow(["Ism", "Login", "Jins", "Hudud", "Jamoa", "Email", "Ro‘yxatdan o‘tgan", "Oxirgi faollik",
                      "O‘yin vaqti (daqiqa)", "Hozirgi kuni", "Kunlar", "Haftalar", "Oxirgi hafta", "Missiyalar", "Ochko"])
        for u in queryset:
            out.writerow(map(safe, (
                u, u.username, u.get_gender_display(), u.get_region_display(), u.team, u.email,
                f"{localtime(u.date_joined):%d.%m.%Y %H:%M}", f"{localtime(u.seen):%d.%m.%Y %H:%M}", u.play // 60,
                self.now(u), u.days_, u.weeks_, self.grade(u), u.missions_, u.points_)))
        return response

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        if change and not obj.is_active:
            bridge.ask("kick", obj.id)
        announce()

    def delete_model(self, request, obj):
        bridge.ask("kick", obj.id)
        super().delete_model(request, obj)
        announce()

    def delete_queryset(self, request, queryset):
        for uid in queryset.values_list("id", flat=True):
            bridge.ask("kick", uid)
        super().delete_queryset(request, Player.objects.filter(id__in=[u.id for u in queryset]))
        announce()


@admin.register(Hokim)
class HokimAdmin(admin.ModelAdmin):
    """Bitta jadval: har bir hudud yonida odam qidirib tanlanadi."""
    list_display, list_display_links, list_editable = ("area", "player", "since"), None, ("player",)
    autocomplete_fields, list_select_related, actions = ("player",), ("player",), None

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        busy, total = Hokim.objects.filter(player__isnull=False).count(), Hokim.objects.count()
        text = f"{total} ta hududdan {busy} tasiga hokim biriktirilgan. Odamni ismi yoki logini bilan qidiring, so‘ng saqlang."
        return super().changelist_view(request, {**(extra_context or {}), "title": "Hokimlarni biriktirish", "subtitle": text})

    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        field = super().formfield_for_foreignkey(db_field, request, **kwargs)
        field.label_from_instance = label
        return field

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        field = super().formfield_for_dbfield(db_field, request, **kwargs)
        if db_field.name == "player":  # yonidagi qalam va qo'shish belgilari ortiqcha
            field.widget = field.widget.widget
        return field

    @admin.display(description="Biriktirilgan vaqti", ordering="at")
    def since(self, h):
        return f"{localtime(h.at):%d.%m.%Y %H:%M}" if h.player_id and h.at else "Hokim yo‘q"

    def save_model(self, request, obj, form, change):
        if "player" in form.changed_data:
            obj.at = timezone.now() if obj.player_id else None
        super().save_model(request, obj, form, change)
        announce()
