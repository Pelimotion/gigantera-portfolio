#!/usr/bin/env node
// Tranca o estudio de curadoria do Felipe num cofre criptografado servido em /dj/estudio/.
// O painel e os dados (manifesto, promos, historico) entram num unico arquivo AES-256-GCM;
// a chave sai do codigo de acesso por PBKDF2-SHA256 (600 mil rodadas). Sem o codigo, nada e legivel,
// nem no site nem no repositorio publico.
//
// Uso:  node scripts/dj/trancar.mjs [--env <arquivo .env>] [--origem <pasta da Curadoria Musical>]
// O codigo fica no .env como DJ_ESTUDIO_CODIGO (criado na primeira vez se nao existir).
// Para trocar o codigo: apague DJ_ESTUDIO_CODIGO e DJ_ESTUDIO_SAL do .env e rode de novo.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const arg = (n, padrao) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : padrao; };
const ENV = path.resolve(arg('--env', path.join(RAIZ, '.env')));
const ORIGEM = path.resolve(arg('--origem', '/Volumes/PLM_SSD_01/Dev/apps/Curadoria Musical'));
const SAIDA = path.join(RAIZ, 'public/dj/estudio/cofre.bin');
const ITERACOES = 600000;
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem I, O, 0, 1: nada que confunda ao digitar

const normalizar = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function lerEnv() {
  const v = {};
  if (fs.existsSync(ENV)) for (const l of fs.readFileSync(ENV, 'utf8').split(/\r?\n/)) { const m = /^\s*(DJ_ESTUDIO_[A-Z]+)\s*=\s*"?([^"\n]*)"?\s*$/.exec(l); if (m) v[m[1]] = m[2].trim(); }
  return v;
}
function gravarEnv(pares) {
  const linhas = Object.entries(pares).map(([k, x]) => `${k}=${x}`).join('\n');
  const atual = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '';
  fs.writeFileSync(ENV, atual + (atual && !atual.endsWith('\n') ? '\n' : '') + '\n# Estudio de curadoria trancado em /dj/estudio (scripts/dj/trancar.mjs)\n' + linhas + '\n', { mode: 0o600 });
}
function gerarCodigo() {
  const b = crypto.randomBytes(12);
  let s = '';
  for (let i = 0; i < 12; i++) s += ALFABETO[b[i] & 31];
  return s.match(/.{4}/g).join('-');
}

const env = lerEnv();
let codigo = process.env.DJ_ESTUDIO_CODIGO || env.DJ_ESTUDIO_CODIGO;
let sal = env.DJ_ESTUDIO_SAL;
const novos = {};
if (!codigo) { codigo = gerarCodigo(); novos.DJ_ESTUDIO_CODIGO = codigo; }
if (!sal) { sal = crypto.randomBytes(16).toString('hex'); novos.DJ_ESTUDIO_SAL = sal; }
if (normalizar(codigo).length < 10) { console.error('O codigo precisa de pelo menos 10 letras ou numeros.'); process.exit(1); }

// painel e dados
const painelArq = path.join(ORIGEM, 'PAINEL_UNIFICADO_CURADORIA.html');
if (!fs.existsSync(painelArq)) { console.error('Painel nao encontrado:', painelArq); process.exit(1); }
let painel = fs.readFileSync(painelArq, 'utf8');
const lerJson = (nome, padrao) => {
  for (const p of [path.join(ORIGEM, nome), path.join(ORIGEM, 'radar_sets', nome)]) if (fs.existsSync(p)) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { /* invalido */ } }
  return padrao;
};
const dados = {
  'manifest_curadoria.json': lerJson('manifest_curadoria.json', { tracks: [], genres: {} }),
  'promos_pools_data.json': lerJson('promos_pools_data.json', { labels: [] }),
  'hunter_history.json': lerJson('hunter_history.json', { status: 'success', history: [] })
};
const json = JSON.stringify(dados).replace(/</g, '\\u003c');
// o painel pede os dados por fetch: responde de dentro do cofre, sem rede
const calco = `<script>window.__COFRE_DADOS__=${json};(function(){var D=window.__COFRE_DADOS__,f=window.fetch.bind(window);window.fetch=function(u,o){try{var s=typeof u==='string'?u:(u&&u.url)||'';var n=new URL(s,location.href).pathname.split('/').pop();if(D&&Object.prototype.hasOwnProperty.call(D,n)){return Promise.resolve(new Response(JSON.stringify(D[n]),{status:200,headers:{'content-type':'application/json'}}));}}catch(e){}return f(u,o);};})();</script>`;
painel = /<head[^>]*>/i.test(painel) ? painel.replace(/<head[^>]*>/i, (m) => m + '\n' + calco) : calco + painel;
painel = painel.replace(/<title>[^<]*<\/title>/i, '<title>Estudio</title>');
if (!/name="robots"/i.test(painel)) painel = painel.replace(/<head[^>]*>/i, (m) => m + '\n<meta name="robots" content="noindex, nofollow">');

const texto = zlib.gzipSync(Buffer.from(painel, 'utf8'), { level: 9 });
const salBuf = Buffer.from(sal, 'hex');
const chave = crypto.pbkdf2Sync(normalizar(codigo), salBuf, ITERACOES, 32, 'sha256');
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv('aes-256-gcm', chave, iv);
const cifrado = Buffer.concat([c.update(texto), c.final(), c.getAuthTag()]);
const cab = Buffer.alloc(8); cab.write('GDJ1', 0, 'ascii'); cab.writeUInt32BE(ITERACOES, 4);
fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, Buffer.concat([cab, salBuf, iv, cifrado]));
if (Object.keys(novos).length) gravarEnv(novos);

console.log(`cofre: ${path.relative(RAIZ, SAIDA)} (${(fs.statSync(SAIDA).size / 1024).toFixed(0)} KB, painel ${(painel.length / 1024).toFixed(0)} KB antes de comprimir)`);
console.log(`faixas no manifesto: ${(dados['manifest_curadoria.json'].tracks || []).length}`);
console.log(novos.DJ_ESTUDIO_CODIGO ? `codigo novo gravado em ${ENV} (DJ_ESTUDIO_CODIGO)` : `codigo de ${ENV} mantido`);
