#!/usr/bin/env node
// Tranca o set pessoal num cofre criptografado servido em /dj/estudio/.
// Os dados do set (manifest_curadoria.json) entram num unico arquivo AES-256-GCM;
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
const manifesto = path.join(ORIGEM, 'manifest_curadoria.json');
if (!fs.existsSync(manifesto)) { console.error('Manifesto nao encontrado:', manifesto); process.exit(1); }
const m = JSON.parse(fs.readFileSync(manifesto, 'utf8'));
// o cofre guarda so dados; a interface (meu-set.js) e publica e nao revela nada sem o codigo
const dados = { versao: 2, gerado: m.generated_at || new Date().toISOString(), cdn: m.cdn_base_url || '', generos: m.genres || {}, faixas: m.tracks || [] };
const painel = JSON.stringify(dados);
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

console.log(`cofre: ${path.relative(RAIZ, SAIDA)} (${(fs.statSync(SAIDA).size / 1024).toFixed(0)} KB, dados ${(painel.length / 1024).toFixed(0)} KB antes de comprimir)`);
console.log(`faixas no set: ${dados.faixas.length}`);
console.log(novos.DJ_ESTUDIO_CODIGO ? `codigo novo gravado em ${ENV} (DJ_ESTUDIO_CODIGO)` : `codigo de ${ENV} mantido`);
