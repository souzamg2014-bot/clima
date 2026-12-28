// O Brasil hoje: o mapa em relevo, com fogo na capital mais quente e gelo na mais fria.
// Na ponta fria, chuva e vento só aparecem quando a previsão do dia traz chuva ou vento forte.
// A tela fica atrás dos cartões de vidro: a luz do fogo e do gelo passa por baixo deles.
import { lim, quadro3d } from './ceu.js';

export const VENTO_FORTE = 20; // km/h: daqui para cima o vento aparece no mapa (brisa moderada na escala Beaufort)
const acaso = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const mistura = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// do azul (18 graus ou menos) ao laranja (40 ou mais), passando pelo amarelo: a mesma régua de .escala na página
const corDe = max => { const t = lim((max - 18) / 22); return t < .5 ? mistura([111, 195, 255], [255, 214, 110], t * 2) : mistura([255, 214, 110], [255, 96, 36], t * 2 - 1); };

// Uma chama em gota: redonda na base, fina na ponta, torta pelo ruído que sobe.
const FOGO = `
uniform vec2 r, p; uniform float t, k, s;
void main(){
  vec2 d = (vec2(gl_FragCoord.x, r.y - gl_FragCoord.y) / k - p) / s;
  float y = -d.y, sobe = max(y, 0.); // y: 0 na base, 1 na ponta
  float n = fbm(vec2(d.x * 2.6, y * 2. - t * 2.2)) * .62 + fbm(vec2(d.x * 6. + 31., y * 4.6 - t * 4.)) * .38;
  float larg = .3 * sqrt(clamp((y + .13) / .3, 0., 1.)) * (1. - smoothstep(.05, 1.15, y)); // a raiz arredonda a base
  float i = clamp((1. - abs(d.x + (n - .5) * .5 * sobe) / max(larg, .001)) * (.55 + n * 1.1) - sobe * .3, 0., 1.) * smoothstep(.01, .1, larg); // onde a gota afina, a chama some em vez de virar um risco
  vec3 cor = mix(vec3(.8, .1, 0.), vec3(1., .48, .03), smoothstep(.06, .34, i));
  cor = mix(cor, vec3(1., .88, .42), smoothstep(.34, .68, i));
  cor = mix(cor, vec3(1., 1., .9), smoothstep(.72, 1., i));
  float a = smoothstep(.03, .26, i);
  gl_FragColor = vec4(cor * a, a);
}`;

// p: o placar.json. onde: { area (o espaço do mapa), fichas: [chip quente, chip frio], cartoes: [quente, fria] }.
export function criarBrasil(tela, geo, p, onde) {
  const c = tela.getContext('2d'), estados = geo.estados.map(d => new Path2D(d)), terra = new Path2D(), base = document.createElement('canvas');
  estados.forEach(e => terra.addPath(e));
  const q = geo.capitais[p.quente.endereco], f = p.fria.endereco === p.quente.endereco ? null : geo.capitais[p.fria.endereco]; // uma capital só nas duas pontas: fica o fogo
  let L = 0, A = 0, r = 1, k = 1, ox = 0, oy = 0, cartoes = [], chama = null;
  try { chama = quadro3d(FOGO); } catch (erro) { console.warn('Sem WebGL: a capital mais quente fica só com a brasa.', erro); }
  const halo = (x, y, R, cor, ctx = c) => { const g = ctx.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2); };
  const noMapa = ctx => { ctx.translate(ox, oy); ctx.scale(k, k); };

  function medir() {
    r = Math.min(window.devicePixelRatio || 1, 2);
    L = tela.clientWidth; A = tela.clientHeight; tela.width = base.width = L * r; tela.height = base.height = A * r;
    const o = tela.getBoundingClientRect(), caixa = el => { const b = el.getBoundingClientRect(); return [b.left - o.left, b.top - o.top, b.width, b.height]; };
    const a = caixa(onde.area); ox = a[0]; oy = a[1]; k = a[2] / geo.larg; cartoes = onde.cartoes.map(caixa);
    [q, f].forEach((xy, i) => { // a ficha de vidro com o número fica do lado do ponto que tem espaço
      const el = onde.fichas[i]; if (!xy) { el.hidden = true; return; }
      const folga = lim(a[2] * .075, 24, 46), cabe = xy[0] * k + folga + el.offsetWidth < a[2];
      el.style.left = xy[0] * k + (cabe ? folga : -folga) + 'px'; el.style.top = xy[1] * k + 'px'; el.style.setProperty('--dx', cabe ? '0%' : '-100%');
    });
    if (q && f) { // pontas vizinhas: a ficha fria desce para não ficar embaixo da quente
      const [a1, a2] = onde.fichas.map(el => el.getBoundingClientRect());
      if (a1.left < a2.right && a2.left < a1.right && a1.top < a2.bottom && a2.top < a1.bottom) onde.fichas[1].style.top = f[1] * k + a1.bottom - a2.top + 6 + 'px';
    }
    // O que não se mexe é desenhado uma vez: a sombra, a espessura da placa, o tampo e as divisas.
    const b = base.getContext('2d'), fundo = 16; // espessura da placa, em unidades do mapa
    b.setTransform(r, 0, 0, r, 0, 0); b.clearRect(0, 0, L, A);
    b.save(); noMapa(b);
    b.save(); b.shadowColor = 'rgba(0,0,0,.6)'; b.shadowBlur = 34 * r; b.shadowOffsetY = (fundo + 22) * k * r; b.fillStyle = '#050a16'; b.fill(terra); b.restore();
    for (let d = fundo; d > 0; d--) { b.save(); b.translate(0, d); b.fillStyle = `rgb(${mistura([34, 52, 96], [7, 12, 28], d / fundo).join(',')})`; b.fill(terra); b.restore(); }
    const tampo = b.createLinearGradient(0, 0, geo.larg, geo.alt); tampo.addColorStop(0, '#2d4479'); tampo.addColorStop(.55, '#1c2c52'); tampo.addColorStop(1, '#14203d');
    b.fillStyle = tampo; b.fill(terra);
    b.save(); b.clip(terra); // a luz de cima pega na borda norte de cada trecho da costa, e a sombra na borda sul
    b.translate(0, 3.5); b.lineWidth = 4; b.strokeStyle = 'rgba(196,220,255,.5)'; b.stroke(terra);
    b.translate(0, -7); b.strokeStyle = 'rgba(3,8,20,.45)'; b.stroke(terra); b.restore();
    b.strokeStyle = 'rgba(214,228,255,.17)'; b.lineWidth = 1 / k; b.lineJoin = 'round'; for (const e of estados) b.stroke(e);
    b.strokeStyle = 'rgba(206,224,255,.5)'; b.lineWidth = 1.2 / k; b.stroke(terra);
    b.restore();
  }

  function fogo(x, y, t) {
    const S = lim(geo.larg * k * .17, 52, 112); // altura da chama
    c.save(); c.globalCompositeOperation = 'lighter';
    c.save(); c.translate(x, y); c.scale(1.6, .7); halo(0, 0, S * .42 + 2 * Math.sin(t * 5), 'rgba(255,128,36,.9)'); c.restore(); // a brasa no chão
    if (chama) {
      const gl = Math.ceil(S * 1.5), ga = Math.ceil(S * 1.9), pe = ga - S * .34, pl = Math.round(gl * r), pa = Math.round(ga * r); // tamanho inteiro: número quebrado refaria a tela a cada quadro
      c.drawImage(chama.desenhar(pl, pa, { t, k: pl / gl, s: S, r: [pl, pa], p: [gl / 2, pe] }), x - gl / 2, y - pe, gl, ga);
    }
    c.fillStyle = '#ffd98a'; // faíscas subindo
    for (let i = 0; i < 10; i++) { const a = (t / (1.2 + acaso(i)) + acaso(i + 9)) % 1; c.globalAlpha = (1 - a) * .9; c.fillRect(x + (acaso(i + 20) - .5) * S * .5 + Math.sin(t * 3 + i) * 9 * a, y - S * .25 - a * S * 1.2, 1.8, 1.8); }
    c.restore();
  }

  function gelo(x, y, t) {
    const R = lim(geo.larg * k * .05, 17, 30), fria = p.fria, molhado = fria.condicao === 'chuva' || fria.condicao === 'tempestade';
    c.save(); c.globalCompositeOperation = 'lighter'; halo(x, y, R * 2.6, 'rgba(150,215,255,.5)'); c.restore();
    c.save(); c.translate(x, y); c.rotate(t * .1);
    for (let i = 0; i < 6; i++) { // o cristal lapidado: seis faces, mais claras do lado de onde vem a luz
      const a = i * Math.PI / 3, luz = .16 + .5 * Math.max(0, Math.cos(a + Math.PI / 6 + t * .1 + 2.2)) + .07 * Math.sin(t * 2 + i * 1.7);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); c.lineTo(Math.cos(a + Math.PI / 3) * R, Math.sin(a + Math.PI / 3) * R); c.closePath();
      c.fillStyle = `rgba(206,236,255,${luz})`; c.fill(); c.strokeStyle = 'rgba(236,248,255,.55)'; c.lineWidth = .8; c.stroke();
    }
    c.strokeStyle = '#f3fbff'; c.lineCap = 'round'; c.shadowColor = 'rgba(140,215,255,.95)'; c.shadowBlur = 9; c.lineWidth = 1.7;
    for (let i = 0; i < 6; i++) { // os seis braços, cada um com dois pares de ramos
      c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -R * .78);
      for (const [d, m] of [[.34, .24], [.56, .16]]) { c.moveTo(0, -R * d); c.lineTo(R * m, -R * (d + m * .9)); c.moveTo(0, -R * d); c.lineTo(-R * m, -R * (d + m * .9)); }
      c.stroke();
    }
    c.restore();
    c.save(); c.strokeStyle = 'rgba(214,240,255,.5)'; c.lineWidth = 1; c.setLineDash([2, 5]); c.lineDashOffset = -t * 6; c.beginPath(); c.arc(x, y, R * 1.45, 0, 7); c.stroke(); c.restore(); // anel de geada
    if (molhado) { // chuva caindo em volta do ponto
      c.save(); c.strokeStyle = 'rgba(200,232,255,.95)'; c.lineWidth = 1.5; c.lineCap = 'round';
      for (let i = 0; i < 22; i++) {
        const a = (t * (1.1 + acaso(i) * .7) + acaso(i + 40)) % 1, px = x + (acaso(i + 60) - .5) * R * 5.2 - a * 10, py = y - R * 2.6 + a * R * 4.6;
        c.globalAlpha = Math.sin(a * Math.PI); c.beginPath(); c.moveTo(px, py); c.lineTo(px - 4, py + 12); c.stroke();
      }
      c.restore();
    }
    if (fria.vento >= VENTO_FORTE) { // riscos de vento atravessando o ponto, mais depressa com vento mais forte
      c.save(); c.strokeStyle = '#eaf6ff'; c.lineWidth = 1.4; c.lineCap = 'round';
      const pressa = .35 + lim((fria.vento - VENTO_FORTE) / 40) * .5;
      for (let i = 0; i < 6; i++) {
        const a = (t * pressa * (.8 + acaso(i + 80) * .5) + acaso(i + 90)) % 1, comp = R * (1.6 + acaso(i + 100)), px = x - R * 4 + a * R * 7, py = y + (acaso(i + 110) - .5) * R * 3.6;
        c.globalAlpha = Math.sin(a * Math.PI) * .7; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + comp * .5, py - 5, px + comp, py + 2); c.stroke();
      }
      c.restore();
    }
  }

  // t em segundos (0 com menos movimento).
  function pintar(t) {
    if (tela.clientWidth !== L || tela.clientHeight !== A) medir();
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, L, A);
    const Q = q && [ox + q[0] * k, oy + q[1] * k], F = f && [ox + f[0] * k, oy + f[1] * k], larg = geo.larg * k;
    // o ar: o calor e o frio clareiam o fundo, e uma luz de cada cor fica atrás do cartão de vidro dela
    if (Q) halo(Q[0], Q[1], larg * .8, 'rgba(255,96,28,.17)');
    if (F) halo(F[0], F[1], larg * .8, 'rgba(80,165,255,.17)');
    cartoes.forEach(([x, y, w, h], i) => halo(x + w * (.62 + .1 * Math.sin(t * .5 + i * 2)), y + h * (.45 + .1 * Math.cos(t * .4 + i)), Math.max(w, h) * .62, i ? 'rgba(60,160,255,.5)' : 'rgba(255,104,28,.52)'));
    c.drawImage(base, 0, 0, L, A);
    c.save(); noMapa(c); c.clip(terra); c.globalCompositeOperation = 'lighter'; // o calor e o frio se espalham pelo tampo, sem vazar para o mar
    if (q) halo(q[0], q[1], 260 + 12 * Math.sin(t * 1.6), 'rgba(255,92,24,.62)');
    if (f) halo(f[0], f[1], 250, 'rgba(110,190,255,.5)');
    c.restore();
    for (const cap of p.todas || []) { // as outras capitais: uma conta de vidro com a cor da máxima do dia
      const xy = geo.capitais[cap.endereco]; if (!xy || cap.endereco === p.quente.endereco || cap.endereco === p.fria.endereco) continue;
      const x = ox + xy[0] * k, y = oy + xy[1] * k, R = Math.max(2.8, larg * .0075), cor = corDe(cap.max).join(',');
      c.fillStyle = 'rgba(2,6,16,.55)'; c.beginPath(); c.ellipse(x, y + R * .9, R * 1.1, R * .6, 0, 0, 7); c.fill();
      halo(x, y, R * 3.2, `rgba(${cor},.35)`);
      c.fillStyle = `rgb(${cor})`; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - R * .3, y - R * .35, R * .32, 0, 7); c.fill();
    }
    if (F) gelo(F[0], F[1], t);
    if (Q) fogo(Q[0], Q[1], t);
  }
  return { pintar };
}
