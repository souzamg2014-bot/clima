// Os botões de vidro e o tempo neles: lente sobre o céu, pingos com chuva, fogo com calor e LED de noite.
// Tudo desenhado em canvas, por cima do céu e por baixo do texto. A intensidade segue uma escala:
//   calor (0 a 1): 31 graus acende a brasa, 35 já tem chama, 40 ou mais é fogo alto com faíscas.
//   água  (0 a 1): garoa põe poucos pingos, 20 mm ou mais cobre o botão e escorre.
//   noite (0 a 1): o LED acende aos poucos conforme escurece.
import { lim, suave, gota, quadro3d } from './ceu.js';

// Safari antes do 16 e Firefox antes do 112 não têm roundRect.
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
  this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};

const acaso = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// A chama: ruído que sobe, mais forte na base e nas laterais do botão, pintado de vermelho a branco conforme a força.
const CHAMA = `
uniform vec2 r; uniform float t, k; uniform vec4 b[8]; uniform float f[8];
float lingua(vec2 px, vec4 q, float f){
  if (f <= 0.) return 0.;
  float alto = 16. + 62. * f, x = (px.x - q.x) / q.z, y = (q.y + 3. - px.y) / alto; // y: 0 no alto do botão, 1 na ponta da chama
  if (x < -.3 || x > 1.3 || y < -.3 || y > 1.7) return 0.;
  float lados = smoothstep(-.08, .2, x) * (1. - smoothstep(.8, 1.08, x));
  float n = fbm(vec2(px.x * .05 + q.x, px.y * .03 + t * 2.4)) * .62 + fbm(vec2(px.x * .12, px.y * .07 + t * 4.1) + 31.) * .38;
  float v = (n * 2. - .42) * lados - y * (1.08 - .22 * f) + (1. - smoothstep(0., .45, y)) * .42 * lados;
  return clamp(v, 0., 1.) * smoothstep(-.07, .02, y); // a chama nasce na borda de cima e não entra no botão
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y) / k;
  float i = 0.;
  for (int n = 0; n < 8; n++) i = max(i, lingua(px, b[n], f[n]));
  vec3 cor = mix(vec3(.8, .1, 0.), vec3(1., .48, .03), smoothstep(.06, .34, i));
  cor = mix(cor, vec3(1., .88, .42), smoothstep(.34, .68, i));
  cor = mix(cor, vec3(1., 1., .9), smoothstep(.72, 1., i));
  float a = smoothstep(.03, .26, i);
  gl_FragColor = vec4(cor * a, a);
}`;

export function criarBotoes(tela, ceu) {
  const c = tela.getContext('2d');
  let L = 0, A = 0;
  let chama = null;
  try { chama = quadro3d(CHAMA); } catch (erro) { console.warn('Sem WebGL: os botões quentes ficam só com a brasa.', erro); }
  function medir() {
    const r = Math.min(window.devicePixelRatio || 1, 2);
    L = tela.clientWidth; A = tela.clientHeight; tela.width = L * r; tela.height = A * r; c.setTransform(r, 0, 0, r, 0, 0);
  }
  const forma = (x, y, w, h, R) => { c.beginPath(); c.roundRect(x, y, w, h, R); };

  function vidro(b, e, topo, esq) {
    const { x, y, w, h, raio: R } = b, k = ceu.width / ceu.clientWidth;
    // sombra do botão no céu, só do lado de fora
    c.save(); c.beginPath(); c.rect(-50, -50, L + 100, A + 100); c.roundRect(x, y, w, h, R); c.clip('evenodd');
    c.shadowColor = 'rgba(4,10,28,.34)'; c.shadowBlur = 18; c.shadowOffsetY = 9; c.fillStyle = '#000'; forma(x, y, w, h, R); c.fill(); c.restore();
    // a lente: o céu aparece maior dentro do botão
    c.save(); forma(x, y, w, h, R); c.clip();
    const z = 1.28, sw = w / z, sh = h / z;
    c.drawImage(ceu, (esq + x + (w - sw) / 2) * k, (topo + y + (h - sh) / 2) * k, sw * k, sh * k, x, y, w, h);
    // a espessura do vidro: na borda, o que está em volta aparece invertido
    c.beginPath(); c.roundRect(x, y, w, h, R); c.roundRect(x + 5, y + 5, w - 10, h - 10, Math.max(R - 5, 1)); c.clip('evenodd');
    c.translate(x + w / 2, y + h / 2); c.scale(-1, -1);
    c.drawImage(ceu, (esq + x - w * .3) * k, (topo + y - h * .3) * k, w * 1.6 * k, h * 1.6 * k, -w / 2, -h / 2, w, h);
    c.restore();
    c.save(); forma(x, y, w, h, R); c.clip();
    // corpo: leve véu claro de dia, escuro de noite; calor tinge de âmbar de baixo para cima
    c.fillStyle = `rgba(${e.noite > .5 ? '6,14,34' : '255,255,255'},${e.noite > .5 ? .38 * e.noite : b.atual ? .2 : .1})`; c.fillRect(x, y, w, h);
    if (b.calor > 0 && e.noite < .6) {
      const g = c.createLinearGradient(0, y, 0, y + h), f = b.calor * (1 - e.noite / .6);
      g.addColorStop(0, `rgba(255,150,40,${.12 + .22 * f})`); g.addColorStop(1, `rgba(238,54,10,${.3 + .5 * f})`);
      c.fillStyle = g; c.fillRect(x, y, w, h);
    }
    // reflexo: uma faixa de luz no alto e a sombra interna embaixo
    let g = c.createLinearGradient(0, y, 0, y + h * .55);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.35, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; forma(x + 3, y + 2.5, w - 6, h * .5, Math.max(R - 3, 1)); c.fill();
    g = c.createLinearGradient(0, y + h * .7, 0, y + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,10,30,.2)');
    c.fillStyle = g; c.fillRect(x, y + h * .7, w, h * .3);
    c.restore();
    // fio de luz na borda: forte em cima à esquerda, fraco embaixo à direita
    g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.4, 'rgba(255,255,255,.2)'); g.addColorStop(.75, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.55)');
    c.strokeStyle = g; c.lineWidth = 1.3; forma(x + .65, y + .65, w - 1.3, h - 1.3, R); c.stroke();
  }

  function agua(b, e, t, semente) {
    const { x, y, w, h } = b, n = 3 + Math.round(11 * b.agua);
    for (let k = 0; k < n; k++) { // pingos parados no vidro, que de vez em quando escorrem
      const s = semente * 31 + k, f = (t / (4 + acaso(s) * 7) + acaso(s + 1)) % 1, desce = f > .7 ? ((f - .7) / .3) ** 2 : 0;
      const R = (1.6 + acaso(s + 2) * (2.2 + 2.6 * b.agua)) * suave(0, .2, f);
      const px = x + (.14 + acaso(s + 3) * .72) * w, py = y + (.12 + acaso(s + 4) * .62) * h + desce * h * .5;
      if (py < y + h - 2) gota(c, px, py, R, 1 + desce * .9, e, 1 - suave(.9, 1, f));
    }
    for (let k = 0, m = 1 + Math.round(2 * b.agua); k < m; k++) { // a gota que cresce na borda de baixo e cai
      const s = semente * 57 + k, f = (t / (2.2 + acaso(s) * 2.6 - b.agua) + acaso(s + 1)) % 1;
      const px = x + (.2 + acaso(s + 2) * .6) * w, cai = f > .6 ? ((f - .6) / .4) ** 2 : 0;
      gota(c, px, y + h + 1 + cai * 46, 2.2 + 1.6 * lim(f / .6), 1.15 + cai * .7, e, 1 - suave(.85, 1, f));
    }
  }

  function brasa(b, e, t, semente) { // a borda em brasa (de vermelho escuro a amarelo) e as faíscas; a chama vem do WebGL
    const f = b.calor * (1 - lim(e.noite / .6)); if (f <= 0) return;
    const { x, y, w, h, raio: R } = b, alto = 16 + 62 * f;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.shadowColor = `rgba(255,${Math.round(70 + 110 * f)},20,.95)`; c.shadowBlur = 8 + 16 * f;
    c.strokeStyle = `rgba(255,${Math.round(110 + 120 * f)},${Math.round(30 + 90 * f)},${.5 + .4 * f})`; c.lineWidth = 1.4 + f;
    c.globalAlpha = .75 + .25 * Math.sin(t * 9 + semente); forma(x, y, w, h, R); c.stroke();
    if (f > .35) {
      c.shadowBlur = 4; c.fillStyle = '#ffd98a';
      for (let k = 0, m = Math.round(9 * (f - .35) / .65) + 1; k < m; k++) {
        const s = semente * 13 + k, a = (t / (.9 + acaso(s)) + acaso(s + 1)) % 1;
        c.globalAlpha = (1 - a) * .9;
        c.fillRect(x + acaso(s + 2) * w + Math.sin(t * 3 + s) * 10 * a, y - a * alto * 1.5, 1.6, 1.6);
      }
    }
    c.restore();
  }

  function led(b, e, t, semente) {
    if (e.noite < .03) return;
    const { x, y, w, h, raio: R } = b, liga = e.noite * (.93 + .07 * Math.sin(t * 2.2 + semente)), o = 2.5;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    forma(x - o, y - o, w + o * 2, h + o * 2, R + o);
    c.shadowColor = 'rgba(60,200,255,1)'; c.shadowBlur = 22; c.strokeStyle = `rgba(70,190,255,${.34 * liga})`; c.lineWidth = 5; c.stroke(); // o clarão em volta
    c.shadowBlur = 7; c.strokeStyle = `rgba(120,225,255,${.5 * liga})`; c.lineWidth = 2.2; c.stroke();                                  // a fita
    c.shadowBlur = 4; c.shadowColor = 'rgba(190,240,255,1)'; c.setLineDash([.1, 7]); c.strokeStyle = `rgba(236,252,255,${liga})`; c.lineWidth = 2.6; c.stroke(); // os diodos, um a um
    c.restore();
    c.save(); forma(x, y, w, h, R); c.clip(); // a luz que entra no vidro pela borda
    const g = c.createRadialGradient(x + w / 2, y + h / 2, Math.min(w, h) * .25, x + w / 2, y + h / 2, Math.max(w, h) * .62);
    g.addColorStop(0, 'rgba(70,200,255,0)'); g.addColorStop(1, `rgba(70,200,255,${.34 * liga})`);
    c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
  }

  // lista: [{ x, y, w, h, raio, calor, agua, atual }], em pixels dentro da tela dos efeitos.
  // topo e esq: onde a tela dos efeitos está em relação ao céu (que fica parado na janela).
  function pintar(lista, e, t, topo, esq) {
    if (tela.clientWidth !== L || tela.clientHeight !== A) medir();
    c.clearRect(0, 0, L, A);
    lista.forEach((b, i) => { vidro(b, e, topo, esq); if (b.agua > 0) agua(b, e, t, i + 1); led(b, e, t, i + 1); });
    const quentes = lista.filter(b => b.calor > 0 && !b.agua), menos = 1 - lim(e.noite / .6);
    if (chama && quentes.length && menos > 0) {
      const k = L > 800 ? .6 : 1, caixas = new Float32Array(32), forcas = new Float32Array(8);
      quentes.slice(0, 8).forEach((b, i) => { caixas.set([b.x, b.y, b.w, b.h], i * 4); forcas[i] = b.calor * menos; });
      c.drawImage(chama.desenhar(Math.ceil(L * k), Math.ceil(A * k), { t, k, r: [Math.ceil(L * k), Math.ceil(A * k)], 'b[0]': [4, caixas], 'f[0]': [1, forcas] }), 0, 0, L, A);
    }
    lista.forEach((b, i) => { if (b.calor > 0 && !b.agua) brasa(b, e, t, i + 1); });
  }
  return { pintar };
}
