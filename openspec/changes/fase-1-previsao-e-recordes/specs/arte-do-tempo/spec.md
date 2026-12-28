# Spec Delta

## Purpose

Fazer o topo da página mostrar o tempo de agora em movimento, para a pessoa entender a condição antes de ler qualquer número.

## ADDED Requirements

### Requirement: Uma cena por condição
O topo da página SHALL mostrar uma cena animada que corresponde à condição prevista para a hora atual na cidade: céu limpo, nublado, chuva, tempestade ou neblina, de dia ou de noite.

#### Scenario: Chuva à tarde
- **WHEN** a previsão para a hora atual é de chuva
- **THEN** o topo mostra a cena de chuva

#### Scenario: Condição desconhecida
- **WHEN** a condição do arquivo não está na lista
- **THEN** o topo mostra a cena de nublado, sem erro na página

### Requirement: Texto sempre legível
O nome da cidade e a temperatura MUST continuar legíveis sobre qualquer cena.

#### Scenario: Cena clara de dia
- **WHEN** a cena é a de céu limpo de dia
- **THEN** o texto do topo tem contraste suficiente para ser lido

### Requirement: Leve e parável
A cena MUST parar quando a aba não está visível e MUST ficar estática quando o aparelho pede menos movimento.

#### Scenario: Aba em segundo plano
- **WHEN** a pessoa troca de aba
- **THEN** a animação para de consumir processamento
