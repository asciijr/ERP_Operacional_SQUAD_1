import { Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module';
import { LeadsController } from './leads.controller';
import { LeadsRepository } from './leads.repository';
import { LeadsService } from './leads.service';

/**
 * Módulo leads: Cadastro, consulta, funil (Kanban) e histórico comercial.
 * Só o LeadsService é exportado.
 */
@Module({
  imports: [ClientsModule],
  controllers: [LeadsController],
  providers: [LeadsService, LeadsRepository],
  exports: [LeadsService],
})
export class LeadsModule {}
