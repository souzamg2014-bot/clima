# Spec Delta

## Purpose

Garantir que o site mostre dados do tempo sem que o visitante consulte a fonte: um robô busca, calcula e grava um arquivo pronto por cidade, uma vez por noite.

## ADDED Requirements

### Requirement: Arquivo pronto por cidade
O sistema SHALL gravar, a cada execução do robô, um arquivo de dados por capital com a previsão dos próximos sete dias, os selos de recorde e a data e a hora da atualização.

#### Scenario: Execução normal
- **WHEN** o robô roda e as duas fontes respondem
- **THEN** cada uma das 27 capitais tem um arquivo atualizado, com a data e a hora da atualização

#### Scenario: Uma fonte falha para uma cidade
- **WHEN** a previsão ou o histórico de uma cidade não responde
- **THEN** o arquivo anterior dessa cidade é mantido, as outras cidades são atualizadas e a execução termina avisando qual cidade falhou

### Requirement: O visitante não consulta a fonte
A página MUST ler apenas os arquivos gravados pelo robô. Ela MUST NOT fazer pedido às fontes do tempo a partir do navegador do visitante.

#### Scenario: Visita à página
- **WHEN** alguém abre a página de uma cidade
- **THEN** todos os pedidos de dados vão para o próprio site

### Requirement: Dado velho é avisado
A página SHALL mostrar quando os dados foram atualizados e MUST avisar quando a atualização tem mais de 36 horas.

#### Scenario: Robô parado há dois dias
- **WHEN** o arquivo da cidade tem mais de 36 horas
- **THEN** a página mostra um aviso de que a previsão pode estar desatualizada, com a data da última atualização

### Requirement: Crédito das fontes e aviso de uso
Toda página SHALL mostrar o crédito de cada fonte de dados, com link, e o aviso de que o site não serve para decisão em situação de risco.

#### Scenario: Rodapé da página
- **WHEN** alguém abre qualquer página do site
- **THEN** vê o crédito do Instituto Meteorológico da Noruega, do projeto POWER da NASA e do OpenStreetMap, e o aviso de uso

### Requirement: Identificação nos pedidos
O robô MUST se identificar em cada pedido ao MET Norway, como os termos de uso exigem, e MUST NOT gravar chave ou senha em arquivo do repositório.

#### Scenario: Pedido de previsão
- **WHEN** o robô pede a previsão de uma cidade
- **THEN** o pedido leva o nome do projeto e um contato
