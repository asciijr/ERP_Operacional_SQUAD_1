import { Module } from '@nestjs/common';
import { ClientsRepository } from './clients.repository';
import { ClientsService } from './clients.service';

/**
 * Módulo clients: Cadastro centralizado de clientes e contatos.
 * Estrutura esperada (Guia 7.2): clients.controller.ts, clients.service.ts, clients.repository.ts,
 * dto/, entities/ e clients.service.spec.ts. Só o ClientsService é exportado.
 */
@Module({
  providers: [ClientsService, ClientsRepository],
  exports: [ClientsService],
})
export class ClientsModule {}
