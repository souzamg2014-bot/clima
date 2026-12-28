# Clima do Brasil: regras do projeto

Leia antes de mexer. Responda em português do Brasil. A especificação da fase em andamento está em `openspec/changes/`.

## As cinco regras

1. Nunca escrever "recorde oficial". O texto é "desde 1981 nos dados da NASA POWER", e todo selo fala em previsão ("pode ser", "deve bater").
2. Toda página mostra o crédito de cada fonte (MET Norway, NASA POWER e OpenStreetMap) e avisa que o site não serve para decisão em situação de risco.
3. O crédito do OpenStreetMap nunca é cortado do pôster.
4. Chave e senha não entram em arquivo, repositório nem conversa.
5. Nada vai ao ar sem o sim do Marcelo: nem publicação da página, nem link em outro site. O repositório é público desde 28/12/2026, por decisão dele.

## Como o projeto funciona

- A página só lê arquivos gravados pelo robô. O navegador do visitante nunca consulta as fontes.
- `dados/` é do robô e não é publicado. O que a página lê fica em `site/dados/`.
- Uma cidade que falha não derruba as outras: o arquivo anterior dela continua valendo.
- Todo pedido ao MET Norway leva o nome do projeto e um contato, como os termos de uso exigem. O contato fica fora do repositório: no arquivo `robo/contato.txt`, que o git ignora, ou na variável `CLIMA_CONTATO`.
- Ao rodar o OpenSpec, mantenha `OPENSPEC_TELEMETRY=0`.
- Relato da comunidade (fase 2) é só texto: o site não recebe foto.
