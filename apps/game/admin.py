from django.contrib import admin

from .models import Result


@admin.register(Result)
class ResultAdmin(admin.ModelAdmin):
    list_display = ("at", "player", "kind", "name", "coop", "pts")
    list_filter = ("kind", "coop", "at", "name")
    search_fields = ("player__username", "player__name", "name")
    list_select_related, show_full_result_count = ("player",), False
    readonly_fields = ("player", "kind", "name", "coop", "at", "data")  # ochkoni tuzatsa bo'ladi: soxta natija uchun 0

    def has_add_permission(self, request):
        return False

    def lookup_allowed(self, lookup, value, request=None):
        return lookup == "player__id__exact" or super().lookup_allowed(lookup, value, request)
