// Roda um projeto Django ou FastAPI dentro do navegador (Pyodide).
let handle;
const say = (step, pct) => postMessage({ type: 'progress', step, pct });
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.arrayBuffer(); };

onmessage = async (e) => {
  const d = e.data;
  if (d.type === 'boot') {
    try { await boot(d); postMessage({ type: 'ready' }); }
    catch (err) { postMessage({ type: 'error', message: String(err && err.message || err) }); }
    return;
  }
  const port = e.ports[0];
  try {
    const body = d.body ? new Uint8Array(d.body) : new Uint8Array();
    const res = await handle(d.method, d.prefix, d.path, d.query, JSON.stringify(d.headers), body, d.origin);
    const [status, headers, bytes] = res.toJs(); res.destroy();
    const out = bytes.slice().buffer;
    port.postMessage({ status, headers: JSON.parse(headers), body: out }, [out]);
  } catch (err) {
    console.error(err);
    port.postMessage({ status: 500, headers: [['content-type', 'text/plain; charset=utf-8']], body: 'Erro na demonstração.' });
  }
};

async function boot({ rt, app, packages, seedDay, asgi }) {
  say('Carregando o Python', 8);
  const lib = asgi ? null : get(rt + 'django.zip'), code = get(app + 'app.zip');
  importScripts(rt + 'pyodide/pyodide.js');
  const py = await loadPyodide({ indexURL: rt + 'pyodide/' });
  say('Preparando o banco de dados', 45);
  await py.loadPackage(packages, { messageCallback() {} });
  if (lib) {
    say('Instalando o Django', 60);
    py.unpackArchive(await lib, 'zip', { extractDir: '/lib/demo' });
  }
  py.unpackArchive(await code, 'zip', { extractDir: '/app' });
  say('Iniciando o aplicativo', 80);
  py.globals.set('SEED_DAY', seedDay);
  await py.runPythonAsync(DATES + (asgi ? ASGI : DJANGO));
  handle = py.globals.get('handle');
}

const DATES = `
import sys, os, io, json, sqlite3, mimetypes, datetime
sys.path[:0] = ['/app', '/lib/demo']
os.chdir('/app')

# Os dados fictícios foram criados em SEED_DAY; leva todas as datas para a semana atual,
# em semanas inteiras, para manter os dias da semana.
def shift_dates(db, weeks=True):
    monday = lambda d: d - datetime.timedelta(days=d.weekday() if weeks else 0)
    days = (monday(datetime.date.today()) - monday(datetime.date.fromisoformat(SEED_DAY))).days
    if days <= 0: return
    c = sqlite3.connect(db)
    c.execute('PRAGMA foreign_keys=OFF')
    for (t,) in c.execute("select name from sqlite_master where type='table'").fetchall():
        if t.startswith(('django_', 'auth_', 'sqlite_')): continue
        for col in c.execute(f'pragma table_info("{t}")').fetchall():
            n, k = col[1], (col[2] or '').lower()
            if k == 'date': c.execute(f'update or ignore "{t}" set "{n}"=date("{n}", ?) where "{n}" is not null', (f'+{days} days',))
            elif k == 'datetime': c.execute(f"""update or ignore "{t}" set "{n}"=strftime('%Y-%m-%d %H:%M:%f',"{n}", ?) where "{n}" is not null""", (f'+{days} days',))
    c.commit(); c.close()
`;

const DJANGO = `
shift_dates('/app/db.sqlite3')
os.environ['DJANGO_SETTINGS_MODULE'] = 'demo_settings'
os.environ['DJANGO_ALLOW_ASYNC_UNSAFE'] = 'true'  # o Pyodide tem um loop ativo, mas aqui tudo roda em sequência
import django
from django.conf import settings
from django.core.wsgi import get_wsgi_application
from django.contrib.staticfiles import finders
application = get_wsgi_application()
jar = {}

def handle(method, prefix, path, query, headers, body, origin):
    from urllib.parse import unquote
    from http.cookies import SimpleCookie
    body = bytes(body.to_py()) if hasattr(body, 'to_py') else bytes(body)
    headers = json.loads(headers)
    if path.startswith(('/media/', '/static/')):
        rel = unquote(path.split('/', 2)[2])
        if path.startswith('/static/'): f = finders.find(rel)
        else:
            f = os.path.normpath(os.path.join(str(settings.MEDIA_ROOT), rel))
            if not f.startswith(str(settings.MEDIA_ROOT)): f = None
        if f and os.path.isfile(f):
            kind = mimetypes.guess_type(f)[0] or {'.avif': 'image/avif', '.webp': 'image/webp'}.get(os.path.splitext(f)[1], 'application/octet-stream')
            return [200, json.dumps([['content-type', kind], ['cache-control', 'max-age=600']]), open(f, 'rb').read()]
        return [404, '[]', b'']
    scheme, host = origin.split('://')
    env = {
        'REQUEST_METHOD': method, 'SCRIPT_NAME': prefix, 'QUERY_STRING': query,
        'PATH_INFO': unquote(path).encode('utf-8').decode('latin-1'),
        'SERVER_NAME': host.split(':')[0], 'SERVER_PORT': host.split(':')[1] if ':' in host else ('443' if scheme == 'https' else '80'),
        'SERVER_PROTOCOL': 'HTTP/1.1', 'HTTP_HOST': host, 'REMOTE_ADDR': '127.0.0.1',
        'wsgi.version': (1, 0), 'wsgi.url_scheme': scheme, 'wsgi.input': io.BytesIO(body), 'wsgi.errors': sys.stderr,
        'wsgi.multithread': False, 'wsgi.multiprocess': False, 'wsgi.run_once': False,
        'CONTENT_LENGTH': str(len(body)), 'CONTENT_TYPE': headers.get('content-type', ''),
        'HTTP_COOKIE': '; '.join(f'{k}={v}' for k, v in jar.items()),
    }
    for k, v in headers.items():
        if k not in ('content-type', 'content-length', 'cookie', 'host', 'if-modified-since', 'if-none-match'):
            env['HTTP_' + k.upper().replace('-', '_')] = v
    out = {}
    def start(status, hs, exc=None): out['s'], out['h'] = int(status.split()[0]), hs
    result = application(env, start)
    try: data = b''.join(result)
    finally:
        if hasattr(result, 'close'): result.close()
    hs = []
    for k, v in out['h']:
        if k.lower() == 'set-cookie':
            for name, m in SimpleCookie(v).items():
                if m['max-age'] in (0, '0') or not m.value: jar.pop(name, None)
                else: jar[name] = m.coded_value
        elif k.lower() not in ('content-length', 'x-frame-options', 'cross-origin-opener-policy'): hs.append([k, v])
    return [out['s'], json.dumps(hs), data]
`;

// FastAPI: /api vai para o app; o resto são os arquivos da interface.
const ASGI = `
shift_dates('/app/patrimonio.db', weeks=False)  # aqui o dia da semana não importa; nada pode cair no futuro
import anyio.to_thread
from urllib.parse import unquote
async def _direct(func, *args, **kw): return func(*args)  # o navegador não tem threads
anyio.to_thread.run_sync = _direct
from app.main import app as application

async def handle(method, prefix, path, query, headers, body, origin):
    body = bytes(body.to_py()) if hasattr(body, 'to_py') else bytes(body)
    path = unquote(path)
    if not path.startswith('/api/'):
        f = os.path.normpath('/app/web' + path)
        if not f.startswith('/app/web/') or not os.path.isfile(f): f = '/app/web/index.html'
        kind = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8'}.get(os.path.splitext(f)[1]) or mimetypes.guess_type(f)[0] or 'application/octet-stream'
        return [200, json.dumps([['content-type', kind]]), open(f, 'rb').read()]
    scheme, host = origin.split('://')
    hs = [(k.encode(), v.encode('latin-1', 'replace')) for k, v in json.loads(headers).items() if k not in ('host', 'content-length', 'origin')]
    scope = {'type': 'http', 'asgi': {'version': '3.0'}, 'http_version': '1.1', 'method': method, 'scheme': scheme, 'path': path[4:], 'raw_path': path[4:].encode(), 'root_path': '',
             'query_string': query.encode(), 'headers': hs + [(b'host', host.encode()), (b'content-length', str(len(body)).encode())], 'client': ('127.0.0.1', 0), 'server': (host.split(':')[0], 80)}
    sent, out, parts = [False], {}, []
    async def receive():
        if sent[0]: return {'type': 'http.disconnect'}
        sent[0] = True
        return {'type': 'http.request', 'body': body, 'more_body': False}
    async def send(m):
        if m['type'] == 'http.response.start': out['s'], out['h'] = m['status'], m.get('headers', [])
        elif m['type'] == 'http.response.body': parts.append(m.get('body', b''))
    await application(scope, receive, send)
    return [out['s'], json.dumps([[k.decode(), v.decode('latin-1')] for k, v in out['h'] if k != b'content-length']), b''.join(parts)]
`;
