/**
 * Autor das ações enviadas à API. PROVISÓRIO: some quando o JWT do Squad 2 chegar
 * (docs/api-contracts.md, "Identificação do usuário").
 * Só para desenvolvimento (o build de produção ignora a variável): aponta para o usuário fictício criado pelo seed.
 */
export function getCurrentUserId(): string | undefined {
  return import.meta.env.DEV ? import.meta.env.VITE_DEV_USER_ID || undefined : undefined;
}
