"""Oddiy hosting (cPanel, Passenger) uchun kirish nuqtasi. Birga o'ynash HTTP so'rovlar orqali ishlaydi."""
import os

from django.core.wsgi import get_wsgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
application = get_wsgi_application()
