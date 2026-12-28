// O céu da página: o estado (conta pura, testada em testes/ceu.test.mjs) e o desenho em canvas.
// Sem biblioteca. Seis condições, de dia e de noite, com passagem contínua entre elas.

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const entre = (a, b, t) => a + (b - a) * t;
export const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (a, b, v) => { const t = lim((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Cada condição: quanto tem de nuvem, chuva, raio, neblina e sol, e as cores do céu (alto, baixo).
export const CENAS = {
  limpo:      { nuvens: .06, chuva: 0,  raio: 0, neblina: 0,   sol: 1,   dia: ['#3f8fe6', '#a8d4fb'], noite: ['#040a22', '#14265a'] },
  parcial:    { nuvens: .45, chuva: 0,  raio: 0, neblina: 0,   sol: .9,  dia: ['#4a8fd9', '#b5d5f3'], noite: ['#060c24', '#1a2a55'] },
  nublado:    { nuvens: 1,   chuva: 0,  raio: 0, neblina: .15, sol: .12, dia: ['#8794a3', '#c9d0d8'], noite: ['#10151f', '#2a3240'] },
  neblina:    { nuvens: .4,  chuva: 0,  raio: 0, neblina: 1,   sol: .2,  dia: ['#a3abb1', '#dfe3e5'], noite: ['#141a22', '#333b45'] },
  chuva:      { nuvens: .9,  chuva: .7, raio: 0, neblina: .1,  sol: .04, dia: ['#33465a', '#5c7085'], noite: ['#0a1019', '#222d3a'] },
  tempestade: { nuvens: 1,   chuva: 1,  raio: 1, neblina: .1,  sol: 0,   dia: ['#1c2238', '#3d4462'], noite: ['#080a14', '#1c2033'] },
};
const POENTE = [255, 150, 90], CALOR = [255, 214, 160];
const cena = d => CENAS[d && d.condicao] || CENAS.nublado; // condição desconhecida ou sem dado: nublado

// dia e prox: {condicao, max}. u: quanto do dia já rolou (0 a 1). hora: hora local, de 0 a 24.
export function estado(dia, prox, u, hora) {
  const a = cena(dia), b = prox ? cena(prox) : a, w = suave(.82, 1, u);
  const altura = Math.sin(Math.PI * (hora - 6) / 12);          // sol acima (+) ou abaixo (-) do horizonte
  const noite = suave(.1, -.15, altura);
  const n = k => entre(a[k], b[k], w);
  const cor = i => mistura(mistura(hex(a.dia[i]), hex(a.noite[i]), noite), mistura(hex(b.dia[i]), hex(b.noite[i]), noite), w);
  const nuvens = n('nuvens'), poente = Math.exp(-((altura / .22) ** 2)) * (1 - nuvens * .75);
  const calor = lim(((dia && dia.max || 0) - 30) / 10) * .3 * (1 - noite) * (1 - nuvens);
  return {
    topo: mistura(cor(0), POENTE, poente * .08),
    base: mistura(mistura(cor(1), CALOR, calor), POENTE, poente * .45),
    nuvens, chuva: n('chuva'), raio: n('raio'), neblina: n('neblina'), noite,
    sol: { x: .12 + .76 * lim((hora - 6) / 12), y: .74 - .56 * altura, forca: n('sol') * suave(-.08, .12, altura) },
    estrelas: noite * (1 - nuvens * .85), lua: noite * (1 - nuvens) ** .6,
  };
}

// Cor do céu na altura y (0 no alto, 1 embaixo) e a tinta que se lê melhor em cima dela.
export const corEm = (e, y) => mistura(e.topo, e.base, lim(y));
export const luz = c => c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; })
  .reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
export const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const CLARA = [255, 255, 255], ESCURA = [0, 4, 10];
export const tinta = fundo => contraste(CLARA, fundo) >= contraste(ESCURA, fundo) ? CLARA : ESCURA;
export const rgb = c => `rgb(${c.map(Math.round).join(',')})`;

const acaso = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

export function criarCeu(tela) {
  const c = tela.getContext('2d');
  let L = 0, A = 0, raioEm = -9, proxRaio = 3, risco = [];
  // Dois carimbos de nuvem: a clara e a de chuva.
  const carimbos = ['255,255,255', '46,54,68'].map(cor => {
    const n = document.createElement('canvas'), g = n.getContext('2d');
    n.width = 320; n.height = 170;
    for (const [x, y, R] of [[84, 108, 58], [140, 84, 74], [200, 92, 70], [246, 112, 52], [116, 120, 50], [176, 122, 56], [60, 124, 40]]) {
      const q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, `rgba(${cor},.9)`); q.addColorStop(.55, `rgba(${cor},.5)`); q.addColorStop(1, `rgba(${cor},0)`);
      g.fillStyle = q; g.fillRect(0, 0, 320, 170);
    }
    return n;
  });
  function medir() {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    L = tela.clientWidth; A = tela.clientHeight;
    tela.width = L * r; tela.height = A * r; c.setTransform(r, 0, 0, r, 0, 0);
  }
  const disco = (x, y, R, dentro, fora) => {
    const g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, dentro); g.addColorStop(1, fora);
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
  };

  function pintar(e, t) {
    if (tela.clientWidth !== L || tela.clientHeight !== A) medir();
    const fundo = c.createLinearGradient(0, 0, 0, A);
    fundo.addColorStop(0, rgb(e.topo)); fundo.addColorStop(1, rgb(e.base));
    c.globalAlpha = 1; c.fillStyle = fundo; c.fillRect(0, 0, L, A);
    const menor = Math.min(L, A);

    if (e.estrelas > .02) {
      c.fillStyle = '#fff';
      for (let k = 0; k < 90; k++) {
        c.globalAlpha = e.estrelas * (.35 + .65 * Math.abs(Math.sin(t * .5 + k * 1.7)));
        const s = 1 + acaso(k + 400) * 1.4;
        c.fillRect(acaso(k) * L, acaso(k + 200) * A * .78, s, s);
      }
    }
    if (e.lua > .02) {
      c.globalAlpha = e.lua;
      disco(L * .8, A * .27, menor * .22, 'rgba(214,226,255,.22)', 'rgba(214,226,255,0)');
      c.fillStyle = '#eef2ff'; c.beginPath(); c.arc(L * .8, A * .27, menor * .045, 0, 7); c.fill();
    }
    if (e.sol.forca > .1) { // atrás de nuvem fechada o disco não aparece
      const x = e.sol.x * L, y = e.sol.y * A, R = menor * (.085 + .004 * Math.sin(t * .8));
      c.globalAlpha = e.sol.forca;
      disco(x, y, R * 5.5, 'rgba(255,240,200,.5)', 'rgba(255,240,200,0)');
      disco(x, y, R * 2.2, 'rgba(255,248,224,.55)', 'rgba(255,248,224,0)');
      c.fillStyle = '#fffbea'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    }
    const escuro = lim(Math.max(e.chuva * 1.3, e.noite));
    for (let k = 0; k < 12; k++) {
      const forca = lim(e.nuvens * 12 - k) * .9;
      if (forca < .01) continue;
      const larg = (.6 + acaso(k + 9) * .9) * Math.max(L * .62, 340), alt = larg * .53;
      const x = ((acaso(k) * 1.6 + t * (.004 + .006 * acaso(k + 5))) % 1.6 - .35) * L;
      const y = (acaso(k + 3) * (.5 - .22 * e.chuva) - .14) * A; // com chuva as nuvens sobem e viram teto
      if (escuro < .99) { c.globalAlpha = forca * (1 - escuro); c.drawImage(carimbos[0], x, y, larg, alt); }
      if (escuro > .01) { c.globalAlpha = forca * escuro; c.drawImage(carimbos[1], x, y, larg, alt); }
    }
    if (e.neblina > .02) {
      for (let k = 0; k < 3; k++) {
        const y = (.3 + .22 * k + .03 * Math.sin(t * .2 + k * 2)) * A, h = A * .34;
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, 'rgba(236,239,241,0)'); g.addColorStop(.5, `rgba(236,239,241,${.42 * e.neblina})`); g.addColorStop(1, 'rgba(236,239,241,0)');
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, y, L, h);
      }
    }
    if (e.chuva > .02) {
      c.globalAlpha = 1; c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 1.2; c.beginPath();
      for (let k = 0, n = Math.round(e.chuva * 170); k < n; k++) {
        const x = ((acaso(k) + t * .06) % 1) * (L + 80) - 20;
        const y = ((acaso(k + 50) + t * (1.1 + acaso(k + 7) * .7)) % 1) * (A + 40) - 40;
        c.moveTo(x, y); c.lineTo(x - 5, y + 16 + 12 * acaso(k + 90));
      }
      c.stroke();
    }
    if (e.chuva > .02) { // pingos no vidro: crescem parados, depois escorrem e somem
      c.fillStyle = '#fff';
      for (let k = 0, n = Math.round(e.chuva * 36); k < n; k++) {
        const f = (t / (5 + acaso(k + 600) * 6) + acaso(k + 610)) % 1, R = (3.5 + acaso(k + 620) * 6.5) * suave(0, .25, f);
        const desce = f > .55 ? ((f - .55) / .45) ** 2 : 0, some = 1 - suave(.85, 1, f);
        const y0 = (.05 + acaso(k + 640) * .8) * A, y = y0 + desce * A * .45;
        const x = (.04 + acaso(k + 630) * .92) * L + Math.sin(desce * 9 + k) * 3;
        if (desce) { c.globalAlpha = some * .22; c.fillRect(x - .8, y0, 1.6, y - y0); }
        const g = c.createRadialGradient(x - R * .3, y - R * .35, R * .1, x, y, R);
        g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.28, 'rgba(255,255,255,.12)');
        g.addColorStop(.8, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,.45)');
        c.globalAlpha = some; c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R * .85, R * (1 + desce * .8), 0, 0, 7); c.fill();
        c.fillStyle = '#fff';
      }
    }
    if (e.raio > .5 && t > proxRaio) { // um clarão a cada 4 a 10 segundos, bem abaixo de três por segundo
      raioEm = t; proxRaio = t + 4 + acaso(Math.floor(t)) * 6;
      let x = L * (.2 + acaso(Math.floor(t) + 3) * .6), y = 0; risco = [[x, y]];
      while (y < A * .62) { x += (acaso(y + t) - .5) * 70; y += 24 + acaso(y) * 40; risco.push([x, y]); }
    }
    const idade = t - raioEm;
    if (idade >= 0 && idade < .24) {
      c.globalAlpha = (1 - idade / .24) * .2; c.fillStyle = '#fff'; c.fillRect(0, 0, L, A);
      c.globalAlpha = 1 - idade / .24; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath();
      risco.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    }
    c.globalAlpha = 1;
  }
  return { pintar };
}
