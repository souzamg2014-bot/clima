// Rode: node testes/ceu.test.mjs
// O texto precisa ser lido em cima de qualquer céu: seis condições, as 24 horas, do alto ao pé da tela.
import assert from 'node:assert/strict';
import { CENAS, estado, corEm, tinta, contraste } from '../site/ceu.js';

let pior = 99, onde = '';
const condicoes = [...Object.keys(CENAS), null, 'granizo']; // sem dado e condição desconhecida caem em nublado
for (const condicao of condicoes)
  for (const seguinte of condicoes)
    for (let hora = 0; hora <= 24; hora += .25)
      for (const u of [0, .5, .9, 1])
        for (const max of [8, 25, 41]) {
          const e = estado({ condicao, max }, { condicao: seguinte, max }, u, hora);
          for (let y = 0; y <= 1; y += .1) {
            const fundo = corEm(e, y), c = contraste(tinta(fundo), fundo);
            if (c < pior) { pior = c; onde = `${condicao} para ${seguinte}, ${hora}h, u=${u}, max=${max}, y=${y.toFixed(1)}`; }
          }
        }
assert.ok(pior >= 4.5, `contraste ${pior.toFixed(2)} em ${onde}`);

const desconhecida = estado({ condicao: 'granizo', max: 20 }, null, .5, 12), nublado = estado({ condicao: 'nublado', max: 20 }, null, .5, 12);
assert.deepEqual(desconhecida, nublado, 'condição desconhecida vira nublado');
assert.ok(estado({ condicao: 'limpo', max: 30 }, null, .5, 12).noite < .01, 'meio-dia é dia');
assert.ok(estado({ condicao: 'limpo', max: 30 }, null, .5, 23).noite > .99, '23h é noite');
assert.ok(estado({ condicao: 'limpo', max: 30 }, { condicao: 'chuva', max: 20 }, 1, 19).chuva > .69, 'no fim do dia o céu já é o do dia seguinte');
console.log(`O céu passou. Pior contraste do texto: ${pior.toFixed(2)} (${onde}).`);
