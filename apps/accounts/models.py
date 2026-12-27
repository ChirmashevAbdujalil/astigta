from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone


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

    REQUIRED_FIELDS = []

    class Meta:
        verbose_name, verbose_name_plural = "o‘yinchi", "o‘yinchilar"

    def __str__(self):
        return self.name or self.username
