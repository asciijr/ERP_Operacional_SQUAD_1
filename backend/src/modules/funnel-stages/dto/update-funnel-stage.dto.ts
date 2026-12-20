import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateFunnelStageDto } from './create-funnel-stage.dto';

export class UpdateFunnelStageDto extends PartialType(
  OmitType(CreateFunnelStageDto, ['key'] as const),
) {}
