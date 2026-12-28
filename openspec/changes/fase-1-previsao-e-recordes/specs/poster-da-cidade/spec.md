# Spec Delta

## Purpose

Dar a cada capital um pôster do próprio mapa, como peça visual da página e como imagem para o conteúdo das redes.

## ADDED Requirements

### Requirement: Um pôster por capital
Cada página de cidade SHALL mostrar o pôster do mapa daquela capital, gerado com antecedência e guardado como imagem.

#### Scenario: Página com pôster
- **WHEN** alguém abre a página de uma capital
- **THEN** vê o pôster dela, que carrega sem travar o resto da página

#### Scenario: Pôster ainda não gerado
- **WHEN** a capital ainda não tem pôster
- **THEN** a página funciona normalmente sem essa seção

### Requirement: Crédito do OpenStreetMap
O crédito "© OpenStreetMap contributors" MUST aparecer inteiro em todo pôster, e o rodapé do site MUST levar o mesmo crédito com link para openstreetmap.org/copyright.

#### Scenario: Pôster recortado para outra proporção
- **WHEN** o pôster é mostrado em tamanho ou proporção diferente do original
- **THEN** o crédito continua visível e inteiro

### Requirement: Cor que acompanha o tempo
O pôster SHALL aparecer em uma variação de cor que acompanha a condição do tempo de hoje na cidade.

#### Scenario: Dia de chuva
- **WHEN** a condição de hoje é chuva
- **THEN** a página mostra a variação fria do pôster
