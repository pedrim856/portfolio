// Roda um servidor Express com SQLite dentro do navegador (sql.js).
const say = (step, pct) => postMessage({ type: 'progress', step, pct });
onmessage = async (e) => {
  const d = e.data;
  if (d.type === 'boot') {
    try {
      say('Carregando o banco de dados', 20);
      importScripts(d.rt + 'sql-wasm.js');
      const [SQL, seed] = await Promise.all([
        initSqlJs({ locateFile: (f) => d.rt + f }),
        fetch(d.app + 'seed.db').then((r) => { if (!r.ok) throw new Error('seed.db ' + r.status); return r.arrayBuffer(); }),
      ]);
      self.__SQL = SQL; self.__SEED = new Uint8Array(seed); self.__SEED_DAY = d.seedDay; self.__APP = d.app;
      say('Iniciando o servidor', 70);
      importScripts(d.app + 'server.js');
      if (!self.__handle) throw new Error('O servidor não iniciou.');
      postMessage({ type: 'ready' });
    } catch (err) { console.error(err); postMessage({ type: 'error', message: String(err && err.message || err) }); }
    return;
  }
  const port = e.ports[0];
  try {
    const r = await self.__handle(d);
    port.postMessage(r, r.body instanceof ArrayBuffer ? [r.body] : []);
  } catch (err) {
    console.error(err);
    port.postMessage({ status: 500, headers: [['content-type', 'application/json']], body: '{"error":"Erro na demonstração."}' });
  }
};
