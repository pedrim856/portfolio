// Moldura de cada demo: carrega o app, mostra o progresso e a barra de controle.
const D = window.DEMO;
const $ = (s) => document.querySelector(s);
const here = new URL('./', location.href).href;
const rt = new URL('../rt/', here).href;
const frame = $('#app'), gate = $('#gate'), bar = $('#progress i'), step = $('#step');
const id = Math.random().toString(36).slice(2, 10);
const progress = (text, pct) => { step.textContent = text; bar.style.transform = `scaleX(${pct / 100})`; };

function fail(message) {
  console.error(message);
  document.body.dataset.state = 'error';
  step.textContent = 'Este navegador não conseguiu abrir a demonstração. Tente no Chrome, Edge ou Firefox, fora da janela anônima.';
}
function show(src) {
  progress('Embarque liberado', 100);
  frame.addEventListener('load', () => { document.body.dataset.state = 'ready'; }, { once: true });
  frame.src = src;
}

async function controller() {
  if (!('serviceWorker' in navigator)) throw new Error('sem service worker');
  const reg = await navigator.serviceWorker.register(new URL('../sw.js', here), { scope: new URL('../', here).pathname });
  await navigator.serviceWorker.ready;
  if (!reg.active) throw new Error('service worker inativo');
}

async function start() {
  if (D.runtime === 'static') return show(D.start);
  progress('Preparando', 3);
  await controller();
  const worker = new Worker(rt + (D.runtime === 'py' ? 'worker-py.js' : 'worker-node.js'));
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'demo-request' && e.data.id === id) worker.postMessage(e.data, [e.ports[0]]);
  });
  navigator.serviceWorker.startMessages();
  worker.onerror = (e) => fail(e.message);
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') progress(data.step, data.pct);
    else if (data.type === 'error') fail(data.message);
    else if (data.type === 'ready') show(`${here}~${id}${D.start}`);
  };
  worker.postMessage({ type: 'boot', rt, app: here, packages: D.packages || [], asgi: !!D.asgi, seedDay: D.seedDay });
}
$('#restart').addEventListener('click', () => location.reload());
start().catch((e) => fail(e.message));
