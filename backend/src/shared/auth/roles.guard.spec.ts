import {
  Controller,
  ExecutionContext,
  Get,
  INestApplication,
  MiddlewareConsumer,
  Module,
  NestModule,
} from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import type { NextFunction, Response } from 'express';
import request from 'supertest';
import {
  AuthenticatedRequest,
  AuthUser,
  CurrentUser,
  DEV_USER_ID_HEADER,
  DEV_USER_ROLE_HEADER,
  DevAuthMiddleware,
  extractProvisionalUser,
  isValidRole,
  ROLES,
  Role,
  Roles,
  RolesGuard,
} from './index';

@Controller('test-auth')
@Roles('MARKETING')
class TestAuthController {
  @Get('class-protected')
  classProtected(@CurrentUser() user?: AuthUser) {
    return { ok: true, user };
  }

  @Get('comercial-only')
  @Roles('COMERCIAL')
  comercialOnly(@CurrentUser() user?: AuthUser) {
    return { ok: true, user };
  }

  @Get('leadership')
  @Roles(Role.TECH_LEAD, Role.DIRETORIA)
  leadershipOnly(@CurrentUser() user?: AuthUser) {
    return { ok: true, user };
  }
}

@Controller('test-public')
class TestPublicController {
  @Get()
  publicEndpoint() {
    return { public: true };
  }
}

@Module({
  controllers: [TestAuthController, TestPublicController],
  providers: [{ provide: APP_GUARD, useClass: RolesGuard }],
})
class TestAuthModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(DevAuthMiddleware).forRoutes('*');
  }
}

function createMockExecutionContext(req: Partial<AuthenticatedRequest>): ExecutionContext {
  return {
    getHandler: () => (() => undefined) as unknown as ReturnType<ExecutionContext['getHandler']>,
    getClass: () => TestAuthController as unknown as ReturnType<ExecutionContext['getClass']>,
    switchToHttp: () => ({
      getRequest: <T = AuthenticatedRequest>() => req as T,
      getResponse: <T = Response>() => ({}) as T,
      getNext: <T = NextFunction>() => (() => undefined) as T,
    }),
  } as ExecutionContext;
}

describe('Auth provisório e RolesGuard', () => {
  describe('ROLES e isValidRole', () => {
    it('reconhece os cinco perfis válidos', () => {
      expect(ROLES).toEqual(['MARKETING', 'COMERCIAL', 'PROJETOS', 'TECH_LEAD', 'DIRETORIA']);
      for (const role of ROLES) {
        expect(isValidRole(role)).toBe(true);
      }
    });

    it('rejeita valores desconhecidos ou não-string', () => {
      expect(isValidRole('ADMIN')).toBe(false);
      expect(isValidRole('')).toBe(false);
      expect(isValidRole(undefined)).toBe(false);
      expect(isValidRole(123)).toBe(false);
    });
  });

  describe('DevAuthMiddleware e extractProvisionalUser', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
      process.env.NODE_ENV = originalNodeEnv;
    });

    it('extrai perfil e id a partir dos headers de desenvolvimento', () => {
      const user = extractProvisionalUser({
        [DEV_USER_ROLE_HEADER]: ' comercial ',
        [DEV_USER_ID_HEADER]: 'user-42',
      });

      expect(user).toEqual({ id: 'user-42', role: 'COMERCIAL' });
    });

    it('usa id padrão quando x-dev-user-id não é informado', () => {
      const user = extractProvisionalUser({ [DEV_USER_ROLE_HEADER]: 'PROJETOS' });
      expect(user).toEqual({ id: 'dev-user', role: 'PROJETOS' });
    });

    it('ignora headers provisórios em produção', () => {
      process.env.NODE_ENV = 'production';
      const user = extractProvisionalUser({ [DEV_USER_ROLE_HEADER]: 'DIRETORIA' });
      expect(user).toBeUndefined();
    });

    it.each([undefined, '', 'staging', 'Production'])(
      'ignora headers provisórios quando NODE_ENV é %p',
      (nodeEnv) => {
        if (nodeEnv === undefined) {
          delete process.env.NODE_ENV;
        } else {
          process.env.NODE_ENV = nodeEnv;
        }
        const user = extractProvisionalUser({ [DEV_USER_ROLE_HEADER]: 'DIRETORIA' });
        expect(user).toBeUndefined();
      },
    );

    it('não sobrescreve req.user quando já existe usuário autenticado', () => {
      const middleware = new DevAuthMiddleware();
      const existingUser: AuthUser = { id: 'real-user', role: 'DIRETORIA' };
      const req = {
        user: existingUser,
        headers: { [DEV_USER_ROLE_HEADER]: 'MARKETING' },
      } as unknown as AuthenticatedRequest;
      const next = jest.fn();

      middleware.use(req, {} as Response, next);

      expect(req.user).toEqual(existingUser);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('RolesGuard (unitário)', () => {
    it('permite acesso quando não há @Roles definido', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(undefined),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const context = createMockExecutionContext({ headers: {} });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('permite acesso quando o perfil do usuário está autorizado', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['COMERCIAL']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const context = createMockExecutionContext({
        user: { id: 'u1', role: 'COMERCIAL' },
        headers: {},
      });

      expect(guard.canActivate(context)).toBe(true);
    });

    it('nega acesso quando o perfil do usuário não está autorizado', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['DIRETORIA']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const context = createMockExecutionContext({
        user: { id: 'u1', role: 'MARKETING' },
        headers: {},
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('nega acesso quando a lista de perfis está vazia', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue([]),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const context = createMockExecutionContext({
        user: { id: 'u1', role: 'DIRETORIA' },
        headers: {},
      });

      expect(guard.canActivate(context)).toBe(false);
    });

    it('nega acesso quando não há usuário nem header provisório', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['PROJETOS']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      const context = createMockExecutionContext({ headers: {} });

      expect(guard.canActivate(context)).toBe(false);
    });
  });

  describe('Integração HTTP (200 permitido e 403 negado)', () => {
    let app: INestApplication;

    beforeAll(async () => {
      const moduleRef = await Test.createTestingModule({
        imports: [TestAuthModule],
      }).compile();

      app = moduleRef.createNestApplication();
      await app.init();
    });

    afterAll(async () => {
      await app.close();
    });

    it('permite acesso a rota pública sem header de perfil', async () => {
      await request(app.getHttpServer()).get('/test-public').expect(200).expect({ public: true });
    });

    it('permite acesso com perfil autorizado via x-user-role', async () => {
      const response = await request(app.getHttpServer())
        .get('/test-auth/comercial-only')
        .set(DEV_USER_ROLE_HEADER, 'COMERCIAL')
        .set(DEV_USER_ID_HEADER, 'usr-123')
        .expect(200);

      expect(response.body).toEqual({
        ok: true,
        user: { id: 'usr-123', role: 'COMERCIAL' },
      });
    });

    it('permite acesso quando qualquer um dos perfis da rota é informado', async () => {
      await request(app.getHttpServer())
        .get('/test-auth/leadership')
        .set(DEV_USER_ROLE_HEADER, 'TECH_LEAD')
        .expect(200);

      await request(app.getHttpServer())
        .get('/test-auth/leadership')
        .set(DEV_USER_ROLE_HEADER, 'DIRETORIA')
        .expect(200);
    });

    it('aplica @Roles da classe e permite sobrescrita no método', async () => {
      await request(app.getHttpServer())
        .get('/test-auth/class-protected')
        .set(DEV_USER_ROLE_HEADER, 'MARKETING')
        .expect(200);

      await request(app.getHttpServer())
        .get('/test-auth/comercial-only')
        .set(DEV_USER_ROLE_HEADER, 'MARKETING')
        .expect(403);
    });

    it('retorna 403 quando o perfil não tem permissão', async () => {
      await request(app.getHttpServer())
        .get('/test-auth/comercial-only')
        .set(DEV_USER_ROLE_HEADER, 'PROJETOS')
        .expect(403);
    });

    it('retorna 403 quando o header x-user-role está ausente ou inválido', async () => {
      await request(app.getHttpServer()).get('/test-auth/comercial-only').expect(403);

      await request(app.getHttpServer())
        .get('/test-auth/comercial-only')
        .set(DEV_USER_ROLE_HEADER, 'PERFIL_INEXISTENTE')
        .expect(403);
    });
  });
});
