import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { DiagnosticsService } from './diagnostics.service';
import { DiagnosisResponseDto } from './dto/diagnosis-response.dto';
import { UpsertDiagnosisDto } from './dto/upsert-diagnosis.dto';

@ApiTags('diagnostics')
@Controller('leads/:leadId/diagnosis')
export class DiagnosticsController {
  constructor(private readonly diagnosticsService: DiagnosticsService) {}

  @Get()
  @ApiOperation({ summary: 'Consulta a ficha de diagnóstico SPIN de um lead (RF08)' })
  @ApiOkResponse({ type: DiagnosisResponseDto })
  @ApiBadRequestResponse({ description: 'UUID inválido' })
  @ApiNotFoundResponse({ description: 'Lead não existe ou ainda não possui ficha de diagnóstico' })
  findByLeadId(@Param('leadId', new ParseUUIDPipe({ version: '4' })) leadId: string) {
    return this.diagnosticsService.findByLeadId(leadId);
  }

  @Put()
  @ApiOperation({
    summary: 'Cria ou atualiza parcialmente a ficha de diagnóstico SPIN de um lead (RF08, RF11)',
  })
  @ApiOkResponse({ type: DiagnosisResponseDto, description: 'Ficha atualizada' })
  @ApiCreatedResponse({ type: DiagnosisResponseDto, description: 'Ficha criada' })
  @ApiBadRequestResponse({ description: 'Body ou UUID inválido, ou autor inexistente' })
  @ApiNotFoundResponse({ description: 'Lead não encontrado' })
  @ApiConflictResponse({ description: 'Ficha já concluída não pode ser alterada' })
  async upsert(
    @Param('leadId', new ParseUUIDPipe({ version: '4' })) leadId: string,
    @Body() dto: UpsertDiagnosisDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { diagnosis, created } = await this.diagnosticsService.upsert(leadId, dto);
    res.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return diagnosis;
  }

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marca a ficha de diagnóstico como completa (RF09, RN05, RN06)' })
  @ApiOkResponse({ type: DiagnosisResponseDto })
  @ApiBadRequestResponse({ description: 'UUID inválido ou campos obrigatórios ausentes' })
  @ApiNotFoundResponse({ description: 'Lead ou ficha não encontrado' })
  @ApiConflictResponse({ description: 'Ficha já concluída' })
  complete(@Param('leadId', new ParseUUIDPipe({ version: '4' })) leadId: string) {
    return this.diagnosticsService.complete(leadId);
  }
}
