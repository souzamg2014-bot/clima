# Spec Delta

## Purpose

Dizer quando um dia é fora do comum, na cidade e entre as capitais, sem afirmar mais do que os dados permitem.

## ADDED Requirements

### Requirement: Selo do dia mais quente ou mais frio do ano
A página SHALL mostrar um selo quando a previsão de hoje, ou de um dos próximos dias, passa a maior máxima ou a menor mínima já registrada naquele ano na cidade.

#### Scenario: Previsão acima da maior máxima do ano
- **WHEN** a máxima prevista para quarta passa a maior máxima do ano, por mais do que a margem da cidade
- **THEN** a página mostra o selo "Quarta pode bater a máxima do ano"

#### Scenario: Nada fora do comum
- **WHEN** nenhum dia da semana passa os extremos do ano
- **THEN** nenhum selo de ano aparece

### Requirement: Selo do dia do calendário
A página SHALL mostrar um selo quando a previsão de hoje passa a maior máxima ou a menor mínima daquele dia do calendário desde 1981.

#### Scenario: O dia 27 de dezembro mais quente
- **WHEN** a máxima prevista para hoje passa a de todos os dias 27 de dezembro desde 1981, por mais do que a margem da cidade
- **THEN** a página mostra o selo com o dia e o ano de início dos dados

### Requirement: Palavras do selo
Todo selo MUST falar em previsão ("pode ser", "deve bater") e MUST dizer a origem do histórico como "desde 1981 nos dados da NASA POWER". O site MUST NOT usar a expressão "recorde oficial".

#### Scenario: Texto de qualquer selo
- **WHEN** um selo aparece
- **THEN** o texto traz a origem dos dados e não contém "recorde oficial"

### Requirement: Margem entre as duas fontes
O selo MUST aparecer só quando a previsão passa o valor histórico por mais do que a margem definida para a cidade, porque previsão e histórico vêm de fontes e grades diferentes.

#### Scenario: Diferença dentro da margem
- **WHEN** a previsão passa o extremo por menos do que a margem
- **THEN** o selo não aparece

### Requirement: Placar do dia
O site SHALL mostrar, entre as 27 capitais, a de maior máxima e a de menor mínima previstas para hoje.

#### Scenario: Placar normal
- **WHEN** todas as capitais têm previsão para hoje
- **THEN** o placar mostra a mais quente e a mais fria, com a temperatura e o link para a página de cada uma

#### Scenario: Capital sem dado
- **WHEN** uma capital está sem previsão para hoje
- **THEN** ela fica fora do placar e o placar diz quantas capitais entraram na conta
