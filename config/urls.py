from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView

from apps.accounts import urls as accounts
from apps.core.views import home, sw_off

urlpatterns = [
    path("", home, name="home"),
    path("sw.js", sw_off),
    path("admin/", admin.site.urls),
    path("parol/", include(accounts.password)),
    path("api/", include(accounts.api)),
    path("api/", include("apps.game.urls")),
    path("api/friends/", include("apps.social.urls")),
    path("api/live/", include("apps.live.urls")),
    path("favicon.ico", RedirectView.as_view(url="/static/icon-192.png")),
]
