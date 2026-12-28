// Prova da página no Chrome de verdade. Precisa da página servida e do puppeteer-core:
//   cd site && python -m http.server 8765
//   node testes/pagina.prova.mjs <pasta que tem node_modules/puppeteer-core> [pasta para as capturas]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const puppeteer = createRequire(process.argv[2] + '/package.json')('puppeteer-core');
const base = process.env.CLIMA_URL || 'http://127.0.0.1:8765/', capturas = process.argv[3];
const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const erros = [];
async function abrir(url, calmo) {
  const p = await b.newPage();
  p.on('console', m => m.type() === 'error' && erros.push(url + ': ' + m.text()));
  p.on('pageerror', e => erros.push(url + ': ' + e.message));
  p.on('request', r => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) erros.push(url + ': pediu algo de fora, ' + r.url()); });
  if (calmo) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.evaluateOnNewDocument(() => { window.quadros = 0; const r = requestAnimationFrame; window.requestAnimationFrame = f => { window.quadros++; return r(f); }; });
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await p.goto(base + url, { waitUntil: 'networkidle0' });
  return p;
}
const espera = ms => new Promise(r => setTimeout(r, ms));

// 1. Três capitais em três fusos: sete dias, nome no título, sem rolagem lateral.
for (const [slug, nome] of [['sao-paulo', 'São Paulo'], ['manaus', 'Manaus'], ['rio-branco', 'Rio Branco']]) {
  const p = await abrir('?cidade=' + slug);
  const v = await p.evaluate(() => ({ titulo: document.title, dias: document.querySelectorAll('#trilho button').length, sobra: document.documentElement.scrollWidth - innerWidth,
    hoje: document.querySelector('#trilho button span').textContent, rodape: document.getElementById('atualizado').textContent }));
  assert.ok(v.titulo.includes(nome), `${slug}: título "${v.titulo}"`);
  assert.ok(v.dias >= 6 && v.dias <= 7, `${slug}: ${v.dias} dias`); // entre a meia-noite e a rodada do robô são seis
  assert.equal(v.sobra, 0, `${slug}: rolagem lateral`);
  assert.ok(v.rodape.startsWith('Atualizado em'), `${slug}: hora da atualização`);
  await p.close();
}

// 2. Cidade que não existe: aparece a lista das 27 capitais.
let p = await abrir('?cidade=atlantida');
assert.deepEqual(await p.evaluate(() => [document.getElementById('aviso').hidden, document.getElementById('pagina').hidden, document.querySelectorAll('#aviso .capitais a').length]), [false, true, 27]);
await p.close();

// 3. O placar leva à capital mais quente.
p = await abrir('');
const quente = await p.evaluate(() => fetch('dados/placar.json').then(r => r.json()).then(j => j.quente.endereco));
await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.evaluate(() => document.getElementById('quente').click())]);
assert.ok(p.url().endsWith('?cidade=' + quente), 'o lado quente abre ' + quente + ': ' + p.url());
await p.close();

// 3b. O mapa do Brasil é desenhado; chuva e vento na ponta fria só aparecem no texto quando o dia tem.
for (const [q, esperado] of [['?condicao=limpo&vento=5', 'Céu limpo.'], ['?condicao=chuva&vento=35', 'Dia de chuva, com vento de 35 km/h.'], ['?condicao=limpo&vento=20', 'Céu limpo, com vento de 20 km/h.']]) {
  p = await abrir(q);
  await p.evaluate(() => document.getElementById('duelo').scrollIntoView()); await new Promise(r => setTimeout(r, 700));
  assert.equal(await p.$eval('#fria .porque', e => e.textContent), esperado, q);
  assert.ok(await p.$eval('#brasil-mapa', c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > c.width * c.height * .2; }), 'o mapa do Brasil ocupa a tela dele: ' + q);
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('.ficha')].every(f => { const a = f.getBoundingClientRect(); return a.width > 0 && a.left >= 0 && a.right <= innerWidth; })), 'as fichas com o número cabem na tela: ' + q);
  await p.close();
}

// 3c. Sem o arquivo do mapa, os dois cartões continuam. Com uma capital só nas duas pontas, fica uma ficha.
p = await b.newPage(); await p.setRequestInterception(true);
p.on('request', r => r.url().endsWith('brasil.json') ? r.respond({ status: 404, body: '' }) : r.continue());
await p.goto(base, { waitUntil: 'networkidle0' });
assert.ok(await p.evaluate(() => !document.getElementById('duelo').hidden && document.getElementById('brasil-area').hidden && document.querySelector('#quente b').textContent.endsWith('°')), 'sem brasil.json os cartões aparecem e o mapa some');
await p.close();
p = await b.newPage(); await p.setRequestInterception(true);
p.on('request', async r => { if (!r.url().endsWith('placar.json')) return r.continue(); const j = await (await fetch(r.url())).json(); j.fria = { ...j.quente }; r.respond({ contentType: 'application/json', body: JSON.stringify(j) }); });
await p.goto(base, { waitUntil: 'networkidle0' });
await p.evaluate(() => document.getElementById('duelo').scrollIntoView()); await new Promise(r => setTimeout(r, 500));
assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.ficha')].map(f => f.hidden)), [false, true], 'uma capital só nas duas pontas: só a ficha quente');
await p.close();

// 3d. O relógio acompanha a rolagem, e o número grande é a temperatura daquela hora.
p = await abrir('', true);
const meioDia = await p.evaluate(async () => {
  const s = document.getElementById('semana'), r = s.getBoundingClientRect(), n = document.querySelectorAll('#trilho button').length;
  scrollTo(0, scrollY + r.top + (r.height - innerHeight) * 1.5 / n); // o meio do segundo dia: por volta do meio-dia
  await new Promise(f => setTimeout(f, 400));
  const dias = (await (await fetch('dados/sao-paulo.json')).json()).dias, hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  return { hora: parseInt(document.querySelector('#relogio b').textContent), titulo: document.getElementById('quando').textContent, grau: parseInt(document.getElementById('max').textContent),
    angulo: document.getElementById('relogio').style.getPropertyValue('--a'), horas: dias.filter(d => d.data >= hoje)[1].horas };
});
const naHora = meioDia.horas.find(([h]) => h === meioDia.hora);
assert.ok(meioDia.hora >= 11 && meioDia.hora <= 12 && meioDia.titulo.endsWith(`às ${meioDia.hora}h`) && Math.abs(parseFloat(meioDia.angulo)) < 15, 'no meio do segundo dia o relógio marca meio-dia: ' + JSON.stringify(meioDia));
assert.ok(naHora && meioDia.grau === Math.round(naHora[1]), 'o número grande é a temperatura da hora escrita: ' + meioDia.grau + ' ' + naHora);
await p.close();
for (const [larg, alt] of [[360, 640], [1366, 650]]) { // em tela baixa o relógio não entra no título nem no número
  p = await abrir('?hora=12', true); await p.setViewport({ width: larg, height: alt }); await new Promise(f => setTimeout(f, 500));
  const livre = await p.evaluate(() => {
    const r = document.getElementById('relogio').getBoundingClientRect();
    return ['quando', 'max'].every(id => { const t = document.createRange(); t.selectNodeContents(document.getElementById(id)); const a = t.getBoundingClientRect(); return a.top >= r.bottom || a.left >= r.right || a.right <= r.left; });
  });
  assert.ok(livre, `o relógio não cobre o título nem o número em ${larg}x${alt}`);
  await p.close();
}

// 3e. A seção das ruas mostra o pôster da capital, a legenda das duas cores e o arquivo para baixar.
p = await abrir('?cidade=teresina', true); await new Promise(f => setTimeout(f, 400));
assert.deepEqual(await p.evaluate(async () => { const a = document.getElementById('baixar'), img = document.getElementById('poster');
  return { visivel: !document.getElementById('mapa').hidden, poster: img.naturalWidth > 0, linhas: document.querySelectorAll('#legenda span').length, nome: a.download, existe: (await fetch(a.href, { method: 'HEAD' })).ok }; }),
  { visivel: true, poster: true, linhas: 2, nome: 'mapa-teresina.jpg', existe: true }, 'a seção das ruas de Teresina');
await p.close();
// 3f. Em tela baixa o pôster encolhe: não cobre o título nem a legenda (São Paulo tem a legenda mais comprida).
for (const [larg, alt] of [[360, 640], [390, 780], [1366, 650]]) {
  p = await b.newPage(); await p.setViewport({ width: larg, height: alt });
  await p.goto(base + '?cidade=sao-paulo', { waitUntil: 'networkidle0' });
  await p.evaluate(() => { const s = document.getElementById('mapa'); scrollTo(0, s.offsetTop + s.offsetHeight - innerHeight); });
  await new Promise(f => setTimeout(f, 500));
  const sobra = await p.evaluate(() => { const c = s => document.querySelector(s).getBoundingClientRect(), img = c('#poster'), pe = c('#mapa .pe'), h2 = c('#mapa h2');
    const cruza = r => img.bottom > r.top + 1 && img.top < r.bottom - 1 && img.right > r.left + 1 && img.left < r.right - 1;
    return { legenda: cruza(pe), titulo: cruza(h2), altura: Math.round(img.height) }; });
  assert.ok(!sobra.legenda && !sobra.titulo && sobra.altura > 120, `o pôster não cobre o texto em ${larg}x${alt}: ${JSON.stringify(sobra)}`);
  await p.close();
}

// 4. Condição desconhecida e os efeitos nos botões: molhado com chuva, foguinho a partir de 28, LED de noite.
p = await abrir('?condicao=granizo&hora=12');
assert.ok(await p.evaluate(() => document.getElementById('frase').textContent.startsWith('Tempo sem descrição')), 'condição desconhecida não quebra');
await p.close();
p = await abrir('?condicao=chuva&hora=12');
assert.ok(await p.evaluate(() => [...document.querySelectorAll('#trilho button')].every(x => +x.dataset.agua > 0 && +x.dataset.calor === 0)), 'com chuva os botões ficam molhados e não pegam fogo');
await p.close();
p = await abrir('?condicao=limpo&hora=12');
assert.ok(await p.evaluate(() => [...document.querySelectorAll('#trilho button')].every(x => (+x.dataset.calor > 0) === (parseInt(x.querySelector('b').textContent) >= 28) && +x.dataset.agua === 0)), 'fogo só acima de 30 graus');
assert.equal(await p.evaluate(() => document.querySelector('.palco').classList.contains('noite')), false, 'meio-dia não acende o LED');
await p.close();
p = await abrir('?condicao=limpo&hora=22');
assert.equal(await p.evaluate(() => document.querySelector('.palco').classList.contains('noite')), true, 'de noite o LED acende');
await p.close();

// 5. As doze cenas (seis condições, dia e noite), para olhar.
if (capturas) for (const c of ['limpo', 'parcial', 'nublado', 'neblina', 'chuva', 'tempestade']) for (const h of [13, 22]) {
  p = await abrir(`?condicao=${c}&hora=${h}`); await espera(700);
  await p.screenshot({ path: `${capturas}/cena-${c}-${h}h.png` }); await p.close();
}

// 6. Menos movimento: nada anima sozinho e nenhuma informação some. Aba oculta: o laço para.
p = await abrir('?hora=12', true);
await espera(600); const antes = await p.evaluate(() => window.quadros); await espera(1000);
assert.ok(await p.evaluate(() => window.quadros) - antes <= 1, 'com menos movimento o desenho não fica em laço');
assert.ok(await p.evaluate(() => document.getElementById('max').textContent.endsWith('°') && document.querySelectorAll('#trilho button').length >= 6), 'com menos movimento a informação continua');
await p.close();
p = await abrir('?hora=12');
await espera(500); const vivo0 = await p.evaluate(() => window.quadros); await espera(500);
assert.ok(await p.evaluate(() => window.quadros) - vivo0 > 10, 'com a aba à vista o céu anima');
const outra = await b.newPage(); await outra.bringToFront(); await espera(500);
const oculto0 = await p.evaluate(() => window.quadros); await espera(1000);
assert.ok(await p.evaluate(() => window.quadros) - oculto0 <= 1, 'com a aba oculta o laço para');
await outra.close(); await p.close();

assert.deepEqual(erros, [], 'erros no console ou pedidos para fora');
console.log('A página passou: 3 capitais, cidade inexistente, placar, mapa do Brasil, relógio, pôster, efeitos, menos movimento e aba oculta.');
await b.close();
