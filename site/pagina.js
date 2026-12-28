// Liga os dados da cidade à página. Um HTML só para as 27 capitais: ?cidade=sao-paulo
// Para conferir cenas: ?hora=14 fixa a hora local e ?condicao=chuva troca a condição de todos os dias.
import { criarCeu, estado, corEm, tinta, rgb, lim, suave, CLARA } from './ceu.js';
import { criarBotoes } from './botoes.js';
import { criarBrasil, VENTO_FORTE } from './brasil.js';

const CIDADES = [["aracaju","Aracaju","SE"],["belem","Belém","PA"],["belo-horizonte","Belo Horizonte","MG"],["boa-vista","Boa Vista","RR"],["brasilia","Brasília","DF"],["campo-grande","Campo Grande","MS"],["cuiaba","Cuiabá","MT"],["curitiba","Curitiba","PR"],["florianopolis","Florianópolis","SC"],["fortaleza","Fortaleza","CE"],["goiania","Goiânia","GO"],["joao-pessoa","João Pessoa","PB"],["macapa","Macapá","AP"],["maceio","Maceió","AL"],["manaus","Manaus","AM"],["natal","Natal","RN"],["palmas","Palmas","TO"],["porto-alegre","Porto Alegre","RS"],["porto-velho","Porto Velho","RO"],["recife","Recife","PE"],["rio-branco","Rio Branco","AC"],["rio-de-janeiro","Rio de Janeiro","RJ"],["salvador","Salvador","BA"],["sao-luis","São Luís","MA"],["sao-paulo","São Paulo","SP"],["teresina","Teresina","PI"],["vitoria","Vitória","ES"]];
// Capitais que já têm mapa em mapas/, com a cor de fundo do pôster e a cor da letra.
const MAPAS = { 'sao-paulo': ['#000000', '#fff'], 'rio-de-janeiro': ['#091527', '#fff'], recife: ['#f5ede4', '#1c1410'] };
const ICONE = { limpo: 'clear-day', parcial: 'partly-cloudy-day', nublado: 'overcast', neblina: 'fog', chuva: 'rain', tempestade: 'thunderstorms-rain' };
const FRASE = { limpo: 'Céu limpo', parcial: 'Sol entre nuvens', nublado: 'Céu nublado', neblina: 'Neblina', chuva: 'Dia de chuva', tempestade: 'Dia de tempestade' };
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const $ = id => document.getElementById(id);
const busca = new URLSearchParams(location.search);
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const grau = v => Math.round(v) + '°';
const virgula = v => v.toFixed(1).replace('.', ',') + '°';
const diaMes = iso => `${+iso.slice(8, 10)} de ${MES[+iso.slice(5, 7) - 1]}`;
const curta = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const semana = iso => SEM[new Date(iso + 'T12:00:00Z').getUTCDay()];
const peso = v => Math.round(200 + lim((v - 12) / 26) * 700); // o número engorda com o calor
const ler = url => fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });

const slug = busca.get('cidade') || 'sao-paulo';
for (const ul of document.querySelectorAll('.capitais'))
  ul.innerHTML = CIDADES.map(([e, n, uf]) => `<li><a href="?cidade=${e}"${e === slug ? ' aria-current="page"' : ''}>${n} <small>${uf}</small></a></li>`).join('');

function aviso(titulo, texto) {
  $('aviso-titulo').textContent = titulo; $('aviso-texto').textContent = texto;
  $('aviso').hidden = false; $('pagina').hidden = true;
}

const cidade = CIDADES.find(c => c[0] === slug);
if (!cidade) aviso('Não encontrei essa cidade.', 'Esta página mostra as 27 capitais do Brasil. Escolha uma:');
else ler(`dados/${slug}.json`).then(montar).catch(erro => { console.error(erro); aviso(`A previsão de ${cidade[1]} não carregou.`, 'Tente de novo em alguns minutos ou escolha outra capital:'); });

function montar(dado) {
  const nome = dado.cidade.nome, fuso = dado.cidade.fuso_utc;
  const local = new Date(Date.now() + fuso * 36e5), hoje = local.toISOString().slice(0, 10);
  const amanha = new Date(local.getTime() + 864e5).toISOString().slice(0, 10);
  const horaAgora = busca.has('hora') ? +busca.get('hora') : local.getUTCHours() + local.getUTCMinutes() / 60;
  const dias = dado.dias.filter(d => d.data >= hoje); // dia que já passou não é previsão
  if (busca.has('condicao')) dias.forEach(d => d.condicao = busca.get('condicao'));
  const feito = new Date(Date.parse(dado.atualizado) + fuso * 36e5).toISOString();
  $('atualizado').textContent = `Atualizado em ${curta(feito)} às ${+feito.slice(11, 13)}h${feito.slice(14, 16)}, no horário de ${nome}.`;
  if (!dias.length) return aviso(`A previsão de ${nome} está desatualizada.`, `A última atualização foi em ${curta(feito)}. Escolha outra capital ou volte mais tarde:`);

  document.title = `Clima em ${nome}: os próximos ${dias.length} dias`;
  document.querySelectorAll('.nome').forEach(el => el.textContent = nome);
  $('pagina').hidden = false;
  $('trocar').replaceChildren(`${nome}, ${dado.cidade.estado}`, Object.assign(document.createElement('span'), { className: 'seta' }));
  $('trocar').onclick = () => $('cidades').showModal();
  if (Date.now() - Date.parse(dado.atualizado) > 36 * 36e5) { $('velho').hidden = false; $('velho').textContent = `Dados sem atualizar desde ${curta(feito)}.`; }

  // ---- A semana ----
  const titulo = d => {
    const s = semana(d.data);
    return `${d.data === hoje ? 'Hoje, ' + s : d.data === amanha ? 'Amanhã, ' + s : s[0].toUpperCase() + s.slice(1)}, ${diaMes(d.data)}`;
  };
  const frase = d => {
    if (d.max == null) return 'A previsão deste dia não chegou.';
    const mm = d.chuva || 0, molhado = d.condicao === 'chuva' || d.condicao === 'tempestade';
    const chuva = mm >= 1 ? `, com ${Math.round(mm)} mm ${molhado ? 'previstos' : 'de chuva'}` : mm > 0 ? `, com menos de 1 mm ${molhado ? 'previsto' : 'de chuva'}` : molhado ? '' : ', sem chuva prevista';
    return `${FRASE[d.condicao] || 'Tempo sem descrição'}${chuva}. Mínima de ${grau(d.min)}.` + (d.parcial ? ' Parte do dia já tinha passado quando a previsão foi feita.' : '');
  };
  const icone = d => { const n = ICONE[d.condicao] || 'not-available';
    return `<picture><source media="(prefers-reduced-motion: reduce)" srcset="icones/parado/${n}.svg"><img src="icones/${n}.svg" alt="" width="32" height="32"></picture>`; };
  // A escala dos efeitos. Água: de garoa (poucos pingos) a 20 mm ou mais (botão coberto). Calor: 31 graus acende a brasa, 40 ou mais é fogo alto.
  const efeito = d => {
    const agua = d.max != null && (d.condicao === 'chuva' || d.condicao === 'tempestade') ? Math.max(.12, lim((d.chuva || 0) / 20) ** .6) : 0;
    return { agua, calor: agua || d.max == null ? 0 : lim((Math.round(d.max) - 30) / 10) }; // botão molhado não pega fogo
  };
  const secao = $('semana'), palco = secao.querySelector('.palco'), bloco = palco.querySelector('.dia'), trilho = $('trilho');
  secao.style.setProperty('--dias', dias.length);
  trilho.innerHTML = dias.map((d, i) => `<li><button type="button" data-i="${i}" data-agua="${efeito(d).agua.toFixed(2)}" data-calor="${efeito(d).calor.toFixed(2)}" aria-label="${titulo(d)}: ${d.max == null ? 'sem dado' : `máxima de ${grau(d.max)}, mínima de ${grau(d.min)}, ${(FRASE[d.condicao] || 'tempo sem descrição').toLowerCase()}`}"><span>${d.data === hoje ? 'hoje' : semana(d.data).slice(0, 3)}</span>${icone(d)}<b>${d.max == null ? 's/d' : grau(d.max)}</b></button></li>`).join('');
  trilho.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const r = secao.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (+b.dataset.i + .45) / dias.length, behavior: calmo ? 'auto' : 'smooth' });
  };

  let tintas = [], vidros = [], atual = -1;
  function mostrar(i) {
    const d = dias[atual = i], selo = dado.selos.find(s => s.data === d.data);
    $('quando').textContent = titulo(d);
    $('max').textContent = d.max == null ? 'sem dado' : grau(d.max);
    $('max').classList.toggle('sem', d.max == null);
    if (d.max != null) $('max').style.setProperty('--peso', peso(d.max));
    $('frase').textContent = frase(d);
    $('selo').hidden = !selo; if (selo) $('selo').textContent = selo.titulo;
    trilho.querySelectorAll('button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    const p0 = palco.getBoundingClientRect(); // onde cada texto está, para escolher a tinta pelo céu atrás dele
    tintas = [...palco.querySelectorAll('[data-tinta]')].map(el => { const r = el.getBoundingClientRect(); return [el, (r.top + r.height / 2 - p0.top) / p0.height, tintas.find(x => x[0] === el)?.[2]]; });
    vidros = [$('trocar'), ...trilho.querySelectorAll('button')].map((el, k) => { // onde está cada botão, para desenhar o vidro dele
      const r = el.getBoundingClientRect(), dia = k ? dias[k - 1] : d;
      return { x: r.left - p0.left, y: r.top - p0.top, w: r.width, h: r.height, raio: k ? 14 : r.height / 2, ...efeito(dia), atual: !k || k - 1 === i };
    });
  }

  // ---- O mapa ----
  if (MAPAS[slug]) {
    const m = $('mapa'); m.hidden = false;
    m.style.setProperty('--fundo', MAPAS[slug][0]); m.style.setProperty('--letra', MAPAS[slug][1]);
    $('poster').src = `mapas/${slug}.webp`; $('poster').alt = `Mapa das ruas de ${nome}`;
  }

  // ---- O ano ----
  const a = dado.ano, h = dias[0], mesmoAno = a && +h.data.slice(0, 4) === a.ano; // em janeiro a NASA demora uns dias: a régua ainda é do ano que acabou
  if (a && a.max != null && a.min != null) {
    const pos = v => lim((v - a.min) / (a.max - a.min)) * 100;
    $('ano-n').textContent = a.ano;
    $('ano-max').textContent = virgula(a.max); $('ano-max-dia').textContent = `em ${diaMes(a.max_dia)}, o dia mais quente de ${a.ano}${mesmoAno ? ' até aqui' : ''}`;
    $('ano-min').textContent = virgula(a.min); $('ano-min-dia').textContent = `em ${diaMes(a.min_dia)}, o mais frio`;
    if (h.max != null && mesmoAno) {
      $('faixa').style.cssText = `bottom:${pos(h.min)}%;height:max(${pos(h.max) - pos(h.min)}%,10px)`;
      $('hoje-na-regua').style.bottom = `${(pos(h.min) + pos(h.max)) / 2}%`;
      $('hoje-na-regua').innerHTML = `${h.data === hoje ? 'Hoje' : curta(h.data)}, de ${grau(h.min)} a ${grau(h.max)}<span>na previsão</span>`;
    } else $('faixa').hidden = true;
    $('ano-nota').textContent = `Extremos de ${a.ano} até ${curta(dado.historico_ate)}, nos dados da NASA POWER, que começam em ${dado.desde}. A previsão vem de outra fonte, o MET Norway, e as duas podem diferir em alguns graus.`;
    for (const s of dado.selos) if (s.data >= hoje) {
      const p = document.createElement('p'), b = document.createElement('b');
      b.textContent = s.titulo; p.append(b, s.detalhe); $('selos').append(p);
    }
  } else $('ano').hidden = true;

  // ---- O Brasil hoje ----
  let brasil = null, dueloNaTela = false;
  Promise.all([ler('dados/placar.json'), ler('brasil.json').catch(() => null)]).then(([placar, geo]) => { // sem o mapa, os cartões continuam
    if (!placar.quente || !placar.fria) return;
    $('duelo').hidden = false;
    const brasilia = ms => new Date(ms - 3 * 36e5).toISOString().slice(0, 10), diaPlacar = brasilia(Date.parse(placar.atualizado)); // o robô roda de madrugada: é o mesmo dia nos quatro fusos
    if (diaPlacar !== brasilia(Date.now())) $('brasil-titulo').textContent = `O Brasil em ${curta(diaPlacar)}`;
    $('duelo-nota').textContent = `Entre as ${placar.capitais} capitais com o dia inteiro na previsão.`;
    const f = placar.fria; // para conferir os efeitos: ?condicao=chuva e ?vento=35 valem para a ponta fria
    if (busca.has('condicao')) f.condicao = busca.get('condicao');
    if (busca.has('vento')) f.vento = +busca.get('vento');
    for (const [id, ponta] of [['quente', placar.quente], ['fria', placar.fria]]) {
      const el = $(id);
      el.href = `?cidade=${ponta.endereco}`;
      el.querySelector('b').textContent = grau(ponta.valor); el.querySelector('b').style.setProperty('--peso', peso(ponta.valor));
      el.querySelector('.cidade').textContent = `${ponta.nome}, ${ponta.estado}`;
      el.querySelector('.porque').textContent = (FRASE[ponta.condicao] || 'Tempo sem descrição') + (id === 'fria' && ponta.vento >= VENTO_FORTE ? `, com vento de ${ponta.vento} km/h.` : '.');
      el.insertAdjacentHTML('afterbegin', icone(ponta));
      const numero = document.createElement('b'); numero.textContent = grau(ponta.valor); const nome = document.createElement('span'); nome.className = 'nome'; nome.textContent = ponta.nome;
      $('ficha-' + id).replaceChildren(nome, numero);
    }
    if (!geo) { $('brasil-area').hidden = $('brasil-mapa').hidden = true; return; }
    brasil = criarBrasil($('brasil-mapa'), geo, placar, { area: $('brasil-area'), fichas: [$('ficha-quente'), $('ficha-fria')], cartoes: [$('quente'), $('fria')] });
    new IntersectionObserver(v => { dueloNaTela = v[0].isIntersecting; ligar(); }).observe($('duelo'));
  }, () => {});

  // ---- Rolagem e desenho ----
  const ceu = criarCeu($('ceu')), botoes = criarBotoes($('efeitos'), $('ceu')), mapa = $('mapa'), ano = $('ano');
  let alvo = 0, p = 0, naTela = true, rodando = false;
  function rolou() {
    const r = secao.getBoundingClientRect();
    alvo = lim(-r.top / (r.height - innerHeight)) * dias.length; naTela = r.bottom > 0;
    if (!calmo) { // com menos movimento, mapa e régua ficam abertos (o CSS já parte de 1)
      if (!mapa.hidden) { const m = mapa.getBoundingClientRect(); mapa.style.setProperty('--p', suave(0, 1, -m.top / ((m.height - innerHeight) * .7)).toFixed(3)); }
      if (!ano.hidden) ano.style.setProperty('--p', suave(0, 1, (innerHeight * .8 - ano.getBoundingClientRect().top) / (innerHeight * .9)).toFixed(3));
    }
    ligar();
  }
  function quadro(ms) {
    rodando = false;
    const t = calmo ? 0 : ms / 1000;
    p = calmo || Math.abs(alvo - p) < .0005 ? alvo : p + (alvo - p) * .14;
    if (naTela) {
      const n = dias.length, i = Math.min(Math.floor(p), n - 1), u = lim(p - i);
      const hora = i === 0 ? horaAgora + ((horaAgora < 19 ? 19 : 24) - horaAgora) * u : 5 + 14 * u; // rolar é o dia passando
      const e = estado(dias[i], dias[i + 1], u, hora);
      ceu.pintar(e, t);
      if (i !== atual) mostrar(i);
      bloco.style.opacity = calmo ? 1 : Math.min(i === 0 ? 1 : suave(0, .1, u), i === n - 1 ? 1 : suave(1, .88, u)); // o texto some na virada da noite
      if (!calmo) bloco.style.transform = `translateY(${((.5 - u) * 3).toFixed(2)}vh)`;
      trilho.style.setProperty('--p', (p / n).toFixed(4));
      $('dica').style.opacity = lim(1 - p * 3);
      palco.classList.toggle('noite', e.noite > .5); // de noite os botões acendem
      const onde = palco.getBoundingClientRect(); botoes.pintar(vidros, e, t, onde.top, onde.left);
      for (const x of tintas) {
        const cor = tinta(corEm(e, x[1])), s = rgb(cor);
        if (s !== x[2]) { x[2] = s; x[0].style.color = s; if (x[0] === trilho) trilho.classList.toggle('clara', cor === CLARA); }
      }
    }
    if (dueloNaTela && brasil) brasil.pintar(t);
    if (!calmo && !document.hidden && (naTela || dueloNaTela)) ligar(); // para com a aba oculta e fora da tela
  }
  function ligar() { if (!rodando) { rodando = true; requestAnimationFrame(quadro); } }
  addEventListener('scroll', rolou, { passive: true });
  const medirDeNovo = () => { atual = -1; rolou(); };
  addEventListener('resize', medirDeNovo);
  document.fonts.ready.then(medirDeNovo); // a fonte chega depois e muda o tamanho dos botões
  document.addEventListener('visibilitychange', ligar);
  rolou();
}
