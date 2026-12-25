"""Abre la página en Safari de los simuladores de iPhone, la desliza con el dedo y graba. Uso: correr.py "iPhone 16,iPhone SE (3rd generation)" """
import http.server, json, os, subprocess as sp, sys, threading, time, urllib.request, functools
OUT = os.path.abspath(os.environ['SALIDA']); os.makedirs(OUT, exist_ok=True)
LOG = open(f'{OUT}/log.txt', 'w')
def log(*a):
    print(*a, flush=True); print(*a, file=LOG, flush=True)
def sh(c, t=600):
    r = sp.run(c, shell=True, capture_output=True, text=True, timeout=t)
    if r.returncode: log('$', c, '->', r.returncode, r.stderr[-800:])
    return r.stdout
DIAG = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'diag.js')).read()
def guardar():
    """Sube lo que hay a una rama aparte, para verlo mientras corre."""
    if 'REMOTO' not in os.environ: return
    sp.run(f'''set -e; D=$(mktemp -d); cp -R "{OUT}" $D/r; cd $D; git init -q; git config user.name pruebas; git config user.email pruebas@users.noreply.github.com; git add -A; git commit -qm resultados; git push -qf "$REMOTO" HEAD:refs/heads/$RAMA''', shell=True)
samples = {}
REGLAS = {}
for bloque in open('sitio/ahora/_headers').read().strip().split('\n\n'):
    ruta, *ls = bloque.split('\n')
    REGLAS[ruta] = [l.strip().split(': ', 1)[1] for l in ls if l.strip().startswith('Content-Security-Policy')]
log('CSP', {k: len(v) for k, v in REGLAS.items()})
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        if self.command == 'GET':
            r = self.path.split('?')[0]
            for v in REGLAS['/*'] + (REGLAS.get(r, []) if r != '/*' else []): self.send_header('Content-Security-Policy', v)
        super().end_headers()
    def do_POST(self):
        b = self.rfile.read(int(self.headers['content-length'])).decode(); samples.setdefault(self.path, []).append(b)
        self.send_response(204); self.end_headers()
    def do_GET(self):
        p = self.path.split('?')[0]
        if p == '/':
            h = open(self.directory + '/index.html').read().replace('<head>', '<head><script src="/diag.js"></script><style>[data-crystal]::before,[data-crystal]::after{content:"";position:absolute;top:50%;width:10px;height:10px;margin-top:-5px;background:#f0f;z-index:5}[data-crystal]::before{left:0}[data-crystal]::after{right:0}</style>', 1).encode()
            self.send_response(200); self.send_header('content-type', 'text/html; charset=utf-8'); self.send_header('content-length', str(len(h))); self.end_headers(); self.wfile.write(h)
        elif p == '/diag.js':
            h = DIAG.encode(); self.send_response(200); self.send_header('content-type', 'text/javascript'); self.send_header('content-length', str(len(h))); self.end_headers(); self.wfile.write(h)
        else: super().do_GET()
for port, d in ((8001, 'antes'), (8002, 'ahora')):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(H, directory=os.path.abspath('sitio/' + d)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
sp.Popen('appium --log-level error', shell=True, stdout=open(f'{OUT}/appium.txt', 'w'), stderr=sp.STDOUT); time.sleep(6)
def api(m, path, body=None, t=900):
    r = urllib.request.Request('http://127.0.0.1:4723' + path, method=m, data=json.dumps(body or {}).encode() if m == 'POST' else None, headers={'content-type': 'application/json'})
    try: return json.load(urllib.request.urlopen(r, timeout=t))['value']
    except urllib.error.HTTPError as e: log('API', path, e.read()[:600]); raise
devs = json.loads(sh('xcrun simctl list devices available -j'))['devices']
log(sh('sw_vers; xcodebuild -version'), {k.split('.')[-1]: [d['name'] for d in v if 'iPhone' in d['name']] for k, v in devs.items()})
def find(name, ver=''):
    c = [(k, d['udid']) for k, v in devs.items() if ('iOS-' + ver.replace('.', '-')) in k for d in v if d['name'] == name]
    if c: return max(c, key=lambda x: [int(n) for n in x[0].split('iOS-')[1].split('-')])
    rt = json.loads(sh('xcrun simctl list runtimes available -j'))['runtimes']
    for r in sorted((r for r in rt if r['platform'] == 'iOS' and r['version'].startswith(ver)), key=lambda r: r['version'], reverse=True):
        for t in r['supportedDeviceTypes']:
            if t['name'] == name:
                u = sh(f'xcrun simctl create "{name}" {t["identifier"]} {r["identifier"]}').strip()
                if u: return r['identifier'], u
    return None
for name in sys.argv[1].split(','):
    name, _, ver = name.partition('@')
    f = find(name, ver.strip('+'))
    if not f: log('NO HAY', name); continue
    rt, u = f; tag = name.replace(' ', '-').replace('(', '').replace(')', '')
    log('==', name, rt)
    try:
        t0 = time.time(); log(sh(f'xcrun simctl boot {u}; xcrun simctl bootstatus {u} -b', 900)[-300:]); log('encendido', int(time.time() - t0), 's'); guardar()
        for intento in range(4):
            try:
                ses = api('POST', '/session', {'capabilities': {'alwaysMatch': {'platformName': 'iOS', 'appium:automationName': 'XCUITest', 'appium:udid': u, 'appium:bundleId': 'com.apple.mobilesafari', 'appium:noReset': True, 'appium:newCommandTimeout': 900, 'appium:simulatorStartupTimeout': 600000, 'appium:wdaLaunchTimeout': 600000, 'appium:wdaConnectionTimeout': 600000, 'appium:waitForQuiescence': False, 'appium:waitForIdleTimeout': 0}}})
                break
            except Exception as e:
                # La primera vez arma el control del simulador y se puede pasar del límite; la segunda ya está armado.
                log('reintento', repr(e)[:80]); time.sleep(20)
        S = '/session/' + ses['sessionId']
        size = api('GET', S + '/window/rect'); W, Hh = size['width'], size['height']; log('ventana', size, 'sesion a los', int(time.time() - t0)); guardar()
        ex = lambda c, **a: api('POST', S + '/execute/sync', {'script': 'mobile: ' + c, 'args': [a]})
        def drag(y0, y1, v): ex('dragFromToWithVelocity', pressDuration=0.05, holdDuration=0.05, fromX=W * .5, fromY=Hh * y0, toX=W * .5, toY=Hh * y1, velocity=v)
        for port, which in (((8002, 'ahora'), (8001, 'antes')) if '+' in ver else ((8002, 'ahora'),)):
            key = f'/{tag}-{which}'
            sh(f'xcrun simctl openurl {u} "http://localhost:{port}/?id={tag}-{which}{os.environ.get("EXTRA", "")}"'); time.sleep(14)
            sh(f'xcrun simctl io {u} screenshot {OUT}/{tag}-{which}-inicio.png'); guardar()
            rec = sp.Popen(['xcrun', 'simctl', 'io', u, 'recordVideo', '--codec', 'h264', '--force', '/tmp/crudo.mp4'], stderr=sp.DEVNULL); time.sleep(2)
            marks = []
            ex('tap', x=W * .5, y=Hh * .2); time.sleep(1)
            def paso(n, fn):
                a = time.time() * 1000; fn(); marks.append([n, a, time.time() * 1000]); time.sleep(1.5)
            # primer logo: despacio, soltar, esperar, volver; después tirones
            for i in range(4): paso(f'lento{i}', lambda: drag(.7, .45, 250))
            for i in range(2): paso(f'vuelta{i}', lambda: drag(.4, .65, 250))
            for i in range(3): paso(f'medio{i}', lambda: drag(.75, .3, 900))
            for i in range(2): paso(f'subir{i}', lambda: drag(.3, .75, 1200))
            for i in range(9): paso(f'rapido{i}', lambda: drag(.8, .25, 2500))
            rec.send_signal(2); rec.wait(60)
            sh(f'ffmpeg -y -v error -i /tmp/crudo.mp4 -vf scale=390:-2 -r 60 -pix_fmt yuv420p -c:v libx264 -preset veryfast -crf 24 {OUT}/{tag}-{which}.mp4')
            sh(f'xcrun simctl io {u} screenshot {OUT}/{tag}-{which}-final.png')
            time.sleep(1)
            json.dump({'marks': marks, 'samples': [x for b in samples.get(key, []) for x in json.loads(b)]}, open(f'{OUT}/{tag}-{which}.json', 'w'))
            log(which, 'muestras', len(samples.get(key, [])), 'segundo', int(time.time() - t0)); guardar()
        api('DELETE', S)
    except Exception as e: log('FALLA', name, repr(e))
    guardar(); sh(f'xcrun simctl shutdown {u}')
sh('pkill -f appium')
