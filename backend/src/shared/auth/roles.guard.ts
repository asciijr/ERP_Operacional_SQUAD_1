import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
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

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    // Única fonte de identidade: req.user (hoje o DevAuthMiddleware; depois, o JWT do Squad 2).
    const user = request.user;
    return user !== undefined && requiredRoles.includes(user.role);
  }
}
