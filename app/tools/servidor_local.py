"""CUEVA v4 · servidor local estricto (solo 127.0.0.1).

Igual que `python -m http.server`, pero con `Cache-Control: no-cache` para que el navegador
revalide cada fichero (304 si no ha cambiado) y nunca muestre una versión antigua de la
plataforma tras una actualización.

Uso: python servidor_local.py PUERTO CARPETA
"""
import functools
import http.server
import sys


class SinCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def log_message(self, *a):  # silencioso
        pass


def main():
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8780
    carpeta = sys.argv[2] if len(sys.argv) > 2 else '.'
    h = functools.partial(SinCache, directory=carpeta)
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    with http.server.ThreadingHTTPServer(('127.0.0.1', puerto), h) as srv:
        print(f'CUEVA v4 · http://127.0.0.1:{puerto}/  (solo local; cierre esta ventana para detener)')
        srv.serve_forever()


if __name__ == '__main__':
    main()
