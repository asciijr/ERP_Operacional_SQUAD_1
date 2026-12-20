import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const recebida = request.headers['x-api-key'];
    const esperada = process.env.LEADS_EXTERNOS_API_KEY;

    if (!esperada || typeof recebida !== 'string') {
      throw new UnauthorizedException('Chave de API inv�lida');
    }

    const a = Buffer.from(recebida);
    const b = Buffer.from(esperada);

    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Chave de API inv�lida');
    }
    return true;
  }
}
