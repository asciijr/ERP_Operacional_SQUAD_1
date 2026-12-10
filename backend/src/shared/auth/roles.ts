import type { Request } from 'express';

/** Perfis provisórios do ERP Operacional até a autenticação do Squad 2 ficar pronta. */
export const ROLES = ['MARKETING', 'COMERCIAL', 'PROJETOS', 'TECH_LEAD', 'DIRETORIA'] as const;

export type Role = (typeof ROLES)[number];

export const Role = {
  MARKETING: 'MARKETING',
  COMERCIAL: 'COMERCIAL',
  PROJETOS: 'PROJETOS',
  TECH_LEAD: 'TECH_LEAD',
  DIRETORIA: 'DIRETORIA',
} as const satisfies Record<string, Role>;

/** Headers provisórios usados para simular o usuário autenticado em desenvolvimento. */
export const DEV_USER_ROLE_HEADER = 'x-user-role';
export const DEV_USER_ID_HEADER = 'x-dev-user-id';

export interface AuthUser {
  id: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

/** Verifica se o valor informado corresponde a um dos perfis válidos do sistema. */
export function isValidRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}
