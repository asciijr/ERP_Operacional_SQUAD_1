# 0006 · Interaction fica no módulo `leads`

- **Data:** 2026-11-30
- **Status:** Aceita
- **Responsável:** Ilton Batista (Tech Lead)

## Contexto
O `docs/arquitetura.md` deixava em aberto onde fica `Interaction` (histórico de comunicação com o lead:
ligações, e-mails, reuniões e mensagens) e exigia este registro antes de criar a tabela. O card Odoo #378
(schema do fluxo comercial) inclui o model, e a tarefa "Histórico de interações append-only" (RF10, RN18)
depende desta decisão.

Quem usa as interações:
- O Comercial registra cada contato feito com o lead durante o funil.
- A ficha do lead e o Kanban mostram a linha do tempo dessas interações.
- Nenhum outro módulo precisa das interações sem passar pelo lead.

## Decisão
1. `Interaction` é tabela do módulo `leads`, como a tabela de módulos do `docs/arquitetura.md` já propunha.
   Não criamos um módulo `interactions`.
2. No `schema.prisma`, o model entra no bloco `// ===== módulo: leads =====`, com tabela `interactions`.
3. Campos: `leadId`, `authorId` (User), `type` (enum `InteractionType`: CALL, EMAIL, MEETING, MESSAGE,
   OTHER), `summary`, `occurredAt` (quando a interação aconteceu) e `createdAt` (quando foi registrada).
4. **Append-only (RN18):** sem `updatedAt`, FKs com `Restrict` e o service nunca altera nem apaga linhas.
   Uma correção é registrada como nova interação.
5. A consulta da linha do tempo de um lead usa o índice `(leadId, occurredAt)`.
6. Fica fora do escopo: anexos de interação e interações ligadas a um projeto (pós-contrato).

## Alternativas consideradas
- **Módulo próprio `interactions`:** isola a tabela, mas cria um módulo só para uma lista que sempre é lida
  a partir do lead, e `leads` dependeria dele para montar a ficha. Não há outro consumidor que justifique.
- **Interações ligadas ao cliente em vez do lead:** permitiria histórico entre vários leads do mesmo cliente,
  mas o fluxo do Blueprint registra o contato dentro de uma oportunidade (lead). Se surgir a necessidade,
  a visão por cliente sai de uma consulta pelos leads do cliente.

## Consequências
- O schema do fluxo comercial (card #378) fica completo.
- A tarefa de histórico de interações (Sprint 2) pode começar a partir da `develop`, com a suíte de testes
  definida pelo Tech Lead/QA.
- O `docs/arquitetura.md` passa a apontar para este ADR.
