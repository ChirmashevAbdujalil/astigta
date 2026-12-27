from django.urls import path

from . import views

urlpatterns = [path("", views.friends)] + [
    path(name, getattr(views, name)) for name in ("find", "add", "answer", "remove")]
