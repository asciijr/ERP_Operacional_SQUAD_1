import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { extractProvisionalUser } from './dev-auth.middleware';
import type { AuthenticatedRequest, Role } from './roles';
import { ROLES_KEY } from './roles.decorator';

/**
 * Guard de autorização por perfil (`@Roles(...)`).
 * Rotas sem `@Roles` permanecem liberadas; rotas anotadas exigem usuário com perfil compatível,
 * retornando `false` (HTTP 403 Forbidden) caso contrário.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user ?? extractProvisionalUser(request.headers);

    if (!user) {
      return false;
    }

    return requiredRoles.includes(user.role);
  }
}
