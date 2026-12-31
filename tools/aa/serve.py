"""Optional local launcher for Windows installations that have Python instead of Node."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent

class Practice(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(HERE.parent.parent / 'dist'), **kwargs)

    def send_head(self):
        if self.path != '/aa':
            return super().send_head()
        page = (HERE / 'index.html').open('rb')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        return page

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8099), Practice) as server:
        print('Open http://127.0.0.1:8099/aa   Ctrl+C to stop.', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
