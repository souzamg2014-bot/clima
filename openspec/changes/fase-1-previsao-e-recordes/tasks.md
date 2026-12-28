# Tasks

## 1. Base do projeto

- [x] 1.1 Criar a estrutura `site/`, `robo/`, `dados/` e o arquivo `robo/cidades.json` com as 27 capitais (nome, endereço curto, estado, latitude, longitude e fuso). Verificação: um teste confere que são 27, sem endereço repetido, com coordenadas dentro do Brasil e fuso válido.
- [x] 1.2 Escrever o `README.md` e o `AGENTS.md` do repositório com as regras do projeto (sem "recorde oficial", créditos, nada de chave em arquivo). Verificação: os dois arquivos existem e o `AGENTS.md` lista as cinco regras.

## 2. Previsão (MET Norway)

- [x] 2.1 Função que transforma uma resposta do MET Norway em sete dias (máxima, mínima, chuva e condição em seis grupos), no fuso da cidade. Verificação: teste com uma resposta gravada de Manaus e uma de São Paulo, conferindo a virada do dia nos dois fusos e um dia sem dado.
- [x] 2.2 Buscar a previsão das 27 capitais com identificação no pedido, pausa entre pedidos e falha isolada por cidade. Verificação: execução local grava 27 arquivos; com uma cidade forçada a falhar, as outras 26 são gravadas e a saída nomeia a que falhou.

## 3. Histórico e selos (NASA POWER)

- [x] 3.1 Script de semeadura: baixa a série diária desde 1981 de cada capital e grava o resumo por dia do calendário e os extremos do ano. Verificação: para uma capital, o resumo bate com a série bruta em três dias sorteados e no extremo do ano.
- [x] 3.2 Atualização noturna do resumo com os dias novos, sem baixar a série inteira. Verificação: teste que aplica dois dias novos a um resumo e confere que só os extremos certos mudam.
- [x] 3.3 Cálculo dos selos com margem por cidade e textos de previsão. Verificação: testes para previsão acima da margem, dentro da margem, abaixo do extremo e dia sem dado; nenhum texto contém "recorde oficial".
- [x] 3.4 Guardar a previsão feita para cada dia e medir a diferença quando a NASA publica aquele dia. Verificação: teste com dados fictícios mostra a diferença média calculada por cidade.
- [x] 3.5 Placar do dia entre as capitais, ignorando as que estão sem dado. Verificação: teste com uma capital sem dado confere a contagem e as duas vencedoras.

## 4. Página

- [x] 4.1 Página da cidade: título, sete dias, selos, hora da atualização, aviso de dado velho, créditos e aviso de uso, lendo `dados/<cidade>.json`. Verificação: abrir no navegador três capitais e um endereço inexistente; conferir em 390 px sem rolagem lateral.
- [x] 4.2 Troca de cidade e placar do dia na página. Verificação: clicar na capital mais quente do placar leva à página dela.
- [x] 4.3 Ícones Meteocons da semana, copiando só os usados, com a licença. Verificação: a pasta de ícones tem só os arquivos dos seis grupos e a página não pede ícone a outro site.
- [x] 4.4 Direção visual com a skill frontend-design antes de fechar o CSS, com identidade própria (direção "céu vivo" e esboço A, escolhidos pelo Marcelo em 28/12/2026). Verificação: captura de tela no computador e no celular aprovada por ele.

Feito em 28/12/2026 (4.1 a 4.3): `node testes/pagina.prova.mjs` abre três capitais em três fusos, uma cidade inexistente e o placar, em 390 px, sem erro no console e sem pedido para fora do site. A 4.4 fechou em 28/12/2026: ele viu o vídeo e as capturas da versão 2 e disse "sim, aprovado o visual do clima". Depois disso a revisão de código apontou dez pontos, corrigidos no mesmo dia e provados por `node testes/revisao.prova.mjs`.

## 5. Pôsteres

- [x] 5.1 Gerar o pôster das 27 capitais com o maptoposter. Mudou em 28/12/2026, a pedido do Marcelo: em vez de três temas, um pôster único por capital, com as cores da bandeira do estado nas vias principais e num ponto de referência. Verificação feita: 27 imagens geradas, todas com o crédito do OpenStreetMap visível.
- [x] 5.2 Converter para WebP em tamanho de tela e deixar o arquivo para baixar. Mudou em 28/12/2026: com um pôster só por capital, a troca conforme a condição do dia saiu. Verificação feita: nas 27 capitais a seção mostra o pôster, a legenda das vias e o botão de baixar; o crédito continua inteiro no celular.

## 6. Arte do topo

- [x] 6.1 Cenas de limpo, nublado, chuva, tempestade e neblina, de dia e de noite, em canvas e CSS. Verificação: uma página de teste mostra as dez combinações; o texto do topo passa no contraste em todas.
- [x] 6.2 Parar com a aba oculta e ficar estática com menos movimento. Verificação: com a preferência ligada, a cena não anima e nada some; com a aba oculta, o laço para.

Feito em 28/12/2026 (6.1 e 6.2): são doze cenas, seis condições de dia e de noite, abertas com `?condicao=` e `?hora=`. `node testes/ceu.test.mjs` confere a leitura do texto em todas as horas; a prova da página confere a aba oculta e o "menos movimento".

## 7. Robô noturno

- [x] 7.1 Fluxo do GitHub Actions agendado, que roda a coleta, os testes e grava os arquivos. Verificação: execução manual no GitHub termina verde e cria um commit só com arquivos de `dados/`.
- [x] 7.2 Falha visível: a execução termina em erro quando mais de três capitais falham. Verificação: execução forçada com fonte inválida termina vermelha e o site continua com os arquivos anteriores.

## 8. Prova e acabamento

- [ ] 8.1 Prova com o que sai do normal: cidade sem dado, arquivo velho, condição desconhecida, pôster faltando e endereço errado. Verificação: cada caso tem um teste ou uma captura mostrando a página de pé.
- [ ] 8.2 Conferir desempenho e erros da página com o chrome-devtools-mcp e revisar com as skills web-quality. Verificação: relatório sem erro no console e com as pendências de acessibilidade resolvidas ou anotadas.
- [ ] 8.3 Comparar a previsão de três capitais com um serviço conhecido, no mesmo dia. Verificação: tabela com as diferenças anotada no diário do case.
- [ ] 8.4 Uma pessoa de fora usa a página sem ajuda. Verificação: o que ela não entendeu vira lista de ajustes no diário.

## Workflow follow-up

- Criar o repositório `clima` no GitHub, ligar o Pages e publicar: só com o sim do Marcelo.
- Acrescentar a seção com link no site dele: só com o sim do Marcelo.
- Arquivar esta mudança no OpenSpec depois da publicação.
