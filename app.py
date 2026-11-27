"""The local web server behind the playground. Serves only the app's own folders, on this machine only."""
from __future__ import annotations

import functools
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SERVED = ("playground", "library", "config", "tests")   # top-level folders the browser may read
TYPES = {".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml"}


class Handler(SimpleHTTPRequestHandler):
    # Windows sometimes maps .js to text/plain in the registry, which makes browsers refuse ES modules.
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, **TYPES}
    verbose = False

    def do_GET(self) -> None:
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        if path in ("/", "/index.html"):
            self.send_response(302)
            self.send_header("Location", "/playground/")
            self.end_headers()
            return
        if path.strip("/").split("/", 1)[0] not in SERVED:
            self.send_error(404)
            return
        super().do_GET()

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")   # edits to a level show up on reload
        super().end_headers()

    def log_message(self, fmt: str, *args) -> None:
        if self.verbose:
            super().log_message(fmt, *args)


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address) -> None:
        # A browser that closes a tab mid-download is not an error worth a traceback.
        if isinstance(sys.exc_info()[1], ConnectionError):
            return
        super().handle_error(request, client_address)


def make_server(port: int) -> ThreadingHTTPServer:
    return Server(("127.0.0.1", port), functools.partial(Handler, directory=str(ROOT)))


def run_app(config: dict, open_browser: bool = True, verbose: bool = False) -> None:
    port = int(config.get("port", 4505))
    url = f"http://localhost:{port}/"
    Handler.verbose = verbose
    try:
        server = make_server(port)
    except OSError:
        print(f"Port {port} is busy: the playground is probably already running. Opening {url}")
        if open_browser:
            webbrowser.open(url)
        return
    print(f"SYSC 4505 Control Playground is running at {url}")
    print("Leave this window open while you play. Press Ctrl+C to stop.")
    if open_browser:
        threading.Timer(0.4, webbrowser.open, args=(url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()
