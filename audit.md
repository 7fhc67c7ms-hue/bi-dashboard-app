# Auditoria inicial — BI Dashboard

## Estado observado

O projeto está em React 19, Tailwind 4, Express/tRPC, Drizzle/MySQL e autenticação Manus. O frontend já contém cards, tabela, rankings, gráficos, seletor de meses e upload; o componente de sidebar existente ainda é um template genérico e não está integrado no dashboard principal.

## Problemas críticos encontrados

| Área | Observação | Impacto |
|---|---|---|
| Banco de dados | O log de runtime mostra `production.getAnalytics` a falhar com erro 500 ao consultar `production_data` filtrando por mês. | O dashboard fica em carregamento infinito ou sem dados. |
| API | Existe upload, leitura e eliminação, mas não há criação manual nem atualização. A eliminação não restringe pelo `userId`. | Operação incompleta e risco de acesso cruzado entre utilizadores. |
| Upload | O contrato tRPC recebe `Buffer` diretamente, enquanto o browser envia `Uint8Array` com cast. | Fluxo frágil em produção; deve ser usado um payload serializável/base64 ou endpoint de multipart compatível. |
| Importação | O ano é inferido do ano atual e o ficheiro não fica associado aos registros. | Auditoria histórica e correção de anos ficam comprometidas. |
| Deduplicação | Cada processamento insere linhas sem idempotência por ficheiro/romaneio. | Reimportações podem duplicar produção. |
| Frontend | O dashboard atual não usa a `DashboardLayout`, não oferece CRUD de linhas, histórico de uploads ou filtros dimensionais. | UX abaixo de uma ferramenta BI operacional. |
| Visual | Falta uma linguagem visual consistente com navegação, tipografia e estados de erro bem definidos. | Aparência de protótipo e menor clareza operacional. |
| Testes | Os testes atuais cobrem principalmente funções puras; não cobrem filtros de integração, segurança, CRUD, contrato de importação nem layouts alternativos de PDF. | Regressões críticas podem passar despercebidas. |

## Direção de implementação

A evolução será feita em duas frentes. A primeira é transformar a ingestão num fluxo idempotente, auditável e editável, preservando a origem e permitindo correções manuais. A segunda é transformar o dashboard num cockpit operacional, com sidebar persistente, filtros dimensionais, métricas avançadas, insights acionáveis e exportação.

A análise de mercado será apresentada separando dados observados, inferências e hipóteses. Quando não existir uma estatística pública confiável específica para fotoporcelana, isso será declarado em vez de preencher a lacuna com estimativas não verificáveis.

## Verificação desta etapa

- Repositório selecionado: `7fhc67c7ms-hue/bi-dashboard-app`, atualizado em 22/10/2026, mais recente entre os repositórios GitHub acessíveis.
- Baseline após instalação limpa das dependências: typecheck aprovado, build aprovado e 52 testes aprovados.
- Implementado: cálculo reutilizável de saldo por tipo de placa e bloqueio de novos movimentos que deixariam o saldo negativo.
- Implementado: exclusão transacional da importação e de suas linhas, mantendo o filtro por `userId` em ambas as operações.
- Implementado: cadastros mestres de produtos, clientes, fornecedores e equipamentos, com persistência e isolamento por utilizador.
- Implementado: pedidos de compra, inspeções de qualidade, ordens de manutenção, contas a pagar/receber e pedidos de venda.
- Implementado: fichas técnicas com componentes, ordens de produção e lançamentos de custos industriais.
- Implementado: navegação no dashboard e formulários funcionais conectados às rotas tRPC para os módulos acima.
- Implementado: recebimento de compras com entrada de estoque, criação idempotente de conta a pagar e atualização para parcial/recebido.
- Implementado: conclusão de ordem de produção usando a ficha técnica, perda prevista, consumo de componentes, entrada do acabado e auditoria.
- Implementado: eventos de auditoria para recebimentos e conclusões de ordens, consultáveis no dashboard.
- Implementado: transições de status protegidas e auditadas para compras, qualidade, manutenção, financeiro, vendas e produção.
- Implementado: consulta e cartões de visão gerencial com pendências de compras, produção, qualidade, manutenção e financeiro derivados dos dados reais.
- Implementado: chave única de operação em movimentos de estoque e reprocessamento de recebimento sem duplicação de quantidade.
- Revalidação após as alterações: typecheck aprovado, build aprovado e 53 testes aprovados.

## Pendências que permanecem abertas

- A proteção contra saldo negativo ainda é baseada no saldo lido antes da inserção; uma regra de concorrência/lock transacional no banco é necessária para garantir o mesmo comportamento em gravações simultâneas.
- Os módulos novos já possuem persistência e criação de registros, mas ainda precisam de fluxos de aprovação, recebimento que mova estoque, conclusão de ordem que consuma/produza estoque, atualização de status, edição/exclusão auditada e relatórios específicos.
- Ainda faltam fluxos gerais de edição/exclusão auditada, aprovação por perfil, relatórios dedicados e cobertura de testes de integração com banco para concorrência e idempotência.
- Os avisos de build sobre analytics sem variáveis configuradas e chunk JavaScript grande permanecem não bloqueantes e devem ser tratados na etapa de publicação/performance.
