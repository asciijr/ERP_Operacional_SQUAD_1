import { ArrayNotEmpty, IsArray, IsInt } from 'class-validator';

export class ReorderFunnelStagesDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  ids: number[];
}
