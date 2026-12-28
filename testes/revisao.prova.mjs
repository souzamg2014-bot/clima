// Rodar com o site no ar (python -m http.server 8765 dentro de site/): node testes/revisao.prova.mjs <pasta com puppeteer-core>
// Prova das correções da revisão: contexto WebGL perdido e devolvido, menos movimento na virada do dia, roundRect ausente.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(process.argv[2] + '/package.json'); // pasta que tem o puppeteer-core, como em pagina.prova.mjs
const puppeteer = require('puppeteer-core');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const base = 'http://127.0.0.1:8765/';
async function abrir(q, antes, calmo) {
  const p = await b.newPage(); p.erros = [];
  p.on('pageerror', e => p.erros.push(e.message)); p.on('console', m => m.type() === 'error' && p.erros.push(m.text()));
  await p.setViewport({ width: 390, height: 844 });
  if (calmo) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  if (antes) await p.evaluateOnNewDocument(antes);
  await p.goto(base + q, { waitUntil: 'networkidle0' });
  return p;
}
const espera = ms => new Promise(r => setTimeout(r, ms));
// quanto do céu não é o degradê liso: conta pixels cuja cor difere do vizinho de baixo em mais de um tico
const textura = p => p.evaluate(() => { const c = document.getElementById('ceu'), d = c.getContext('2d').getImageData(0, 0, c.width, Math.floor(c.height * .5)).data; let n = 0;
  for (let i = 0; i < d.length - 4; i += 4 * 7) if (Math.abs(d[i] - d[i + 4]) > 2) n++; return n; });

// 1. Perder e devolver o contexto: as nuvens voltam.
let p = await abrir('?cidade=sao-paulo&condicao=nublado&hora=13', () => {
  const pega = HTMLCanvasElement.prototype.getContext; window.gls = [];
  HTMLCanvasElement.prototype.getContext = function (tipo, ...r) { const g = pega.call(this, tipo, ...r); if (tipo === 'webgl' && g) window.gls.push(g); return g; };
});
await espera(500);
const antes = await textura(p);
await p.evaluate(() => { window.ext = window.gls.map(g => g.getExtension('WEBGL_lose_context')); window.ext.forEach(e => e.loseContext()); });
await espera(500);
const perdido = await textura(p);
await p.evaluate(() => window.ext.forEach(e => e.restoreContext()));
await espera(800);
const depois = await textura(p);
console.log('textura do céu: antes', antes, '| contexto perdido', perdido, '| devolvido', depois);
assert.ok(antes > 100 && perdido < antes / 4 && depois > antes / 2, 'as nuvens voltam depois de o contexto voltar');
assert.deepEqual(p.erros, []);
await p.close();

// 2. Menos movimento: parado na virada entre dois dias, o texto continua visível.
p = await abrir('?cidade=sao-paulo', null, true);
await p.evaluate(() => { const s = document.getElementById('semana'), r = s.getBoundingClientRect(), n = +getComputedStyle(s).getPropertyValue('--dias'); scrollTo(0, scrollY + r.top + (r.height - innerHeight) * 2 / n); });
await espera(400);
assert.equal(await p.evaluate(() => document.querySelector('#semana .dia').style.opacity), '1');
assert.deepEqual(p.erros, []);
await p.close();

// 3. Navegador sem roundRect: a página segue desenhando.
p = await abrir('?cidade=sao-paulo&hora=14', () => { delete CanvasRenderingContext2D.prototype.roundRect; });
await espera(500);
assert.deepEqual(p.erros, []);
assert.ok(await p.evaluate(() => { const c = document.getElementById('efeitos'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }), 'os botões foram desenhados');
await p.screenshot({ path: 'sem-roundrect.png' });
await p.close();
await b.close();
console.log('As correções da revisão passaram.');
