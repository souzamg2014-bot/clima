# Proposal

## Why

A previsão do tempo fala da cidade inteira, e quem mora nela quer saber como está no bairro agora. A fase 1 põe no ar a parte que não depende de ninguém de fora: a semana, os recordes, a arte do tempo e o pôster de cada capital. Ela também é o case que a mentoria usa para mostrar o Método MG do pedido ao site funcionando.

## What Changes

- Uma página por capital (27), com endereço próprio, que abre sem cadastro e funciona no celular.
- Topo com arte animada do tempo de agora naquela cidade.
- Previsão de sete dias para a frente, com máxima, mínima, chuva e um ícone animado por dia.
- Selos de recorde, que só aparecem quando são verdade: o dia mais quente ou mais frio do ano na cidade, e o dia do calendário mais quente ou mais frio desde 1981.
- Placar do dia: entre as 27 capitais, a mais quente e a mais fria.
- Pôster do mapa da cidade, com o crédito do OpenStreetMap.
- Um robô que roda toda noite, busca os dados, faz as contas e grava um arquivo pronto por cidade. O visitante nunca chama a fonte do tempo.
- Uma seção no site do Marcelo que leva para o site do clima.

Fora desta mudança: relatos por bairro, só com texto (fase 2). Foto nos relatos saiu do projeto em 27/12/2026.

## Capabilities

### New Capabilities

- `coleta-de-dados`: o robô noturno que busca previsão e histórico, calcula e grava o arquivo de cada cidade, com crédito de cada fonte.
- `previsao-semanal`: a página da cidade e os sete dias para a frente.
- `recordes-e-placar`: os selos de recorde da cidade e o placar entre as capitais.
- `arte-do-tempo`: a cena animada do topo, uma por condição do tempo.
- `poster-da-cidade`: o pôster do mapa de cada capital e o crédito obrigatório.

### Modified Capabilities

Nenhuma. O projeto começa aqui.

## Impact

- Repositório novo `clima`, com GitHub Pages e um robô agendado no GitHub Actions. Criar o repositório e publicar pedem o sim do Marcelo.
- Fontes externas: MET Norway (previsão) e NASA POWER (histórico desde 1981). Sem chave. O MET Norway exige que cada pedido diga quem está consultando.
- Ferramentas de apoio, fora do site: maptoposter (pôsteres), Meteocons (ícones), OpenSpec (esta especificação).
- O site do Marcelo (`site-curso`) ganha uma seção com link.
