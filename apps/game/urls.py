from django.urls import path

from . import views

urlpatterns = [path("sync", views.sync), path("rating", views.rating), path("awards", views.awards), path("rekord", views.records),
               path("home", views.home), path("home/save", views.home_save), path("home/drop", views.home_drop)]
