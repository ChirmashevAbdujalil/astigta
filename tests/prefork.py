"""Oddiy hosting (Passenger) kabi: bir nechta alohida WSGI jarayon bitta portda. Faqat sinov uchun."""
import os
import signal
import sys
from pathlib import Path
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


class Server(ThreadingMixIn, WSGIServer):
    daemon_threads, request_queue_size = True, 256


class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass


server = Server(("127.0.0.1", int(os.environ["PORT"])), Quiet)
workers = []


def spawn():
    pid = os.fork()
    if not pid:
        signal.signal(signal.SIGTERM, signal.SIG_DFL)
        from passenger_wsgi import application

        server.set_app(application)
        server.serve_forever()
    workers.append(pid)


def stop(*_):
    for pid in workers:
        try:
            os.kill(pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
    os._exit(0)


signal.signal(signal.SIGTERM, stop)
for _ in range(4):
    spawn()
while True:  # o'lgan jarayon o'rniga yangisi, Passenger ham shunday qiladi
    pid, _ = os.wait()
    workers.remove(pid)
    spawn()
