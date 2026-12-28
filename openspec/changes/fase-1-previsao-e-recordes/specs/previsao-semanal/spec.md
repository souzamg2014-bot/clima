# Spec Delta

## Purpose

Mostrar, em uma página por capital, o tempo dos próximos sete dias de um jeito que se entende em poucos segundos no celular.

## ADDED Requirements

### Requirement: Uma página por capital
O sistema SHALL ter uma página para cada uma das 27 capitais, com endereço próprio, e uma forma de trocar de cidade.

#### Scenario: Endereço direto
- **WHEN** alguém abre o endereço de uma capital
- **THEN** vê a página dessa cidade, com o nome dela no título

#### Scenario: Endereço de cidade que não existe
- **WHEN** alguém abre um endereço de cidade fora da lista
- **THEN** vê a lista das capitais para escolher

### Requirement: Sete dias para a frente
A página SHALL mostrar os próximos sete dias, a partir de hoje, cada um com dia da semana, máxima, mínima, chuva prevista e um ícone da condição do tempo.

#### Scenario: Página com dados completos
- **WHEN** o arquivo da cidade tem os sete dias
- **THEN** a página mostra sete dias em ordem, o primeiro marcado como hoje

#### Scenario: Dia sem dado
- **WHEN** falta a previsão de um dos dias
- **THEN** esse dia aparece como "sem dado", sem número inventado

### Requirement: O dia segue o horário da cidade
A máxima e a mínima de cada dia MUST ser calculadas no fuso horário da própria cidade.

#### Scenario: Capital em outro fuso
- **WHEN** a cidade é Manaus ou Rio Branco
- **THEN** o dia começa e termina à meia-noite do horário local dela, e não do horário de Brasília

### Requirement: Uso no celular e sem animação
A página SHALL funcionar em tela de 390 pixels de largura sem rolagem lateral, e MUST mostrar todas as informações mesmo quando o aparelho pede menos movimento.

#### Scenario: Preferência por menos movimento
- **WHEN** o aparelho está configurado para reduzir movimento
- **THEN** os ícones e a arte ficam parados e nenhuma informação some
