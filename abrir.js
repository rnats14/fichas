// Descifra la app con la clave y la deja guardada en este aparato.
{
  const N = 'fichas-app', $ = i => document.getElementById(i);
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('fichas-acceso', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, fn) => { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('k', mode), r = fn(t.objectStore('k')); t.oncomplete = () => { d.close(); ok(r.result); }; t.onerror = t.onabort = () => no(t.error); }); };
  const material = c => crypto.subtle.importKey('raw', new TextEncoder().encode(c.toLowerCase().replace(/[^a-z0-9]/g, '')), 'PBKDF2', false, ['deriveKey']);
  const version = async () => { const r = await fetch('version.json', { cache: 'no-store' }); if (!r.ok) throw Error('red'); return (await r.json()).v; };
  async function install(mat) {
    const v = await version(), r = await fetch('app.bin?' + v, { cache: 'no-store' }); if (!r.ok) throw Error('red');
    const b = await r.arrayBuffer(), key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: b.slice(0, 16) }, mat, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let p; try { p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, key, b.slice(28)); } catch { throw Error('clave'); }
    const n = new DataView(p).getUint32(0, true), files = JSON.parse(new TextDecoder().decode(p.slice(4, 4 + n))), c = await caches.open(N);
    let o = 4 + n; const L = files.map(f => { const d = p.slice(o, o + f.l); o += f.l; return [f, d]; });
    // la portada va la ultima: hasta entonces sigue la version anterior
    L.sort((x, y) => (x[0].n === 'index.html') - (y[0].n === 'index.html'));
    for (const [f, d] of L) await c.put(new URL(f.n, document.baseURI).href, new Response(d, { headers: { 'Content-Type': f.t } }));
    await kv('readwrite', s => { s.put(mat, 'clave'); return s.put(v, 'version'); });
  }
  if ($('acceso')) { // pantalla de acceso
    let l; try { l = localStorage.getItem('idioma'); } catch {} l = l || (navigator.language || '').slice(0, 2);
    const X = { en: { 'Clave de acceso': 'Access key', 'Entrar': 'Enter', 'Abriendo…': 'Opening…', 'Esa clave no es correcta.': 'That key is not correct.', 'No hay conexión. La primera vez hace falta internet.': 'No connection. You need internet the first time.', 'No se puede abrir en este navegador. Prueba fuera del modo privado.': "It can't open in this browser. Try outside private mode." }, ca: { 'Clave de acceso': "Clau d'accés", 'Entrar': 'Entra', 'Abriendo…': 'Obrint…', 'Esa clave no es correcta.': 'Aquesta clau no és correcta.', 'No hay conexión. La primera vez hace falta internet.': 'No hi ha connexió. La primera vegada cal internet.', 'No se puede abrir en este navegador. Prueba fuera del modo privado.': 'No es pot obrir en aquest navegador. Prova-ho fora del mode privat.' } }[l], tx = t => X && X[t] || t;
    if (X) { document.documentElement.lang = l; $('k').previousSibling.data = tx('Clave de acceso'); $('ok').textContent = tx('Entrar'); }
    const say = (t, busy) => { $('m').textContent = tx(t); $('ok').disabled = !!busy; };
    const enter = async mat => {
      say('Abriendo…', true);
      try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; await install(await mat); location.replace('./' + location.search); }
      catch (e) { say(e.message === 'clave' ? 'Esa clave no es correcta.' : e.message === 'red' || e instanceof TypeError ? 'No hay conexión. La primera vez hace falta internet.' : 'No se puede abrir en este navegador. Prueba fuera del modo privado.'); }
    };
    if (!('serviceWorker' in navigator) || !window.crypto?.subtle) say('No se puede abrir en este navegador. Prueba fuera del modo privado.', true);
    else {
      $('acceso').onsubmit = e => { e.preventDefault(); if ($('k').value.trim()) enter(material($('k').value)); };
      const h = decodeURIComponent(location.hash.slice(1));
      if (h) { $('k').value = h; history.replaceState(null, '', './' + location.search); enter(material(h)); }
      else kv('readonly', s => s.get('clave')).then(m => m && enter(m)).catch(() => {});
    }
  } else { // app abierta: si hay version nueva, la prepara para la proxima vez
    if (location.hash) history.replaceState(null, '', './' + location.search); // la invitacion y la vuelta de Google van tras ?
    addEventListener('load', async () => { try { if (await version() !== await kv('readonly', s => s.get('version'))) await install(await kv('readonly', s => s.get('clave'))); } catch {} });
  }
}
