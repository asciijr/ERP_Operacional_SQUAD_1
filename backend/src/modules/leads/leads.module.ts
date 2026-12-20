import { Module } from '@nestjs/common';
import { ClientsModule } from '../clients/clients.module'; // j� existe, mantenha o seu import
import { ApiKeyGuard } from './guards/api-key.guard'; // NOVO
import { LeadsExternosController } from './leads-externos.controller'; // NOVO
import { LeadsController } from './leads.controller';
import { LeadsRepository } from './leads.repository';
import { LeadsService } from './leads.service';

@Module({
  imports: [ClientsModule],
  controllers: [LeadsExternosController, LeadsController], // NOVO na frente
  providers: [LeadsService, LeadsRepository, ApiKeyGuard], // ApiKeyGuard adicionado
  exports: [LeadsService],
})
export class LeadsModule {}
