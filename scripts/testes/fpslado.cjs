// node fpslado.cjs <pasta do repo> <rotulo> [args do final.cjs]: roda o final.cjs daquele repo anotando o fps medio e minimo por fase (comparar branch e main lado a lado, ver README)
const repo = process.argv[2], rot = process.argv[3]; const lib = require(repo + '/scripts/testes/lib.cjs');
const amostras = []; const est0 = lib.est;
lib.est = async (p) => { const e = await est0(p); if (e && e.fps) amostras.push([e.fase, e.fps]); return e; };
process.argv.splice(2, 2);
process.on('exit', () => {
  const por = {}; for (const [f, v] of amostras) (por[f] = por[f] || []).push(v);
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  console.log(rot, 'amostras', amostras.length, Object.entries(por).map(([f, a]) => `${f}: med ${med(a).toFixed(0)} min ${Math.min(...a).toFixed(0)}`).join(' | '));
});
require(repo + '/scripts/testes/final.cjs');
