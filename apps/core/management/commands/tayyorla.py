"""Serverni tayyorlash: birinchi o'rnatishda va har yangilashdan keyin bir marta ishga tushiriladi."""
import secrets

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import BaseCommand, CommandError, call_command
from django.db import DatabaseError, connection

HTACCESS = """# Bu faylni "manage.py tayyorla" yozadi
Options -Indexes
AddType text/javascript .js
AddType application/manifest+json .webmanifest
<IfModule mod_headers.c>
Header set Cache-Control "no-cache"
<FilesMatch "\\.(bin|webp)$">
Header set Cache-Control "public, max-age=86400"
</FilesMatch>
</IfModule>
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/javascript application/javascript application/json text/css application/octet-stream
</IfModule>
"""


class Command(BaseCommand):
    help = "Baza, statik fayllar va admin hisobini tayyorlaydi, so'ng ilovani qayta ishga tushiradi."

    def handle(self, *args, **options):
        if not settings.DEBUG and not settings.DOMAINS:
            raise CommandError(".env faylida DOMAIN yozilmagan. Masalan: DOMAIN=oyin.uz")
        if connection.vendor == "mysql":
            try:  # hosting bazani boshqa kodlashda ochgan bo'lsa, o‘ va g‘ harflari buziladi
                with connection.cursor() as c:
                    c.execute(f"ALTER DATABASE {connection.ops.quote_name(settings.DATABASES['default']['NAME'])}"
                              " CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            except DatabaseError as e:
                self.stderr.write(f"Baza kodlashini o'zgartirib bo'lmadi: {e}")
        call_command("migrate", interactive=False, verbosity=0)
        self.stdout.write("Baza tayyor.")
        call_command("collectstatic", interactive=False, verbosity=0)
        (settings.STATIC_ROOT / ".htaccess").write_text(HTACCESS, encoding="utf-8")
        self.stdout.write(f"Statik fayllar tayyor: {settings.STATIC_ROOT}")
        self.admin()
        restart = settings.BASE_DIR / "tmp" / "restart.txt"  # Passenger shu fayl yangilansa qayta ishga tushadi
        restart.parent.mkdir(exist_ok=True)
        restart.touch()
        self.stdout.write(self.style.SUCCESS("Hammasi tayyor."))

    def admin(self):
        from config.settings import env

        Player = get_user_model()
        login, password = env("ADMIN_LOGIN", "admin").lower(), env("ADMIN_PASSWORD")
        if password and len(password) < 10:
            raise CommandError("ADMIN_PASSWORD kamida 10 belgi bo'lsin.")
        user = Player.objects.filter(username=login).first()
        if user and not user.is_superuser:
            raise CommandError(f'"{login}" logini o\'yinchiga tegishli. ADMIN_LOGIN ga boshqa nom bering.')
        if not user:
            new = password or secrets.token_urlsafe(9)
            Player.objects.create_superuser(login, password=new, name="Administrator")
            self.stdout.write(f"Admin yaratildi. Login: {login}" + (
                "" if password else f"  Parol: {new}\nParol faqat shu safar ko'rsatiladi, saqlab qo'ying."))
        elif password and not user.check_password(password):
            user.set_password(password)
            user.save()
            self.stdout.write("Admin paroli yangilandi.")
