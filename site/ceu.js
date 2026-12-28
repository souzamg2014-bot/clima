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
    mm: entre(dia && dia.chuva || 0, prox ? prox.chuva || 0 : dia && dia.chuva || 0, w), // milímetros previstos: a força da chuva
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

// Um pingo no vidro. Dentro dele o céu aparece de cabeça para baixo: escuro em cima, claro embaixo.
export function gota(c, x, y, R, estica, e, alfa) {
  if (R < .4 || alfa < .02) return;
  const a = R * estica;
  c.globalAlpha = alfa * .3; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x + R * .18, y + R * .4, R * .92, a * .96, 0, 0, 7); c.fill(); // sombra no vidro
  const g = c.createLinearGradient(0, y - a, 0, y + a);
  g.addColorStop(0, rgb(mistura(e.topo, [0, 0, 0], .5))); g.addColorStop(.5, rgb(mistura(e.base, [0, 0, 0], .12))); g.addColorStop(1, rgb(mistura(e.base, CLARA, .6)));
  c.globalAlpha = alfa * .92; c.fillStyle = g; c.beginPath(); c.ellipse(x, y, R * .88, a, 0, 0, 7); c.fill();
  c.lineWidth = Math.max(.5, R * .13);
  c.globalAlpha = alfa * .55; c.strokeStyle = '#000'; c.beginPath(); c.ellipse(x, y, R * .88, a, 0, Math.PI * 1.08, Math.PI * 1.92); c.stroke();          // borda escura em cima
  c.globalAlpha = alfa * .8; c.strokeStyle = '#fff'; c.beginPath(); c.ellipse(x, y, R * .7, a * .8, 0, Math.PI * .18, Math.PI * .82); c.stroke();          // luz embaixo
  c.globalAlpha = alfa; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - R * .3, y - a * .42, R * .22, R * .13, -.6, 0, 7); c.fill();                     // brilho
  c.globalAlpha = 1;
}

// ---- WebGL: um programa que pinta a tela inteira, fora da página. Quem chama copia o resultado com drawImage.
const RUIDO = `precision highp float;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + vec2(17., 9.); a *= .5; } return s; }
`;
export function quadro3d(fragmento) {
  const tela = document.createElement('canvas'), gl = tela.getContext('webgl', { premultipliedAlpha: true });
  if (!gl) throw new Error('WebGL indisponível');
  let p, onde;
  function preparar() { // roda de novo quando o navegador devolve o contexto perdido
  p = gl.createProgram(); onde = {};
  for (const [tipo, texto] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, RUIDO + fragmento]]) {
    const s = gl.createShader(tipo); gl.shaderSource(s, texto); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.viewport(0, 0, tela.width, tela.height);
  }
  preparar();
  tela.addEventListener('webglcontextlost', ev => ev.preventDefault()); // sem isso o contexto não volta
  tela.addEventListener('webglcontextrestored', preparar);
  const local = n => onde[n] ??= gl.getUniformLocation(p, n);
  // valores: número, lista de 2 a 4 números, ou [tamanho, Float32Array] para lista de vetores (nome com [0])
  function desenhar(larg, alt, valores) {
    if (tela.width !== larg || tela.height !== alt) { tela.width = larg; tela.height = alt; gl.viewport(0, 0, larg, alt); }
    for (const [nome, v] of Object.entries(valores)) {
      if (typeof v === 'number') gl.uniform1f(local(nome), v);
      else if (v[1] instanceof Float32Array) gl[`uniform${v[0]}fv`](local(nome), v[1]);
      else gl[`uniform${v.length}fv`](local(nome), v);
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    return tela;
  }
  return { desenhar };
}

// Nuvens: ruído em camadas, deformado por ele mesmo. A luz vem de comparar a nuvem com ela mesma um passo na direção do sol.
const NUVENS = `
uniform vec2 r, sol; uniform float t, nuvens, teto; uniform vec3 luzCor, sombraCor;
float massa(vec2 p){
  vec2 q = p + .5 * vec2(fbm(p * 1.4 + t * .012), fbm(p * 1.4 + 7.3 - t * .01));
  float d = (fbm(q + vec2(t * .02, 0.)) - .5) * 1.7 + .5, corte = mix(.74, .2, nuvens);
  return clamp((d - corte) / .3, 0., 1.); // espessura da nuvem, de 0 a 1
}
void main(){
  vec2 uv = gl_FragCoord.xy / r; uv.y = 1. - uv.y;                       // 0 no alto da tela
  vec2 p = vec2(uv.x * r.x / r.y * 1.25, uv.y * 2.3) + vec2(3., 1.);       // nuvem mais larga do que alta
  float d = massa(p);
  d *= mix(1., 1. - smoothstep(.25, 1.05, uv.y), .55 * (1. - nuvens) + .35 * teto); // céu aberto tem menos nuvem perto do chão; chuva vira teto
  vec2 passo = (sol - uv) / (length(sol - uv) + .35) * .13;                // um passo na direção do sol, sem salto perto dele
  float atras = massa(p + vec2(passo.x * r.x / r.y * 1.25, passo.y * 2.3));
  float luz = clamp(1. - atras * .8 - d * .22, 0., 1.) * (.82 + .36 * fbm(p * 3.1 + 11.)); // o lado do sol é claro; o miolo e o lado oposto escurecem
  vec3 cor = mix(sombraCor, luzCor, clamp(luz, 0., 1.));
  float a = smoothstep(0., .32, d) * .97;                                  // borda macia, miolo cheio
  gl_FragColor = vec4(cor * a, a);
}`;

export function criarCeu(tela) {
  const c = tela.getContext('2d');
  let L = 0, A = 0, raioEm = -9, proxRaio = 3, risco = [];
  let nuvens = null; // as nuvens são um programa WebGL, pintado fora da tela e copiado para cá
  try { nuvens = quadro3d(NUVENS); } catch (erro) { console.warn('Sem WebGL: o céu fica sem nuvens.', erro); } // ponytail: sem WebGL fica só o degradê; desenhar nuvens em 2D se isso aparecer em aparelho real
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
    const menor = Math.min(L, A), forte = lim((e.mm || 0) / 20) ** .6; // 0 na garoa, 1 com 20 mm ou mais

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
    if (e.sol.forca > .25) { // atrás de nuvem fechada o disco não aparece
      const x = e.sol.x * L, y = e.sol.y * A, R = menor * (.085 + .004 * Math.sin(t * .8));
      c.globalAlpha = e.sol.forca;
      disco(x, y, R * 5.5, 'rgba(255,240,200,.5)', 'rgba(255,240,200,0)');
      disco(x, y, R * 2.2, 'rgba(255,248,224,.55)', 'rgba(255,248,224,0)');
      c.fillStyle = '#fffbea'; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    }
    if (nuvens && e.nuvens > .02) {
      const escuro = lim(e.chuva * 1.3), dia = 1 - e.noite, quente = (1 - suave(.1, .4, 1 - e.sol.y / .74)) * dia; // sol baixo: luz alaranjada
      const luzCor = mistura(mistura(mistura([255, 255, 255], [255, 196, 150], quente * .7), [128, 138, 152], escuro), [74, 84, 116], e.noite);
      const sombraCor = mistura(mistura(mistura(e.topo, [150, 170, 200], .55), [52, 60, 74], escuro), [16, 22, 40], e.noite);
      const meio = .5; // metade da resolução: nuvem é macia, e o celular agradece
      c.globalAlpha = 1;
      c.drawImage(nuvens.desenhar(Math.ceil(L * meio), Math.ceil(A * meio), {
        t, r: [Math.ceil(L * meio), Math.ceil(A * meio)], nuvens: e.nuvens, teto: e.chuva, sol: [e.sol.x, e.sol.y],
        luzCor: luzCor.map(v => v / 255), sombraCor: sombraCor.map(v => v / 255) }), 0, 0, L, A);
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
      for (let k = 0, n = Math.round(e.chuva * (60 + 200 * forte)); k < n; k++) {
        const x = ((acaso(k) + t * .06) % 1) * (L + 80) - 20;
        const y = ((acaso(k + 50) + t * (1.1 + acaso(k + 7) * .7)) % 1) * (A + 40) - 40;
        c.moveTo(x, y); c.lineTo(x - 5, y + 16 + 12 * acaso(k + 90));
      }
      c.stroke();
    }
    if (e.chuva > .02) { // pingos na tela: crescem parados, depois escorrem e somem. Mais chuva, mais pingos.
      for (let k = 0, n = Math.round(e.chuva * (8 + 44 * forte)); k < n; k++) {
        const f = (t / (5 + acaso(k + 600) * 6) + acaso(k + 610)) % 1, R = (3 + acaso(k + 620) * (4 + 5 * forte)) * suave(0, .25, f);
        const desce = f > .55 ? ((f - .55) / .45) ** 2 : 0, some = 1 - suave(.85, 1, f);
        const y0 = (.05 + acaso(k + 640) * .8) * A, y = y0 + desce * A * .45;
        const x = (.04 + acaso(k + 630) * .92) * L + Math.sin(desce * 9 + k) * 3;
        if (desce) { c.globalAlpha = some * .16; c.fillStyle = '#fff'; c.fillRect(x - R * .3, y0, R * .6, y - y0); }
        gota(c, x, y, R, 1 + desce * .8, e, some);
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
