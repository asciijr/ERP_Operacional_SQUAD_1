import { ArrayNotEmpty, IsArray, IsString } from 'class-validator';

export class ReorderFunnelStagesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  ids: string[];
}
