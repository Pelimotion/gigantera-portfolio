/**
 * ACERVO NO PAINEL. As obras nao vivem mais no painel: vem de /acervo.json, o mesmo arquivo que a praia, a galeria
 * e a Bateira leem. Aqui fica um rascunho local; a previa mostra o rascunho no site inteiro, so neste navegador;
 * o arquivo baixado substitui src/data/acervo.json.
 */
(function () {
  const RASCUNHO = 'gigantera_acervo_rascunho', PREVIA = 'gigantera_previa_acervo', CDN = 'https://gigantera-penumbra.b-cdn.net/gigantera-portfolio';
  const LUGARES = [
    ['', 'Automático: primeiro lugar vago'], ['vela', '18h Vela'], ['pedra', '19h Pedra'], ['cais', '20h Cais'], ['cerracao', '21h Cerração'], ['procissao', '22h Procissão'],
    ['rede', '23h Rede estendida'], ['casco', '0h Casco'], ['torre', '1h Torre'], ['lanco', '2h Lanço'], ['tubos', '3h Tubos de TV'], ['barco', 'Vela de barco fundeado'], ['fora', 'Não aparece no mar']
  ];
  let base = null, acervo = null;
  const copia = (o) => JSON.parse(JSON.stringify(o));
  const valido = (a) => !!a && Array.isArray(a.obras) && a.obras.length > 0;
  function caminho(s) { s = String(s || ''); if (s.startsWith('cdn:')) return `${CDN}/${s.slice(4)}`; if (s.startsWith('mar:')) return `/bateira/obras/${s.slice(4)}`; if (s.startsWith('site:')) return `/${s.slice(5)}`; return s; }
  const mini = (o) => (o.leve ? `/bateira/obras/${o.leve}-mini.jpg` : caminho(o.imageSrc));
  async function carregar() {
    try { const r = await fetch('/acervo.json', { cache: 'no-cache' }); if (r.ok && /json/.test(r.headers.get('content-type') || '')) base = await r.json(); } catch (e) { console.warn('[acervo] publicado indisponivel', e); }
    let r = null; try { r = JSON.parse(localStorage.getItem(RASCUNHO) || 'null'); } catch { /* rascunho quebrado */ }
    acervo = valido(r) ? r : valido(base) ? copia(base) : { versao: 1, obras: [], velas: [], telao: '' }; return acervo;
  }
  const mudou = () => !!base && JSON.stringify(base) !== JSON.stringify(acervo);
  function gravar(obras) { acervo.obras = obras; try { if (mudou()) localStorage.setItem(RASCUNHO, JSON.stringify(acervo)); else localStorage.removeItem(RASCUNHO); if (localStorage.getItem(PREVIA)) localStorage.setItem(PREVIA, JSON.stringify(acervo)); } catch (e) { alert('Não foi possível guardar o rascunho neste navegador: ' + e.message); } estado(); }
  /** problemas que o visitante veria. Erro impede baixar; aviso so informa */
  function conferir() {
    const erros = [], avisos = [], ids = new Set(), lug = {};
    for (const o of acervo.obras) {
      const n = o.title || o.id || 'obra sem nome'; if (!o.id) erros.push(`${n}: falta o id`); if (ids.has(o.id)) erros.push(`${n}: id repetido (${o.id})`); ids.add(o.id);
      if (!o.imageSrc) erros.push(`${n}: falta a imagem`); if (o.medium === 'video' && !o.videoSrc && !o.previewSrc) erros.push(`${n}: é vídeo e não tem arquivo`);
      for (const k of ['imageSrc', 'videoSrc', 'previewSrc']) if (o[k] && !/^(cdn:|mar:|site:|https?:\/\/|\/|\w)/.test(o[k])) erros.push(`${n}: caminho inválido em ${k}`);
      const l = o.mar && o.mar.lugar; if (l && l !== 'barco' && l !== 'fora') { if (!LUGARES.some((x) => x[0] === l)) erros.push(`${n}: lugar do mar desconhecido (${l})`); else if (lug[l]) avisos.push(`${n} e ${lug[l]} pedem o mesmo lugar no mar. A segunda vai para outro`); lug[l] = n; }
      if (o.medium === 'video' && !o.leve) avisos.push(`${n}: sem versão leve. No mar ela vem do Bunny, mais pesada. Use npm run acervo`);
      if (!o.tecnica) avisos.push(`${n}: sem técnica. A ficha pública e o crédito usam os materiais`);
      if (!o.en) avisos.push(`${n}: sem ficha em inglês. A página em inglês mostra o original`);
      if (o.mar && o.mar.lugar !== 'fora' && o.medium === 'video' && !o.mar.fala) avisos.push(`${n}: sem frase no mar`);
    }
    return { erros, avisos };
  }
  function estado() {
    const el = document.getElementById('acervoEstado'); if (!el) return; const { erros, avisos } = conferir(); let previa = false; try { previa = !!localStorage.getItem(PREVIA); } catch { /* nada */ }
    el.replaceChildren(); const p = document.createElement('p'); p.style.margin = '0'; p.textContent = `${acervo.obras.length} obras. ${mudou() ? 'Rascunho com mudanças ainda não publicadas.' : 'Igual ao que está no ar.'}${previa ? ' Prévia ligada neste navegador.' : ''}`; el.append(p);
    for (const [l, c] of [[erros, '#ff8a7a'], [avisos, '#e4c379']]) for (const t of l) { const q = document.createElement('p'); q.style.cssText = `margin:6px 0 0;color:${c}`; q.textContent = t; el.append(q); }
    document.getElementById('acervoBaixar').disabled = erros.length > 0;
  }
  function previa() { try { localStorage.setItem(PREVIA, JSON.stringify(acervo)); } catch (e) { return alert('Sem espaço para a prévia: ' + e.message); } estado(); window.open('/', '_blank'); }
  function sairPrevia() { try { localStorage.removeItem(PREVIA); } catch { /* nada */ } estado(); }
  function baixar() { const { erros } = conferir(); if (erros.length) return; const u = URL.createObjectURL(new Blob([JSON.stringify(acervo, null, 2) + '\n'], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'acervo.json'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
  function descartar() { if (!valido(base) || !confirm('Descartar o rascunho e voltar às obras que estão no ar?')) return null; acervo = copia(base); try { localStorage.removeItem(RASCUNHO); localStorage.removeItem(PREVIA); } catch { /* nada */ } estado(); return acervo.obras; }
  function importar(arquivo, pronto) { arquivo.text().then((t) => { const a = JSON.parse(t); if (!valido(a)) throw new Error('não há obras no arquivo'); acervo = { versao: 1, velas: [], telao: '', ...a }; gravar(acervo.obras); pronto(acervo.obras); }).catch((e) => alert('Arquivo de acervo inválido: ' + e.message)); }
  window.GigAcervo = { LUGARES, carregar, gravar, caminho, mini, conferir, estado, previa, sairPrevia, baixar, descartar, importar, get obras() { return acervo ? acervo.obras : []; } };
})();
