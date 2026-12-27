from django.conf import settings
from django.db import models
from django.db.models import F, Q
from django.utils import timezone


class Friendship(models.Model):
    class State(models.IntegerChoices):
        ASKED = 0, "So‘rov yuborilgan"
        FRIENDS = 1, "Do‘st"
        REFUSED = 2, "Rad etilgan"

    asker = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="+", verbose_name="So‘ragan")
    target = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE, related_name="+", verbose_name="Kimdan")
    state = models.PositiveSmallIntegerField("Holati", choices=State, default=State.ASKED)
    at = models.DateTimeField("Vaqt", default=timezone.now)

    class Meta:
        verbose_name, verbose_name_plural = "do‘stlik", "do‘stliklar"
        constraints = [models.UniqueConstraint(fields=["asker", "target"], name="sorov_bir_marta"),
                       models.CheckConstraint(condition=~Q(asker=F("target")), name="ozi_bilan_emas")]

    @classmethod
    def of(cls, uid: int):
        return cls.objects.filter(Q(asker=uid) | Q(target=uid))

    @classmethod
    def between(cls, a: int, b: int):
        return cls.objects.filter(Q(asker=a, target=b) | Q(asker=b, target=a)).first()

    @classmethod
    def ids(cls, uid: int) -> list:
        """Do'stlarning id raqamlari."""
        pairs = cls.of(uid).filter(state=cls.State.FRIENDS).values_list("asker", "target")
        return [b if a == uid else a for a, b in pairs]
