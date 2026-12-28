# Design

## Context

Projeto novo, sem código. O site é estático (HTML, CSS e JavaScript puros, sem etapa de montagem), como o site do Marcelo, e fica no GitHub Pages. Motivo e escopo: ver proposal.md. A pesquisa que embasa as escolhas está na pasta `case-clima` do projeto da marca pessoal.

Restrições que moldam o desenho:

- A API grátis do Open-Meteo é só para uso não comercial, e este site é vitrine de uma mentoria paga. Por isso a previsão vem do MET Norway e o histórico da NASA POWER.
- O MET Norway não tem histórico e a NASA POWER não tem previsão. Os selos comparam uma fonte com a outra.
- A NASA POWER chega com cerca de 3 dias de atraso.
- O Marcelo não programa: o projeto precisa rodar sozinho e avisar quando parar.

## Goals / Non-Goals

**Goals:**

- A página abre rápido e não depende de serviço de fora na hora da visita.
- O robô pode falhar numa noite sem derrubar o site.
- Nenhum selo de recorde aparece por diferença entre as fontes.

**Non-Goals:**

- Previsão por bairro, radar, alerta ou qualquer uso para decisão em situação de risco.
- Banco de dados, cadastro e comentários (fases 2 e 3).
- Mapa de vento e cenas em 3D.

## Decisions

**1. Arquivo pronto por cidade, gravado no próprio repositório.** O robô (GitHub Actions, agendado para a madrugada no horário de Brasília) grava `dados/<cidade>.json` e `dados/placar.json` e faz o commit. A alternativa era o navegador chamar as fontes: mais simples de escrever, mas gasta o limite das fontes a cada visita e torna a conta do recorde impossível na hora.

**2. O histórico vira um resumo, e não a série inteira.** Na primeira execução, um script busca a série diária de 1981 até hoje de cada capital na NASA POWER e grava só o resumo: para cada dia do calendário, a maior máxima e a menor mínima com o ano; e, do ano corrente, a maior máxima e a menor mínima até agora. Toda noite o robô busca os últimos dias e atualiza o resumo. A alternativa era guardar a série completa: são perto de 16 mil dias por cidade, sem uso na página.

**3. Selos com margem por cidade.** Previsão (MET Norway) e histórico (NASA POWER) usam modelos e grades diferentes, então a mesma tarde pode ter valores diferentes nas duas. Um selo só aparece quando a previsão passa o extremo histórico por mais do que a margem da cidade. A margem começa em 2 °C para todas, valor de partida a validar. O robô guarda a previsão que fez para cada dia e, quando a NASA publica aquele dia, mede a diferença. Com 30 dias medidos, a margem da cidade passa a ser calculada dessa diferença. A alternativa era comparar direto: geraria selo falso nas cidades em que as fontes discordam.

**4. Um só HTML para as 27 cidades.** A página lê a cidade do endereço (`?cidade=sao-paulo`) e carrega o arquivo dela. A alternativa era gerar 27 arquivos HTML: exigiria etapa de montagem. O que se perde é o título pronto para compartilhar por cidade, que fica como melhoria.

**5. Dia no fuso da cidade.** O MET Norway responde em UTC, hora a hora. O robô agrupa as horas pelo fuso de cada capital (o Brasil tem quatro) antes de tirar máxima, mínima e chuva do dia.

**6. Condição do tempo em seis grupos.** O MET Norway tem dezenas de códigos de símbolo. O robô reduz a seis: limpo, parcial (sol entre nuvens), nublado, neblina, chuva e tempestade. Dia ou noite é decidido na página, pela hora local. A cena do topo e a cor do pôster usam esse grupo. Os ícones da semana usam o Meteocons, copiando para o site só os arquivos usados.

**7. Cenas em canvas e CSS, sem biblioteca.** Uma função por condição, desenhando partículas simples. Para com a aba oculta e fica estática com "menos movimento". A alternativa era tsParticles (42 KB): desnecessária para seis cenas.

**8. Três variações de pôster por cidade.** O maptoposter gera cada pôster uma vez, na máquina do Marcelo, em três temas: quente (dia limpo), neutro (nublado) e frio (chuva). São 81 imagens, convertidas para WebP em tamanho de tela. Um pôster de teste de São Paulo levou 37 segundos. O original em alta resolução fica fora do repositório. Gerar a cada visita ou a cada noite não faz sentido: o mapa não muda.

**9. Ferramentas de apoio ficam em `ferramentas/`, fora do site.** O Pages publica só a pasta `site/`. Assim o robô e os geradores não vão ao ar. Por isso o que a página lê fica em `site/dados/`; a pasta `dados/` da raiz guarda só o que é do robô, como o resumo do histórico.

**10. A página conta a semana na rolagem (28/12/2026).** O Marcelo pediu um site modelo, animado e com movimento na rolagem, e escolheu a direção "céu vivo" e o esboço A. A semana é uma tela presa: rolar faz o dia passar, o sol cruza o céu, anoitece e o dia seguinte começa. O céu é um conjunto de números (nuvem, chuva, raio, neblina, sol, noite) que muda aos poucos de um dia para o outro, por isso não há corte entre as cenas. Depois vêm o mapa, o ano e o Brasil. Continua valendo a decisão 7: canvas e CSS, sem biblioteca. O GSAP foi avaliado e fica de fora enquanto a rolagem couber em poucas linhas. A cor do texto é escolhida pelo céu que está atrás dele, e um teste percorre as seis condições e as 24 horas para garantir a leitura.

**11. O tempo aparece nos botões (28/12/2026, pedido do Marcelo).** Os botões são de vidro: deixam o céu passar. Com chuva ou tempestade ficam molhados e pingam, e a tela ganha pingos que escorrem. Com máxima acima de 30 °C ficam em brasa. De noite acendem com luz de LED. Com "menos movimento" ligado no aparelho, tudo isso fica parado e nenhuma informação some. Ele achou a primeira versão, em CSS, pouco realista, e pediu uma escala. Ficou assim: a chuva usa os milímetros previstos (garoa até 20 mm ou mais, quando os pingos e as gotas na tela chegam ao máximo); o calor vai de 28 °C (um foguinho; era 31 °C até ele pedir, no mesmo dia, "coloca um foguinho a partir de 28 graus então e vai intensificando ele") a 40 °C ou mais (chama alta com faíscas), e botão molhado não queima; o LED acende conforme a noite avança. Os botões são desenhados em canvas sobre o céu (lente que amplia o céu de trás, borda espelhada e reflexo), e as nuvens e a chama são dois programas de WebGL escritos à mão (ruído em camadas), ainda sem biblioteca. Sem WebGL, a página mostra o degradê do céu e a brasa, sem nuvens nem chama.

**12. A página tem identidade própria.** Desde 27/12/2026 o projeto não é ligado a lugar nenhum: as cores saem do céu de cada dia, e não da marca do Marcelo.

## Risks / Trade-offs

- [As duas fontes discordam e um selo aparece sem motivo] → margem por cidade, medida com dados reais (decisão 3), e palavras de previsão no selo.
- [O MET Norway bloqueia pedidos sem identificação ou em excesso] → identificação em todo pedido, 27 pedidos por noite com pausa entre eles e uso do cabeçalho de validade da resposta.
- [O robô para e ninguém percebe] → a página avisa dado com mais de 36 horas; o GitHub envia e-mail quando a execução falha.
- [O agendamento do GitHub atrasa ou pula uma noite] → o arquivo anterior continua valendo e a página mostra a hora da atualização.
- [O ponto da grade não representa a cidade, por exemplo em capital no litoral ou em serra] → o texto diz a origem dos dados; a etapa Prova compara três capitais com a previsão de um serviço conhecido.
- [A NASA corrige um dia depois de ele já ter virado extremo no resumo] → a atualização noturna volta 10 dias, e a semeadura completa é refeita uma vez por mês (cerca de 1 minuto).
- [O maptoposter está sem atualização desde março de 2026] → versão copiada para o projeto, com dependências fixadas; os pôsteres são gerados uma vez.
- [Os termos do GitHub Pages não permitem tocar negócio online] → o site é demonstração, sem venda nem cadastro.

## Open Questions

- Qual contato vai na identificação dos pedidos ao MET Norway. Precisa estar definido antes da tarefa 2.2 e não muda nada do resto.
- Nome dos três temas de pôster. Fica para a tarefa 5.1, olhando os pôsteres lado a lado.
