from django.contrib.auth import views as auth
from django.urls import path
from django.views.generic import TemplateView

from . import views

api = [path("me", views.me), path("register", views.register), path("login", views.login), path("logout", views.logout)]

password = [
    path("", views.PasswordReset.as_view(), name="password_reset"),
    path("yuborildi/", TemplateView.as_view(template_name="registration/xabar.html", extra_context={
        "text": "Agar bu email hisobga biriktirilgan bo‘lsa, unga havola yubordik. Xat 3 soat amal qiladi. "
                "Kelmasa, «Spam» papkasini ham tekshir."}), name="password_reset_done"),
    path("yangi/<uidb64>/<token>/", auth.PasswordResetConfirmView.as_view(template_name="registration/yangi.html"),
         name="password_reset_confirm"),
    path("tayyor/", TemplateView.as_view(template_name="registration/xabar.html", extra_context={
        "text": "Parol yangilandi. Endi yangi parol bilan kirishing mumkin."}), name="password_reset_complete"),
]
