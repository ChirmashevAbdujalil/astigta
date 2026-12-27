from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone


START_MONEY = 120_000  # yangi o'yinchining puli, static/game.js dagi bilan bir xil


def som(n: int) -> str:
    return f"{n:,} so‘m".replace(",", " ")


class Region(models.TextChoices):
    ANDIJON = "andijon", "Andijon viloyati"
    BUXORO = "buxoro", "Buxoro viloyati"
    FARGONA = "fargona", "Farg‘ona viloyati"
    JIZZAX = "jizzax", "Jizzax viloyati"
    XORAZM = "xorazm", "Xorazm viloyati"
    NAMANGAN = "namangan", "Namangan viloyati"
    NAVOIY = "navoiy", "Navoiy viloyati"
    QASHQADARYO = "qashqadaryo", "Qashqadaryo viloyati"
    QORAQALPOQ = "qoraqalpoq", "Qoraqalpog‘iston Respublikasi"
    SAMARQAND = "samarqand", "Samarqand viloyati"
    SIRDARYO = "sirdaryo", "Sirdaryo viloyati"
    SURXONDARYO = "surxondaryo", "Surxondaryo viloyati"
    TOSHKENT = "toshkent", "Toshkent viloyati"
    TOSHKENT_SH = "toshkent_sh", "Toshkent shahri"
    BOSHQA = "boshqa", "Boshqa davlat"


class Gender(models.TextChoices):
    ERKAK = "erkak", "Erkak"
    AYOL = "ayol", "Ayol"


class Player(AbstractUser):
    """O'yinchi (is_staff=True bo'lsa, admin: o'ynamaydi, faqat boshqaradi)."""
    first_name = last_name = None
    username = models.CharField("Login", max_length=30, unique=True, validators=[
        RegexValidator(r"\A[a-z0-9_.]{3,30}\Z", "3–30 belgi: kichik lotin harflari, raqam, nuqta yoki pastki chiziq.")])
    name = models.CharField("O‘yindagi ism", max_length=40)
    gender = models.CharField("Jins", max_length=5, choices=Gender, blank=True)
    region = models.CharField("Hudud", max_length=12, choices=Region, blank=True)
    team = models.CharField("Jamoa", max_length=40, blank=True, help_text="Maktab, institut, mahalla yoki do‘stlar")
    email = models.EmailField("Email", blank=True)
    date_joined = models.DateTimeField("Ro‘yxatdan o‘tgan", default=timezone.now)
    seen = models.DateTimeField("Oxirgi faollik", default=timezone.now, db_index=True)
    play = models.PositiveIntegerField("O‘yin vaqti, soniya", default=0)
    progress = models.JSONField("Talaba hayotidagi o‘rni", null=True, blank=True)
    profile = models.JSONField("Hamyon va kiyimlar", null=True, blank=True)
    # Pulni o'yinning o'zi hisoblaydi (profile.money). Admin bergan pul shu yerda jamlanadi, o'yin esa qanchasini
    # olganini profile.got da yozib boradi: farqi hamyonga qo'shiladi, shuning uchun yo'qolmaydi va ikki marta tushmaydi.
    grant = models.PositiveBigIntegerField("Admin bergan jami pul", default=0, editable=False)

    REQUIRED_FIELDS = []

    class Meta:
        verbose_name, verbose_name_plural = "o‘yinchi", "o‘yinchilar"

    def __str__(self):
        return self.name or self.username

    @property
    def money(self) -> int:
        """Hamyoni, o'yinga hali yetib bormagan pul bilan birga."""
        return (self.profile or {}).get("money", START_MONEY) + self.waiting

    @property
    def waiting(self) -> int:
        return max(0, self.grant - (self.profile or {}).get("got", 0))


class Topup(models.Model):
    """Admin to'ldirgan hamyonlar jurnali. key: bitta varaq ikki marta yuborilsa, pul bir marta tushadi."""
    player = models.ForeignKey(Player, models.CASCADE, related_name="topups", verbose_name="O‘yinchi")
    amount = models.PositiveIntegerField("Summa, so‘m")
    note = models.CharField("Sababi", max_length=100, blank=True)
    by = models.ForeignKey(Player, models.SET_NULL, null=True, related_name="+", verbose_name="Kim to‘ldirgan")
    at = models.DateTimeField("Vaqti", default=timezone.now, db_index=True)
    key = models.CharField(max_length=32, editable=False)

    class Meta:
        verbose_name, verbose_name_plural = "hamyon to‘ldirish", "hamyon to‘ldirishlar"
        ordering = ["-at", "-id"]
        constraints = [models.UniqueConstraint(fields=["player", "key"], name="tolov_bir_marta")]

    def __str__(self):
        return f"{self.player}: +{som(self.amount)}"


class Area(models.TextChoices):
    """Hokim biriktiriladigan hududlar. Nomlari static/city/viloyat.json dagi bilan bir xil."""
    VILOYAT = "viloyat", "Andijon viloyati"
    ANDIJON_SH = "andijon_sh", "Andijon shahri"
    XONOBOD = "xonobod", "Xonobod shahri"
    ANDIJON = "andijon", "Andijon tumani"
    ASAKA = "asaka", "Asaka tumani"
    BALIQCHI = "baliqchi", "Baliqchi tumani"
    BOSTON = "boston", "Bo‘ston tumani"
    BULOQBOSHI = "buloqboshi", "Buloqboshi tumani"
    IZBOSKAN = "izboskan", "Izboskan tumani"
    JALAQUDUQ = "jalaquduq", "Jalaquduq tumani"
    MARHAMAT = "marhamat", "Marhamat tumani"
    OLTINKOL = "oltinkol", "Oltinko‘l tumani"
    PAXTAOBOD = "paxtaobod", "Paxtaobod tumani"
    QORGONTEPA = "qorgontepa", "Qo‘rg‘ontepa tumani"
    SHAHRIXON = "shahrixon", "Shahrixon tumani"
    ULUGNOR = "ulugnor", "Ulug‘nor tumani"
    XOJAOBOD = "xojaobod", "Xo‘jaobod tumani"


class Hokim(models.Model):
    """Hudud va uning hokimi. 17 ta qatorni migratsiya yaratadi, admin faqat odamni tanlaydi."""
    area = models.CharField("Hudud", max_length=12, choices=Area, unique=True, editable=False)
    player = models.OneToOneField(
        Player, models.SET_NULL, null=True, blank=True, verbose_name="Hokim",
        error_messages={"unique": "Bu odam boshqa hududning hokimi. Avval uni o‘sha yerdan olib, saqlang."})
    at = models.DateTimeField("Biriktirilgan vaqti", null=True, editable=False)

    class Meta:
        verbose_name, verbose_name_plural = "hokim", "hokimlar"
        ordering = ["id"]

    def __str__(self):
        return self.get_area_display()
