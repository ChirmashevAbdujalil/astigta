from django.urls import path

from . import views

urlpatterns = [path("sync", views.sync), path("rating", views.rating), path("awards", views.awards)]
