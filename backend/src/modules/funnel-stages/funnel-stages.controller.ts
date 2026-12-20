import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { FunnelStagesService } from './funnel-stages.service';
import { CreateFunnelStageDto } from './dto/create-funnel-stage.dto';
import { UpdateFunnelStageDto } from './dto/update-funnel-stage.dto';
import { ReorderFunnelStagesDto } from './dto/reorder-funnel-stages.dto';

@Controller('funnel/stages')
export class FunnelStagesController {
  constructor(private readonly service: FunnelStagesService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  // Precisa vir antes de ':id' para "reorder" n�o ser lido como id
  @Patch('reorder')
  reorder(@Body() dto: ReorderFunnelStagesDto) {
    return this.service.reorder(dto.ids);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateFunnelStageDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateFunnelStageDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
