from django.conf import settings
from django.db import models
from django.utils import timezone


class Kind(models.TextChoices):
    DAY = "day", "O‘quv kuni"
    WEEK = "week", "O‘quv haftasi"
    MISSION = "mission", "Missiya"
    EXAM = "exam", "Sessiya"


class Result(models.Model):
    """O'yindagi bitta natija. cid ni brauzer beradi: bir xil natija ikki marta yozilmaydi."""
    player = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="results", verbose_name="O‘yinchi")
    cid = models.CharField(max_length=40, editable=False)
    at = models.DateTimeField("Vaqt", default=timezone.now, db_index=True)
    kind = models.CharField("Turi", max_length=8, choices=Kind)
    name = models.CharField("Missiya", max_length=80, blank=True)
    coop = models.BooleanField("Do‘stlar bilan", default=False)
    data = models.JSONField("Tafsilot")
    pts = models.PositiveSmallIntegerField("Ochko", default=0)

    class Meta:
        verbose_name, verbose_name_plural = "natija", "natijalar"
        ordering = ["-at", "-id"]
        constraints = [models.UniqueConstraint(fields=["player", "cid"], name="natija_bir_marta")]
        indexes = [models.Index(fields=["player", "kind", "at"], name="natija_kunlik")]

    def __str__(self):
        return self.name or self.get_kind_display()


class Award(models.Model):
    player = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="awards", verbose_name="O‘yinchi")
    code = models.CharField(max_length=8)
    at = models.DateTimeField("Vaqt", default=timezone.now)

    class Meta:
        verbose_name, verbose_name_plural = "yutuq", "yutuqlar"
        constraints = [models.UniqueConstraint(fields=["player", "code"], name="yutuq_bir_marta")]


class Home(models.Model):
    """O'yinchi xaritada o'zi belgilagan uyi. Haqiqiy manzil bo'lishi mumkin: egasidan boshqa hech kimga,
    admin panelga ham chiqarilmaydi. Do'stlari faqat egasi ruxsat bersa ko'radi."""
    player = models.OneToOneField(settings.AUTH_USER_MODEL, models.CASCADE, related_name="home", primary_key=True)
    x = models.FloatField()
    z = models.FloatField()
    look = models.JSONField(default=dict)
    start = models.BooleanField(default=False)
    shared = models.BooleanField(default=False)
