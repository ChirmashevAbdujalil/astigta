from django.conf import settings
from django.http import HttpResponse
from django.shortcuts import render
from django.views.decorators.cache import never_cache


@never_cache
def home(request):
    return render(request, "index.html", {"reset": bool(settings.EMAIL_HOST)})


@never_cache
def sw_off(request):
    """O'yinda service worker yo'q. Shu manzilda ilgari ishlagan boshqa saytniki qolgan bo'lsa, o'zini o'chiradi."""
    return HttpResponse("self.addEventListener('install',()=>self.skipWaiting());"
                        "self.addEventListener('activate',e=>e.waitUntil(self.registration.unregister()));",
                        content_type="text/javascript")
