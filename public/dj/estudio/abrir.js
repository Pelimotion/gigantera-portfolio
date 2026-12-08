// Abre o cofre do estudio: deriva a chave do codigo (PBKDF2), decifra (AES-GCM), descomprime e abre o set.
// "Lembrar neste aparelho" guarda so a chave, como CryptoKey nao exportavel, no IndexedDB deste site.
// /dj/estudio/?sair esquece a chave deste aparelho.

const $ = (s) => document.querySelector(s);
const msg = (t, ok) => { const m = $('#msg'); m.textContent = t; m.className = 'msg' + (ok ? ' ok' : ''); };
const normalizar = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function banco() {
  return new Promise((ok) => {
    try {
      const r = indexedDB.open('gigantera-estudio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}
async function guardada(op, valor) {
  const db = await banco(); if (!db) return null;
  return new Promise((ok) => {
    try {
      const tx = db.transaction('k', op === 'ler' ? 'readonly' : 'readwrite'), st = tx.objectStore('k');
      const r = op === 'ler' ? st.get('chave') : op === 'apagar' ? st.delete('chave') : st.put(valor, 'chave');
      r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}

let cofre = null;
async function lerCofre() {
  if (cofre) return cofre;
  const r = await fetch('/dj/estudio/cofre.bin', { cache: 'no-store' });
  if (!r.ok) throw new Error('sem-cofre');
  const b = new Uint8Array(await r.arrayBuffer());
  if (String.fromCharCode(...b.subarray(0, 4)) !== 'GDJ1') throw new Error('sem-cofre');
  const it = new DataView(b.buffer).getUint32(4);
  cofre = { it, sal: b.slice(8, 24), iv: b.slice(24, 36), dados: b.slice(36) };
  return cofre;
}
async function derivar(codigo, c) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normalizar(codigo)), 'PBKDF2', false, ['deriveKey']);
  // encrypt tambem: as edicoes do set sao guardadas cifradas com a mesma chave
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: c.sal, iterations: c.it, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt', 'encrypt']);
}
async function abrirCom(chave, c) {
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.iv }, chave, c.dados);
  const texto = await new Response(new Blob([claro]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const dados = JSON.parse(texto);
  const { iniciar } = await import('./meu-set.js');
  await iniciar(dados, chave, salHex(c));
}
const salHex = (c) => Array.from(c.sal, (x) => x.toString(16).padStart(2, '0')).join('');

async function inicio() {
  if (!window.crypto || !crypto.subtle || typeof DecompressionStream === 'undefined') { msg('Este navegador é antigo demais para abrir o estúdio. Atualize-o.'); $('#abrir').disabled = true; return; }
  if (new URLSearchParams(location.search).has('sair')) { await guardada('apagar'); history.replaceState(null, '', location.pathname); msg('Este aparelho esqueceu o código.', true); }
  else {
    const g = await guardada('ler');
    // chave lembrada por versao antiga so decifrava: pede o codigo de novo
    if (g && g.chave && !(g.chave.usages || []).includes('encrypt')) { await guardada('apagar'); }
    else if (g && g.chave) {
      try { const c = await lerCofre(); if (g.sal === salHex(c)) { msg('Abrindo…', true); return await abrirCom(g.chave, c); } } catch { /* chave velha: pede o codigo */ }
      await guardada('apagar');
    }
  }
  $('#codigo').focus();
}

$('#f').addEventListener('submit', async (e) => {
  e.preventDefault();
  const b = $('#abrir'); b.disabled = true; msg('Conferindo…', true);
  try {
    const c = await lerCofre();
    const chave = await derivar($('#codigo').value, c);
    try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: c.iv }, chave, c.dados); }
    catch { await new Promise((r) => setTimeout(r, 900)); msg('Código não confere.'); b.disabled = false; $('#codigo').select(); return; }
    if ($('#lembrar').checked) await guardada('gravar', { chave, sal: salHex(c) });
    await abrirCom(chave, c);
  } catch (err) {
    console.error(err);
    msg(err && err.message === 'sem-cofre' ? 'O estúdio não está publicado.' : 'Não deu para abrir agora. Tente de novo.');
    b.disabled = false;
  }
});
inicio();
