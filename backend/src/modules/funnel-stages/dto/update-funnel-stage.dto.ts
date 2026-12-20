import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateFunnelStageDto } from './create-funnel-stage.dto';

export class UpdateFunnelStageDto extends PartialType(CreateFunnelStageDto) {
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
