from django.urls import path

from . import views

urlpatterns = [path("open", views.open), path("poll", views.poll), path("close", views.close)]
