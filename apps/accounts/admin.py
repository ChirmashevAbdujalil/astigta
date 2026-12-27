"""Admin panel: ro'yxatdan o'tganlar, ularning natijalari, do'stlari va yutuqlari."""
import csv
import uuid

from django import forms
from django.contrib import admin, messages
from django.contrib.admin.forms import AdminAuthenticationForm
from django.contrib.admin.views.autocomplete import AutocompleteJsonView
from django.contrib.auth.admin import UserAdmin
from django.contrib.auth.forms import AdminUserCreationForm, UserChangeForm
from django.contrib.auth.models import Group
from django.core.exceptions import PermissionDenied
from django.db import IntegrityError, transaction
from django.db.models import Count, F, OuterRef, Q, Subquery, Sum
from django.http import HttpResponse, HttpResponseRedirect
from django.shortcuts import get_object_or_404
from django.template.response import TemplateResponse
from django.urls import path, reverse
from django.utils import timezone
from django.utils.html import format_html, format_html_join
from django.utils.timezone import localtime, timedelta

from apps.core.api import ApiError, client_ip
from apps.game.models import Result
from apps.game.scoring import awards
from apps.live import bridge
from apps.social.models import Friendship

from .models import Hokim, Player, Topup, som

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


class TopupForm(forms.Form):
    """Xato qo'shilgan nol qimmatga tushmasligi uchun bir martalik summa cheklangan."""
    amount = forms.IntegerField(label="Summa, so‘m", min_value=1, max_value=100_000_000,
                                widget=forms.NumberInput(attrs={"autofocus": True, "step": "any"}))
    note = forms.CharField(label="Sababi", max_length=100, required=False, help_text="Ixtiyoriy, faqat adminlar ko‘radi")
    key = forms.RegexField(r"\A[0-9a-f]{32}\Z", widget=forms.HiddenInput)


def top_up(ids: list, amount: int, note: str, key: str, by) -> None:
    """Hammasiga yoki hech kimga. Onlayn o'yinchida pul darrov, qolganlarida keyingi kirishda ko'rinadi."""
    with transaction.atomic():
        for i in range(0, len(ids), 500):
            part = ids[i:i + 500]
            Topup.objects.bulk_create([Topup(player_id=uid, amount=amount, note=note, key=key, by=by) for uid in part])
            Player.objects.filter(id__in=part).update(grant=F("grant") + amount)
            totals = list(Player.objects.filter(id__in=part).values_list("id", "grant"))
            transaction.on_commit(lambda totals=totals: bridge.ask("paid", totals), robust=True)


def duration(seconds: int) -> str:
    hours, minutes = seconds // 3600, seconds % 3600 // 60
    return f"{hours} soat {minutes} daq" if hours else f"{minutes} daq"


@admin.register(Player)
class PlayerAdmin(UserAdmin):
    form, add_form = ChangeForm, CreationForm
    list_display = ("name_", "username", "points", "region", "team", "gender", "money", "seen", "played", "missions", "days",
                    "weeks", "grade", "now", "email", "date_joined")
    list_filter = ("region", "gender", "seen", "date_joined", "is_active", "is_staff")
    search_fields = ("username", "name", "team", "email")
    ordering, list_per_page, show_full_result_count = ("-seen",), 50, False
    actions = ("fill", "export")
    fieldsets = (
        (None, {"fields": ("username", "password", "name", "gender", "region", "team", "email")}),
        ("O‘yindagi holati", {"fields": ("post", "played", "now", "wallet", "friend_list", "award_list", "history")}),
        ("Ruxsatlar", {"classes": ("collapse",), "fields": ("is_active", "is_staff", "is_superuser")}),
        ("Sanalar", {"fields": ("date_joined", "seen")}),
    )
    add_fieldsets = ((None, {"classes": ("wide",), "fields": ("username", "name", "password1", "password2")}),)
    readonly_fields = ("post", "played", "now", "wallet", "friend_list", "award_list", "history", "date_joined", "seen")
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
        return som(u.money)

    @admin.display(description="Hamyoni")
    def wallet(self, u):
        if not u.pk:
            return ""
        rows = format_html_join("", "<li>{}: +{}, {}{}</li>", (
            (f"{localtime(t.at):%d.%m.%Y %H:%M}", som(t.amount), t.by or "o‘chirilgan admin", f" ({t.note})" if t.note else "")
            for t in u.topups.select_related("by")[:10]))
        wait = f", shundan {som(u.waiting)} o‘yinga kirganda tushadi" if u.waiting else ""
        return format_html('<b>{}</b>{} &nbsp; <a class="button" href="{}">Hamyonni to‘ldirish</a><ul>{}</ul>',
                           som(u.money), wait, reverse("admin:accounts_player_hamyon", args=[u.pk]), rows)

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
    def get_urls(self):
        return [path("<int:uid>/hamyon/", self.admin_site.admin_view(self.fill_one), name="accounts_player_hamyon"),
                *super().get_urls()]

    def fill_one(self, request, uid):
        get_object_or_404(Player, pk=uid)
        return self.fill_page(request, [uid], reverse("admin:accounts_player_change", args=[uid])) or \
            HttpResponseRedirect(reverse("admin:accounts_player_change", args=[uid]))

    @admin.action(description="Tanlanganlarning hamyonini to‘ldirish", permissions=["change"])
    def fill(self, request, queryset):
        return self.fill_page(request, list(queryset.values_list("id", flat=True)), request.get_full_path())

    def fill_page(self, request, ids, back):
        """Summa so'raladigan varaq. Pul tushgach None qaytaradi."""
        if not self.has_change_permission(request):
            raise PermissionDenied
        form = TopupForm(request.POST if "amount" in request.POST else None, initial={"key": uuid.uuid4().hex})
        if form.is_valid():
            d = form.cleaned_data
            try:
                top_up(ids, d["amount"], d["note"], d["key"], request.user)
            except IntegrityError:
                self.message_user(request, "Bu to‘ldirish avval bajarilgan, pul ikkinchi marta qo‘shilmadi.", messages.WARNING)
                return None
            who = str(Player.objects.get(id=ids[0])) if len(ids) == 1 else f"{len(ids)} ta o‘yinchi"
            self.message_user(request, f"Hamyon to‘ldirildi: {who}, +{som(d['amount'])}" + (" (har biriga)" if len(ids) > 1 else ""),
                              messages.SUCCESS)
            return None
        players = Player.objects.filter(id__in=ids[:20])
        return TemplateResponse(request, "admin/hamyon.html", {
            **self.admin_site.each_context(request), "title": "Hamyonni to‘ldirish", "opts": self.opts, "form": form,
            "players": [(label(p), som(p.money)) for p in players], "count": len(ids), "more": max(0, len(ids) - 20),
            "back": back, "action": request.POST.get("action"), "across": request.POST.get("select_across", "0"),
            "selected": request.POST.getlist("_selected_action")})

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
        if change:  # faqat o'zgargan ustunlar: o'yin shu payt saqlagan hamyon ustiga eskisi yozilib qolmasin
            obj.save(update_fields=form.changed_data)
        else:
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


@admin.register(Topup)
class TopupAdmin(admin.ModelAdmin):
    """Faqat ko'rish uchun: kim, kimga, qancha. To'ldirish o'yinchilar bo'limida."""
    list_display, list_display_links = ("at", "player", "sum_", "note", "by"), None
    list_filter, search_fields = ("at",), ("player__username", "player__name", "note")
    list_select_related, show_full_result_count, actions = ("player", "by"), False, None

    @admin.display(description="Summa", ordering="amount")
    def sum_(self, t):
        return "+" + som(t.amount)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        # jurnal o'chirilmaydi, lekin o'yinchining hisobi o'chirilsa, u bilan birga ketadi
        return "/topup/" not in request.path and super().has_delete_permission(request, obj)
