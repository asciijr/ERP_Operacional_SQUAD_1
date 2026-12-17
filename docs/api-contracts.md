# Contratos da API · Fluxo comercial

> Referência das rotas de **clientes, leads, etapas, movimentação, diagnóstico e contratos** para o frontend
> (Squad 1) e para o Squad 2. Define também o **formato de erro** e a **paginação** padrão da API.

- **Swagger x este documento:** o Swagger em `http://localhost:3000/docs` é gerado do código e mostra o que
  está implementado. Este documento é o **contrato acordado** entre backend, frontend e Squad 2, inclusive
  para rotas ainda não implementadas. Se os dois divergirem, abra um card para alinhar o código ou o documento.
- **Rotas planejadas são propostas.** A suíte de testes do card (Tech Lead/QA, Guia §9.2) é a autoridade
  final. Se a suíte definir algo diferente, este documento é atualizado no mesmo PR do card.
- **Dados de exemplo são fictícios** (Guia §10 e `docs/guias/05-uso-de-ia.md`).

**Legenda de status**

| Status | Significado |
|---|---|
| ✅ Implementada | está na `develop` |
| 🔄 Em PR | implementada em branch com PR aberto (ainda não está na `develop`) |
| 📝 Planejada | contrato proposto; implementação no card indicado do backlog (`docs/backlog-inicial-odoo.md`) |

## Sumário

1. [Convenções gerais](#1-convenções-gerais)
2. [Formato de erro](#2-formato-de-erro)
3. [Paginação](#3-paginação)
4. [Clientes](#4-clientes)
5. [Etapas do funil](#5-etapas-do-funil)
6. [Leads](#6-leads)
7. [Movimentação de etapa](#7-movimentação-de-etapa)
8. [Diagnóstico](#8-diagnóstico)
9. [Contratos](#9-contratos)
10. [Divergências e pendências](#10-divergências-e-pendências)
11. [Histórico de revisões](#11-histórico-de-revisões)

---

## 1. Convenções gerais

| Item | Regra |
|---|---|
| Base URL (local) | `http://localhost:3000` (frontend usa `VITE_API_URL`) |
| Formato | JSON UTF-8 (`Content-Type: application/json`) |
| Nomes de campos | `camelCase`, em inglês (iguais ao `schema.prisma`) |
| IDs | UUID v4. ID inválido no caminho da rota → `400` (ver [seção 2](#2-formato-de-erro)) |
| Datas | ISO 8601 em UTC, ex.: `"2026-12-07T13:45:00.000Z"` |
| Valores monetários | `Contract.value` é `Decimal(12,2)` no banco e chega no JSON como **string** (ex.: `"15000"`, `"15000.5"`). Não dependa de casas decimais fixas na resposta |
| Campos opcionais vazios | retornam `null` (nunca são omitidos na resposta) |
| Campos desconhecidos no body/query | `400` (o `ValidationPipe` global usa `whitelist` + `forbidNonWhitelisted`, `backend/src/main.ts`) |
| Strings | o backend aplica `trim`; texto só com espaços conta como vazio |
| Etapas do funil | regras de negócio e filtros usam a **`key`** da etapa, nunca `name`, `id` ou `position` (ADR 0004) |
| Saúde da API | `GET /health` → `200 { "status": "ok" }` ✅ |

### Identificação do usuário

**Fonte:** *ADR 001 · Contratos de Integração com a Squad 1 (Operacional)*, arquivo `001-contratos-squad1.md`,
mantido no **repositório do Squad 2** (status Aprovado, 2026-11-18). Aquele documento é a referência oficial
de autenticação. Esta seção só resume o que impacta as rotas deste documento.

**Contrato aprovado (alvo)**

- Autenticação e RBAC ficam no módulo `auth` do Squad 2, que emite **JWT**. As rotas exigem o header
  `Authorization: Bearer <token>`. Se o token estiver ausente, expirado ou malformado, a resposta é `401`
  ([seção 2](#2-formato-de-erro)).
- O payload validado fica em `request.user`:

  ```typescript
  interface JwtPayload {
    sub: string; // UUID do membro (Member.id)
    email: string; // e-mail institucional
    systemRole: 'PRESIDENCIA' | 'DIRETOR' | 'MEMBRO';
    roleTitle: string; // cargo nominal
    department: string; // diretoria de alocação
  }
  ```

- O **autor da ação** passa a ser o `sub` do token. Por isso, `createdById`, `changedById`, `authorId` e
  `finalizedById` **deixam de vir no body**.
- Para escolher pessoas (ex.: responsável comercial `ownerId`), use o diretório de membros do Squad 2:
  `GET /api/members?active=true`. A rota exige Bearer e devolve `PublicMember` sem `passwordHash`.
  Dentro do monolito, use `MembersService.findAllActive()` e `MembersService.findById(id)` (`404` se não existir).

**Situação atual (transição)**

Enquanto a integração com o `auth` não chega ao backend do Squad 1:

- o **perfil** vai no header `x-user-role` (`MARKETING`, `COMERCIAL`, `PROJETOS`, `TECH_LEAD` ou `DIRETORIA`;
  o backend ignora caixa e espaços). Rotas que checam perfil indicam o header na própria seção;
- rotas novas restringem perfis com `@Roles(...)` (`backend/src/shared/auth`): sem perfil autorizado, a resposta
  é `403`. Nesse mecanismo os headers só valem com `NODE_ENV` `development` ou `test`, e o header opcional
  `x-dev-user-id` simula o id do usuário. `POST /leads` ainda lê o header direto no controller;
- o **autor da ação** vai no body como UUID de `User` (`createdById`, `changedById`, `authorId`, `finalizedById`).

Nas seções abaixo, esses campos aparecem marcados como **provisórios**. Frontend: concentre token, perfil e
autor em um único ponto (`frontend/src/services/`) para facilitar a troca.

**Pendências de alinhamento com o Squad 2** (ver [seção 10](#10-divergências-e-pendências))

- Os perfis do fluxo comercial (`MARKETING`, `COMERCIAL`, RN01–RN03) ainda não têm mapeamento definido para
  `systemRole` e `department` do JWT.
- As FKs de autoria do schema do Squad 1 apontam para `User` (`users`), mas o `sub` do JWT é `Member.id`.
- A rota de membros usa o prefixo `/api`, e o backend do Squad 1 hoje não tem prefixo global (`backend/src/main.ts`).

---

## 2. Formato de erro

Todas as respostas de erro usam o formato **nativo do NestJS**:

```json
{
  "statusCode": 400,
  "message": "O nome do cliente é obrigatório.",
  "error": "Bad Request"
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `statusCode` | `number` | mesmo código HTTP da resposta |
| `message` | `string \| string[]` | mensagem para o usuário, em português. É **array** quando a falha vem da validação do DTO (uma mensagem por problema) |
| `error` | `string` | nome do status HTTP (`"Bad Request"`, `"Unauthorized"`, `"Forbidden"`, `"Not Found"`, `"Conflict"`) |

> Este é o mesmo envelope adotado pelo Squad 2 (ADR 001 do repositório do Squad 2, seção 5).

> **Frontend:** trate sempre `message` como `string | string[]`. Exemplo de normalização:
> `const messages = Array.isArray(body.message) ? body.message : [body.message];`

### Quando usar cada código

| Código | Quando | Exemplo |
|---|---|---|
| `400 Bad Request` | entrada inválida: DTO, regra de formato, UUID inválido no caminho, campo desconhecido, **ID no body que não existe** | CNPJ sem 14 dígitos; `createdById` inexistente |
| `401 Unauthorized` | token JWT ausente, expirado ou malformado ([identificação](#identificação-do-usuário)) | requisição sem `Authorization: Bearer` |
| `403 Forbidden` | perfil sem permissão para a ação | Marketing tentando mover lead (RN02/RN03) |
| `404 Not Found` | o recurso **do caminho da rota** não existe | `GET /leads/{id}` com id inexistente |
| `409 Conflict` | conflito de unicidade ou de estado do recurso | CNPJ duplicado; contrato já finalizado (RN14) |
| `500 Internal Server Error` | erro inesperado (bug); nunca usado de propósito | — |

### Exemplos por origem

**Validação do DTO** (`message` é array; mensagens personalizadas no DTO ou padrão do `class-validator`):

```json
{
  "statusCode": 400,
  "message": ["O nome do contato é obrigatório.", "contactName must be a string"],
  "error": "Bad Request"
}
```

**Campo não declarado no DTO** (`forbidNonWhitelisted`):

```json
{ "statusCode": 400, "message": ["property foo should not exist"], "error": "Bad Request" }
```

**UUID inválido no caminho** (`ParseUUIDPipe` v4):

```json
{ "statusCode": 400, "message": "Validation failed (uuid v 4 is expected)", "error": "Bad Request" }
```

**Regra no service** (`message` é string):

```json
{ "statusCode": 409, "message": "Já existe um cliente cadastrado com este CNPJ.", "error": "Conflict" }
```

**Rota inexistente:**

```json
{ "statusCode": 404, "message": "Cannot GET /rota-inexistente", "error": "Not Found" }
```

**Erro inesperado** (o NestJS **não** envia `error` neste caso):

```json
{ "statusCode": 500, "message": "Internal server error" }
```

---

## 3. Paginação

Toda listagem que pode crescer é paginada.

**Query**

| Parâmetro | Tipo | Padrão | Regra |
|---|---|---|---|
| `page` | inteiro | `1` | `>= 1` |
| `pageSize` | inteiro | `20` | `1` a `100` |

Valor fora da regra → `400` com `message` em array (validação do DTO).

**Resposta `200`**

```json
{
  "data": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

| Campo | Tipo | Descrição |
|---|---|---|
| `data` | `T[]` | itens da página |
| `page` | `number` | página devolvida |
| `pageSize` | `number` | tamanho de página aplicado |
| `total` | `number` | total de itens que atendem aos filtros (todas as páginas) |

- Página além do fim → `200` com `data: []` e `total` correto (não é erro).
- Total de páginas, calculado no cliente: `Math.ceil(total / pageSize)`.
- Filtros específicos de cada rota somam-se a `page` e `pageSize` na mesma query.
- **Exceção:** `GET /leads/stages` não é paginada (lista de referência curta e fixa).

> ⚠️ Os valores padrão (`20`) e máximo (`100`) de `pageSize` são **proposta** e aguardam validação do Tech Lead.

---

## 4. Clientes

Módulo `clients` · tabela `Client` · cards 5 (service ✅) e 6 (endpoint 📝).

**Recurso `Client`**

```json
{
  "id": "3f2b8c1e-0000-4000-8000-000000000001",
  "name": "Cliente Exemplo LTDA",
  "cnpj": "12345678000195",
  "segment": "Tecnologia",
  "status": "ACTIVE",
  "notes": "Cliente fictício para exemplo",
  "createdAt": "2026-12-07T13:45:00.000Z",
  "updatedAt": "2026-12-07T13:45:00.000Z"
}
```

| Campo | Tipo | Observação |
|---|---|---|
| `cnpj` | `string \| null` | salvo **só com dígitos** (14). Único |
| `status` | `"ACTIVE" \| "INACTIVE"` | padrão `ACTIVE` |
| `segment`, `notes` | `string \| null` | — |

### `POST /clients` · 📝 Planejada (card 6)

Cadastra um cliente. A regra já está em `ClientsService.create` (✅).

**Body**

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `name` | string | sim | não vazio após `trim` |
| `cnpj` | string | não | aceita máscara; o backend remove o que não é dígito e exige **14 dígitos**. **Não** valida dígito verificador |
| `segment` | string | não | vazio vira `null` |
| `status` | `ACTIVE \| INACTIVE` | não | padrão `ACTIVE` |
| `notes` | string | não | vazio vira `null` |

```json
{ "name": "Cliente Exemplo LTDA", "cnpj": "12.345.678/0001-95", "segment": "Tecnologia" }
```

**Respostas**

| Código | Quando | `message` |
|---|---|---|
| `201` | criado | corpo = `Client` |
| `400` | nome vazio | `O nome do cliente é obrigatório.` |
| `400` | CNPJ sem 14 dígitos | `CNPJ inválido: informe 14 dígitos numéricos.` |
| `400` | status fora do enum | `Status de cliente inválido.` |
| `409` | CNPJ já cadastrado (inclusive cadastro simultâneo) | `Já existe um cliente cadastrado com este CNPJ.` |

### `GET /clients` · 📝 Planejada

Lista paginada ([seção 3](#3-paginação)), ordenada por `name` crescente.

| Query | Tipo | Descrição |
|---|---|---|
| `search` | string | trecho do nome, sem diferenciar maiúsculas/minúsculas |
| `status` | `ACTIVE \| INACTIVE` | filtra por status |

`200` → `{ data: Client[], page, pageSize, total }` · `400` → query inválida.

### `GET /clients/{id}` · 📝 Planejada

`200` → `Client` · `400` → UUID inválido · `404` → cliente não existe (mensagem sugerida: `Cliente não encontrado.`).

### `PATCH /clients/{id}` · 📝 Planejada

Atualização parcial. Mesmos campos e regras do `POST`, todos opcionais.

`200` → `Client` atualizado · `400` → mesmas regras do `POST` ou UUID inválido · `404` → cliente não existe ·
`409` → CNPJ pertence a outro cliente.

---

## 5. Etapas do funil

Módulo `leads` (ADR 0004) · tabela `FunnelStage`.

### `GET /leads/stages` · 🔄 Em PR (`feat/385-api-leads`)

Lista as etapas na ordem do Kanban (`position` crescente). **Não paginada.**

`200`

```json
[
  { "id": "…", "key": "prospeccao", "name": "Prospecção", "position": 1, "createdAt": "…", "updatedAt": "…" },
  { "id": "…", "key": "diagnostico", "name": "Reunião/Diagnóstico", "position": 2, "createdAt": "…", "updatedAt": "…" }
]
```

Etapas padrão (seed, `backend/prisma/seed.ts`):

| `position` | `key` | `name` |
|---|---|---|
| 1 | `prospeccao` | Prospecção |
| 2 | `diagnostico` | Reunião/Diagnóstico |
| 3 | `negociacao` | Negociação |
| 4 | `aguardando_retorno` | Aguardando retorno |
| 5 | `contrato_fechado` | Contrato fechado |
| 6 | `perdido` | Perdido |

> Use a `key` em filtros e regras. `name` serve só para exibir; `id` e `position` podem mudar entre ambientes.

---

## 6. Leads

Módulo `leads` · tabela `Lead` · cards 11 e 12 · RF01–RF03.

**Recurso `Lead`** (as respostas incluem `client`, `stage`, `owner` e `createdBy`; `owner` e `createdBy`
vêm só com `id` e `name`, sem e-mail)

```json
{
  "id": "7a1d2e3f-0000-4000-8000-000000000010",
  "clientId": "3f2b8c1e-0000-4000-8000-000000000001",
  "stageId": "…",
  "createdById": "…",
  "ownerId": null,
  "contactName": "Contato Exemplo",
  "contactPhone": "(34) 90000-0000",
  "organization": "Cliente Exemplo LTDA",
  "need": "Desenvolvimento de sistema web interno",
  "source": "Instagram",
  "createdAt": "2026-12-07T13:45:00.000Z",
  "updatedAt": "2026-12-07T13:45:00.000Z",
  "client": { "id": "3f2b8c1e-…", "name": "Cliente Exemplo LTDA", "...": "campos de Client" },
  "stage": { "id": "…", "key": "prospeccao", "name": "Prospecção", "position": 1, "...": "…" },
  "owner": null,
  "createdBy": { "id": "…", "name": "Usuário Exemplo" }
}
```

### `POST /leads` · 🔄 Em PR (`feat/385-api-leads`)

Cadastra o lead na **primeira etapa do funil** (menor `position`) e grava a entrada no histórico
(`LeadStageHistory` com `fromStageId = null`). O cliente é localizado pelo nome em `organization`
(sem diferenciar maiúsculas/minúsculas) ou criado se não existir.

**Headers:** `x-user-role: MARKETING | COMERCIAL` (obrigatório, [provisório](#identificação-do-usuário)).

**Body**

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `contactName` | string | sim | não vazio |
| `contactPhone` | string | não | — |
| `organization` | string | sim | não vazio; vincula/cria o `Client` |
| `need` | string | sim | não vazio |
| `source` | string | sim | não vazio (canal de origem) |
| `createdById` | UUID v4 | sim | `User` existente ([provisório](#identificação-do-usuário)) |
| `ownerId` | UUID v4 | não | `User` existente (responsável comercial) |

```json
{
  "contactName": "Contato Exemplo",
  "contactPhone": "(34) 90000-0000",
  "organization": "Cliente Exemplo LTDA",
  "need": "Desenvolvimento de sistema web interno",
  "source": "Instagram",
  "createdById": "1b2c3d4e-0000-4000-8000-000000000100"
}
```

**Respostas**

| Código | Quando | `message` |
|---|---|---|
| `201` | criado | corpo = `Lead` |
| `400` | campo obrigatório vazio (DTO) | array, ex.: `O nome do contato é obrigatório.`, `A organização é obrigatória.`, `A necessidade é obrigatória.`, `A origem do lead é obrigatória.` |
| `400` | UUID inválido no body | `O identificador do criador deve ser um UUID válido.` / `O identificador do responsável comercial deve ser um UUID válido.` |
| `400` | etapas não cadastradas | `Nenhuma etapa inicial do funil encontrada. Execute o seed das etapas antes de cadastrar leads.` |
| `400` | `createdById`/`ownerId` não existe | `Usuário criador ou responsável comercial informado não existe.` |
| `403` | header ausente ou perfil fora da lista | `Apenas usuários dos perfis MARKETING ou COMERCIAL podem cadastrar leads.` |
| `409` | violação de unicidade ao gravar | `Conflito ao registrar o lead.` |

### `GET /leads` · 🔄 Em PR (`feat/385-api-leads`) · ⚠️ paginação pendente

Lista leads, do mais recente para o mais antigo (`createdAt` decrescente).

| Query | Tipo | Descrição |
|---|---|---|
| `stageKey` | string | filtra pela `key` da etapa (preferencial) |
| `stageId` | UUID v4 | filtra pelo id da etapa |
| `page`, `pageSize` | inteiro | **padrão da [seção 3](#3-paginação)** |

`200` → `{ data: Lead[], page, pageSize, total }` · `400` → query inválida (ex.: `O stageId deve ser um UUID válido.`).

> ⚠️ **Divergência:** a implementação do PR #385 devolve `Lead[]` **sem paginação**, e o DTO de query
> ainda não aceita `page`/`pageSize` (enviá-los hoje gera `400 property page should not exist`).
> Ver [seção 10](#10-divergências-e-pendências).

### `GET /leads/{id}` · 🔄 Em PR (`feat/385-api-leads`)

`200` → `Lead` · `400` → UUID inválido · `404` → `Lead não encontrado.`

### `PATCH /leads/{id}` · 🔄 Em PR (`feat/385-api-leads`)

Atualização parcial dos dados cadastrais. **Não muda a etapa** (use a [movimentação](#7-movimentação-de-etapa)).
Se `organization` mudar, o lead é vinculado ao cliente com esse nome (criado se não existir).

| Campo | Tipo | Regra |
|---|---|---|
| `contactName`, `organization`, `need`, `source` | string | se enviados, não podem ser vazios nem `null` |
| `contactPhone` | string \| null | `null` ou vazio limpa o campo |
| `ownerId` | UUID v4 \| null | `null` remove o responsável |

| Código | Quando | `message` |
|---|---|---|
| `200` | atualizado | corpo = `Lead` |
| `400` | campo enviado vazio ou `null` (DTO, `message` em array) | `O nome do contato não pode ser vazio.`, `A organização não pode ser vazia.`, `A necessidade não pode ser vazia.`, `A origem não pode ser vazia.` |
| `400` | `ownerId` não existe | `Responsável comercial informado não existe.` |
| `400` | UUID inválido | ver [seção 2](#2-formato-de-erro) |
| `404` | lead não existe | `Lead não encontrado.` |

---

## 7. Movimentação de etapa

Módulo `leads` · tabela `LeadStageHistory` (append-only) · cards 13, 14 e 17 · RF05, RF07, RF09, RN02, RN03, RN05–RN07.

### `POST /leads/{id}/stage` · 📝 Planejada

Move o lead para outra etapa e grava uma linha em `LeadStageHistory` na **mesma transação**.
O histórico nunca é alterado nem apagado (RN07).

**Headers:** `x-user-role` ([provisório](#identificação-do-usuário)). Só o perfil **COMERCIAL** move leads (RN02/RN03, card 14).

**Body**

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `toStageKey` | string | sim | `key` de uma etapa existente (ADR 0004) |
| `changedById` | UUID v4 | sim | `User` existente ([provisório](#identificação-do-usuário)) |

```json
{ "toStageKey": "negociacao", "changedById": "1b2c3d4e-0000-4000-8000-000000000100" }
```

**Respostas**

| Código | Quando |
|---|---|
| `200` | movido; corpo = `Lead` atualizado |
| `400` | DTO inválido, `toStageKey` inexistente ou `changedById` inexistente |
| `403` | perfil sem permissão de mover (RN02/RN03) |
| `404` | lead não existe |
| `409` | avanço bloqueado por **diagnóstico incompleto** (RF09, RN05, RN06) |

> A etapa a partir da qual o diagnóstico completo passa a ser exigido, o comportamento ao "mover" para a
> etapa atual e os textos de `message` são definidos na suíte dos cards 13 e 17.

### `GET /leads/{id}/history` · 📝 Planejada

Linha do tempo de movimentações, paginada ([seção 3](#3-paginação)), em ordem cronológica (`changedAt` crescente).
A primeira linha é a entrada no funil (`fromStage: null`).

```json
{
  "data": [
    {
      "id": "…",
      "leadId": "7a1d2e3f-…",
      "fromStage": null,
      "toStage": { "id": "…", "key": "prospeccao", "name": "Prospecção", "position": 1 },
      "changedBy": { "id": "…", "name": "Usuário Exemplo" },
      "changedAt": "2026-12-07T13:45:00.000Z"
    }
  ],
  "page": 1,
  "pageSize": 20,
  "total": 1
}
```

`200` · `400` → UUID ou query inválidos · `404` → lead não existe.

---

## 8. Diagnóstico

Módulo `diagnostics` · tabela `Diagnosis` (uma ficha por lead) · cards 16 e 17 · RF08, RF09, RN05, RN06.

> As rotas ficam aninhadas em `/leads/{leadId}` por serem 1:1 com o lead, mas o **controller pertence ao módulo
> `diagnostics`**. O módulo `leads` consulta a conclusão da ficha só pelo `DiagnosticsService` (Guia §7.1).

**Recurso `Diagnosis`**

```json
{
  "id": "…",
  "leadId": "7a1d2e3f-…",
  "authorId": "1b2c3d4e-…",
  "situation": "Pedidos anotados em papel",
  "problem": "Pedidos se perdem",
  "implication": null,
  "attemptedSolutions": null,
  "needPayoff": null,
  "urgency": null,
  "technicalFeasibility": "VIABLE",
  "feasibilityJustification": null,
  "commercialConfirmed": false,
  "estimatedBudget": "12000",
  "investmentCeiling": null,
  "completedAt": null,
  "createdAt": "2026-12-14T13:00:00.000Z",
  "updatedAt": "2026-12-14T13:00:00.000Z"
}
```

| Campo | Na ficha (card #389) | Tipo |
|---|---|---|
| `situation` | situação atual (opcional, não exigida para concluir) | string \| null |
| `problem` | problema principal | string \| null |
| `implication` | impacto no negócio | string \| null |
| `attemptedSolutions` | soluções já tentadas | string \| null |
| `needPayoff` | resultado esperado | string \| null |
| `urgency` | urgência / prazo | string \| null |
| `technicalFeasibility` | viabilidade: `VIABLE`, `NOT_VIABLE` ou `NEEDS_INVESTIGATION` | enum \| null |
| `feasibilityJustification` | justificativa da viabilidade | string \| null |
| `commercialConfirmed` | confirmação comercial | boolean (padrão `false`) |
| `estimatedBudget` | orçamento estimado (RF11) | Decimal(12,2) \| null, chega como string |
| `investmentCeiling` | teto de investimento (RF11) | Decimal(12,2) \| null, chega como string |

A ficha é preenchida aos poucos. `completedAt` diferente de `null` indica **ficha completa**; depois
disso ela não pode mais ser alterada. O módulo `leads` consulta a conclusão por
`DiagnosticsService.isComplete(leadId)` (card #392).

### `GET /leads/{leadId}/diagnosis` · ✅ Implementada

`200` → `Diagnosis` · `400` → UUID inválido · `404` → lead não existe ou ainda não tem ficha.

### `PUT /leads/{leadId}/diagnosis` · ✅ Implementada

Cria a ficha, se não existir, ou atualiza **só os campos enviados**. `null` limpa o campo; textos
são gravados sem espaços nas pontas e texto vazio vira `null`. Na atualização, `authorId` não troca
o autor original.

| Campo | Tipo | Obrigatório |
|---|---|---|
| `authorId` | UUID v4 | sim ([provisório](#identificação-do-usuário)) |
| campos de texto | string (até 2000 caracteres) \| null | não |
| `technicalFeasibility` | `VIABLE` \| `NOT_VIABLE` \| `NEEDS_INVESTIGATION` \| null | não |
| `commercialConfirmed` | boolean | não |
| `estimatedBudget`, `investmentCeiling` | número > 0, até 2 casas e até 9.999.999.999,99 \| null | não |

| Código | Quando |
|---|---|
| `200` | ficha atualizada |
| `201` | ficha criada |
| `400` | DTO inválido, `authorId` inexistente ou teto de investimento menor que o orçamento estimado |
| `404` | lead não existe |
| `409` | ficha já concluída, ou criada ao mesmo tempo por outra requisição |

### `POST /leads/{leadId}/diagnosis/complete` · ✅ Implementada

Marca a ficha como completa (`completedAt`). Exige preenchidos: `problem`, `implication`,
`attemptedSolutions`, `needPayoff`, `urgency`, `technicalFeasibility`, `feasibilityJustification`,
`estimatedBudget`, `investmentCeiling` e `commercialConfirmed = true`. Qualquer viabilidade permite
concluir; o que fazer com `NOT_VIABLE` no avanço do funil é definido no card #392.

| Código | Quando |
|---|---|
| `200` | concluída; corpo = `Diagnosis` |
| `400` | faltam campos para concluir; a mensagem lista todos |
| `404` | lead não existe ou não tem ficha |
| `409` | ficha já concluída |

---

## 9. Contratos

Módulo `contracts` · tabela `Contract` (um por lead) · cards 20 e 21 · RF12–RF14, RN11, RN14.

**Recurso `Contract`**

```json
{
  "id": "…",
  "leadId": "7a1d2e3f-…",
  "value": "15000",
  "driveUrl": "https://drive.exemplo.com/contrato-ficticio",
  "status": "DRAFT",
  "finalizedById": null,
  "finalizedAt": null,
  "createdAt": "2026-12-07T13:45:00.000Z",
  "updatedAt": "2026-12-07T13:45:00.000Z"
}
```

| Campo | Tipo | Observação |
|---|---|---|
| `value` | string decimal | ver [convenções](#1-convenções-gerais) |
| `status` | `"DRAFT" \| "FINALIZED"` | `FINALIZED` é **imutável** (RN14) |

### `POST /contracts` · 🔄 Em PR (`feat/32-api-contratos`)

| Campo | Tipo | Obrigatório | Regra |
|---|---|---|---|
| `leadId` | UUID v4 | sim | lead existente, sem contrato |
| `value` | number | sim | maior que zero, até 2 casas decimais, no máximo `9999999999.99` (limite do `Decimal(12,2)`) |
| `driveUrl` | string | sim | URL válida do documento no Drive (o backend aplica `trim`) |

| Código | Quando | `message` |
|---|---|---|
| `201` | criado com `status: "DRAFT"` | corpo = `Contract` |
| `400` | DTO inválido (array) | ex.: `O identificador do lead deve ser um UUID válido.`, `O valor do contrato deve ser maior que zero.`, `O valor do contrato excede o limite permitido.`, `O link do documento no Drive deve ser uma URL válida.` |
| `400` | `leadId` inexistente | `Lead informado não existe.` |
| `409` | o lead já tem contrato | `Este lead já possui contrato.` |

### `GET /contracts` · 🔄 Em PR (`feat/32-api-contratos`)

Lista paginada ([seção 3](#3-paginação)), mais recentes primeiro.

| Query | Tipo | Descrição |
|---|---|---|
| `status` | `DRAFT \| FINALIZED` | filtra por status |
| `leadId` | UUID v4 | contrato de um lead |

`200` → `{ data: Contract[], page, pageSize, total }` · `400` → query inválida.

### `GET /contracts/{id}` · 🔄 Em PR (`feat/32-api-contratos`)

`200` → `Contract` · `400` → UUID inválido · `404` → `Contrato não encontrado.`

### `PATCH /contracts/{id}` · 🔄 Em PR (`feat/32-api-contratos`)

Atualiza `value` e/ou `driveUrl` de um contrato em `DRAFT`, com as mesmas regras do `POST`. `leadId` não pode
ser alterado (`400 property leadId should not exist`), e `null` nos dois campos é recusado.

| Código | Quando | `message` |
|---|---|---|
| `200` | atualizado; body vazio devolve o contrato sem alterar | corpo = `Contract` |
| `400` | DTO inválido ou UUID inválido | array (DTO) ou ver [seção 2](#2-formato-de-erro) |
| `404` | contrato não existe | `Contrato não encontrado.` |
| `409` | contrato `FINALIZED`, inclusive se finalizado durante a alteração (RN14) | `Contrato finalizado não pode ser alterado.` |

### `POST /contracts/{id}/finalize` · 🔄 Em PR (`feat/32-api-contratos`)

Fecha o contrato: `status` passa a `FINALIZED`, com `finalizedById` e `finalizedAt`.

| Campo | Tipo | Obrigatório |
|---|---|---|
| `finalizedById` | UUID v4 | sim ([provisório](#identificação-do-usuário)) |

**RN11 (proposta do PR, aguarda confirmação):** para finalizar, `value > 0` e `driveUrl` precisa ser URL válida.

| Código | Quando | `message` |
|---|---|---|
| `200` | finalizado | corpo = `Contract` |
| `400` | DTO inválido | `O identificador de quem finaliza o contrato deve ser um UUID válido.` |
| `400` | `finalizedById` inexistente | `Usuário que finaliza o contrato não existe.` |
| `400` | RN11 não atendida | `Não é possível finalizar o contrato. Campos obrigatórios ausentes ou inválidos: value, driveUrl.` (lista só os campos com problema) |
| `404` | contrato não existe | `Contrato não encontrado.` |
| `409` | contrato já finalizado (inclusive em fechamentos simultâneos: um `200`, os demais `409`) | `Contrato já finalizado.` |

> A conversão contrato → projeto (cards 22+, RN10, RN12, RN13) fica fora deste documento.

---

## 10. Divergências e pendências

| # | Item | Situação | Encaminhamento |
|---|---|---|---|
| 1 | `GET /leads` sem paginação no PR #385 | diverge da [seção 3](#3-paginação) | autor do #385 + Tech Lead: ajustar no próprio PR ou abrir card de follow-up. Mudança na suíte só pelo TL/QA (Guia §9.2) |
| 2 | Identidade e perfis (`x-user-role`, `*ById` no body) | provisório; o alvo já foi aprovado (JWT, ADR 001 do repositório do Squad 2) | integrar o `auth` do Squad 2. Antes disso, definir com o Squad 2: mapeamento MARKETING/COMERCIAL → `systemRole`/`department`, FKs `User` × `Member.id` e o prefixo `/api` |
| 3 | `pageSize` padrão `20` e máximo `100` | proposta | validar com o Tech Lead |
| 4 | `409` para regras de estado (diagnóstico incompleto, contrato finalizado) | proposta | validar com o Tech Lead ao definir as suítes dos cards 17 e 21 |
| 5 | `value` do contrato: entrada `number`, saída string decimal | proposta | validar com o Tech Lead no card 20 |
| 6 | Caminhos das rotas 📝 Planejadas | proposta | confirmar na suíte de cada card |
| 7 | Contatos (`Contact`), interações (`Interaction`), conversão em projeto e entrada de leads externos (RF22) | fora deste documento | documentar por card próprio |
| 8 | Mensagens nativas do NestJS (UUID, rota inexistente, 500) | conferidas no container em 2026-12-09 (iguais à [seção 2](#2-formato-de-erro)) | — |

---

## 11. Histórico de revisões

| Data | Mudança |
|---|---|
| 2026-12-07 | Versão inicial: convenções, formato de erro, paginação e contratos de clientes, etapas, leads, movimentação, diagnóstico e contratos |
| 2026-12-09 | Leads alinhados ao PR #18 (`owner`/`createdBy` sem e-mail, `null` recusado no `PATCH`); contratos alinhados ao PR #21 (status Em PR, mensagens, limite de `value`, RN11 e body vazio no `PATCH`); pendência 8 conferida |
