from django.contrib import admin

from .models import Friendship


@admin.register(Friendship)
class FriendshipAdmin(admin.ModelAdmin):
    list_display = ("asker", "target", "state", "at")
    list_filter = ("state", "at")
    search_fields = ("asker__username", "asker__name", "target__username", "target__name")
    autocomplete_fields = ("asker", "target")
    list_select_related = ("asker", "target")
