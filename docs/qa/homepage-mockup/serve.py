"""Serve the homepage mockup on http://localhost:3006 (loopback only)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from socketserver import TCPServer


class Server(ThreadingHTTPServer):
    request_queue_size = 256

    def server_bind(self):
        # HTTPServer resolves the host name here, which can stall for 30s.
        TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path == "/":
            self.send_response(302)
            self.send_header("Location", "/docs/qa/homepage-mockup/index.html")
            self.end_headers()
            return
        super().do_GET()


root = Path(__file__).resolve().parents[3]
Server(("127.0.0.1", 3006), partial(Handler, directory=str(root))).serve_forever()
