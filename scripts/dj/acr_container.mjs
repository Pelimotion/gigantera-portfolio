#!/usr/bin/env node
// Cria (uma vez) o container de File Scanning no ACRCloud que o /api/dj/ouvir usa.
// Uso: ACR_TOKEN=... node scripts/dj/acr_container.mjs [--regiao eu-west-1]
// Ou com o token no .env: node scripts/dj/acr_container.mjs --env .env
// Imprime o id do container para pôr em ACR_CONTAINER na Vercel. Se ja existir um "gigantera-dj", reaproveita.

import fs from 'node:fs';

const arg = (n, p) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : p; };
const env = arg('--env');
let token = process.env.ACR_TOKEN;
if (!token && env && fs.existsSync(env)) token = (/^\s*ACR_TOKEN\s*=\s*"?([^"\n]+)"?/m.exec(fs.readFileSync(env, 'utf8')) || [])[1]?.trim();
if (!token) { console.error('Falta ACR_TOKEN (no ambiente ou no --env).'); process.exit(1); }
const regiao = arg('--regiao', process.env.ACR_REGION || 'eu-west-1');
const h = { authorization: 'Bearer ' + token, accept: 'application/json', 'content-type': 'application/json' };

const lista = await fetch(`https://api-v2.acrcloud.com/api/fs-containers?region=${regiao}&name=gigantera-dj`, { headers: h });
if (lista.status === 401 || lista.status === 403) { console.error('O ACRCloud recusou o token. Confira se ele foi criado em console.acrcloud.com/account#/developer.'); process.exit(1); }
const ja = ((await lista.json()).data || []).find((c) => c.name === 'gigantera-dj');
if (ja) { console.log(`Container ja existe.\nACR_CONTAINER=${ja.id}\nACR_REGION=${ja.region}`); process.exit(0); }

const r = await fetch('https://api-v2.acrcloud.com/api/fs-containers', {
  method: 'POST', headers: h,
  body: JSON.stringify({
    name: 'gigantera-dj', region: regiao, audio_type: 'linein', buckets: ['ACRCloud Music'], engine: 1,
    // varre o set inteiro em janelas de 10 s, sem pular
    policy: { type: 'traverse', interval: 0, rec_length: 10 }
  })
});
const d = await r.json().catch(() => ({}));
if (!r.ok) { console.error('Nao criou o container:', r.status, JSON.stringify(d).slice(0, 300)); process.exit(1); }
console.log(`Container criado.\nACR_CONTAINER=${d.data.id}\nACR_REGION=${d.data.region}`);
