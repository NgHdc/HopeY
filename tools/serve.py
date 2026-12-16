"""Server dev: như `python -m http.server` nhưng nhiều luồng và hàng đợi kết nối dài.
Bố cục 0.8 tải hàng chục ảnh khối 3D cùng lúc; server mặc định (hàng đợi 5) từ chối kết nối và làm e2e hỏng.
Dùng: python tools/serve.py [cổng=5173]"""
import functools, http.server, os, sys

class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256
    daemon_threads = True

sys.stdout.reconfigure(encoding='utf-8', errors='replace')  # cửa sổ Windows cp1252 không in được chữ Việt
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)
print(f'Phố Giấy dev: http://127.0.0.1:{port}/src/?local=3&dev')
Server(('127.0.0.1', port), handler).serve_forever()
