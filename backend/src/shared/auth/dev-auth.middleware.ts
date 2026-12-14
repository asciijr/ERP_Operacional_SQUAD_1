import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Response } from 'express';
import type { IncomingHttpHeaders } from 'http';
import {
  AuthenticatedRequest,
  AuthUser,
  DEV_USER_ID_HEADER,
  DEV_USER_ROLE_HEADER,
  isValidRole,
} from './roles';

const DEFAULT_DEV_USER_ID = 'dev-user';

// Lista do que é permitido, e não só "diferente de production": com NODE_ENV ausente ou escrito
// errado em um servidor, os headers são ignorados em vez de aceitos.
const PROVISIONAL_AUTH_ENVIRONMENTS = ['development', 'test'];

function readHeaderValue(headers: IncomingHttpHeaders, headerName: string): string | undefined {
  const raw = headers[headerName];
  if (typeof raw === 'string') {
    return raw.trim();
  }
  if (Array.isArray(raw) && raw.length > 0) {
    return raw[0].trim();
  }
  return undefined;
}

/**
 * Lê o usuário provisório a partir do header `x-user-role` (e opcional `x-dev-user-id`)
 * só quando NODE_ENV é `development` ou `test`, até a autenticação do Squad 2 estar disponível.
 */
export function extractProvisionalUser(headers: IncomingHttpHeaders): AuthUser | undefined {
  if (!PROVISIONAL_AUTH_ENVIRONMENTS.includes(process.env.NODE_ENV ?? '')) {
    return undefined;
  }

  const rawRole = readHeaderValue(headers, DEV_USER_ROLE_HEADER);
  if (!rawRole) {
    return undefined;
  }

  const normalizedRole = rawRole.toUpperCase();
  if (!isValidRole(normalizedRole)) {
    return undefined;
  }

  const rawId = readHeaderValue(headers, DEV_USER_ID_HEADER);
  return {
    id: rawId && rawId.length > 0 ? rawId : DEFAULT_DEV_USER_ID,
    role: normalizedRole,
  };
}

/**
 * Middleware provisório que popula `req.user` a partir dos headers de desenvolvimento
 * quando ainda não há usuário autenticado na requisição.
 */
@Injectable()
export class DevAuthMiddleware implements NestMiddleware {
  use(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
    if (!req.user) {
      const provisionalUser = extractProvisionalUser(req.headers);
      if (provisionalUser) {
        req.user = provisionalUser;
      }
    }
    next();
  }
}
