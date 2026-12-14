/** Campos do recurso Lead usados pelo frontend (docs/api-contracts.md, seção 6). */
export interface Lead {
  id: string;
  contactName: string;
  client: { id: string; name: string };
}
