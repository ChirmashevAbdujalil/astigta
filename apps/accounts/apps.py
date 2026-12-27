from django.apps import AppConfig


def shorten(sender, request, user, **_):
    if user.is_staff:
        request.session.set_expiry(86400)  # admin har kuni qayta kiradi


class AccountsConfig(AppConfig):
    name, verbose_name = "apps.accounts", "O‘yinchilar"

    def ready(self):
        from django.contrib.auth.signals import user_logged_in

        user_logged_in.connect(shorten)
