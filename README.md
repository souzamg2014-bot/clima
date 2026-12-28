# Clima do Brasil

Site para acompanhar o clima das 27 capitais: a previsão de sete dias, o dia mais quente e o mais frio do ano em cada cidade e o placar do dia entre as capitais. É um case de planejamento: pesquisa, especificação e ferramentas escolhidas antes do código.

**Situação em 28/12/2026:** em construção, só neste computador. O projeto não é ligado a nenhum site e nada foi publicado.

## Pastas

```
robo/         busca os dados e calcula (Python, sem biblioteca de fora)
dados/        o que o robô guarda para si: o resumo do histórico de cada capital
site/         a página (HTML, CSS e JavaScript puros). Os dados que ela lê ficam em site/dados/
ferramentas/  geradores e apoio, fora do site
openspec/     a especificação de cada fase
```

## Comandos

```
python -X utf8 -m unittest discover -s robo -p "test_*.py"    roda os testes
python -X utf8 robo/historico.py semear                       histórico desde 1981 (uma vez)
python -X utf8 robo/historico.py atualizar                    só os últimos dias (toda noite)
```

## Fontes

- Previsão: MET Norway (Instituto Meteorológico da Noruega).
- Histórico: projeto POWER da NASA, diário desde 1981, com cerca de 3 dias de atraso.
- Mapas dos pôsteres: © OpenStreetMap contributors.
