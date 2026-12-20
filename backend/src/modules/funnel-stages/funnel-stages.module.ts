import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../shared/database/database.module';
import { FunnelStagesController } from './funnel-stages.controller';
import { FunnelStagesService } from './funnel-stages.service';

@Module({
  imports: [DatabaseModule],
  controllers: [FunnelStagesController],
  providers: [FunnelStagesService],
  exports: [FunnelStagesService], // o m�dulo leads poder� usar depois
})
export class FunnelStagesModule {}
