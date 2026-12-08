// Worker de analise: recebe o audio mono ja decodificado e devolve BPM, tom, onda etc.
import { analisar } from './motor.js';

self.onmessage = (e) => {
  const { id, mono, sr, op } = e.data || {};
  try {
    const r = analisar(mono, sr, op);
    self.postMessage({ id, ok: true, r });
  } catch (err) {
    self.postMessage({ id, ok: false, erro: String((err && err.message) || err) });
  }
};
self.postMessage({ pronto: true });
