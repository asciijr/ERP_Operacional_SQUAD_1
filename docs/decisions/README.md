# Decisões de arquitetura (ADR)

Registro curto de decisões relevantes (nova biblioteca, novo módulo, mudança de stack), conforme a seção 13 do Guia de Engenharia. Desvios do guia precisam de aprovação do Tech Lead e comunicação ao Diretor de Projetos.

Como criar: copie `0000-template.md` para `NNNN-titulo-curto.md` e abra um PR `docs/<card>-adr-...`.

| # | Decisão | Status |
|---|---|---|
| [0001](0001-stack-e-estrutura.md) | Stack e estrutura do repositório | Aceita |
| [0002](0002-dependencias-base.md) | Dependências base do backend e frontend | Aceita (TL) |
| [0003](0003-ci-cd.md) | CI e CD (publicação de imagens; deploy pendente) | Aceita parcialmente · DP13 |
| [0004](0004-funnel-stage-no-modulo-leads.md) | `FunnelStage` fica no módulo `leads` (seed idempotente por `key`) | Aceita |
| [0005](0005-biblioteca-de-rotas-do-frontend.md) | Biblioteca de rotas do frontend (React Router) | Proposta |
| [0006](0006-interaction-no-modulo-leads.md) | `Interaction` fica no módulo `leads` (append-only) | Aceita |
