import { SetMetadata } from '@nestjs/common';
import type { Role } from './roles';

export const ROLES_KEY = 'roles';

/**
 * Define os perfis autorizados a acessar um controller ou rota específica.
 * Exemplo: `@Roles('COMERCIAL')` ou `@Roles(Role.TECH_LEAD, Role.DIRETORIA)`.
 */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
