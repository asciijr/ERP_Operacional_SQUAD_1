import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateLeadDto } from './dto/create-lead.dto';
import { ListLeadsQueryDto } from './dto/list-leads-query.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { LeadsService } from './leads.service';

@ApiTags('leads')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get('stages')
  @ApiOperation({ summary: 'Lista as etapas do funil ordenadas por posição' })
  listStages() {
    return this.leadsService.listFunnelStages();
  }

  // TODO(DP12): Substituir o header provisório x-user-role e o createdById do payload
  // pelo contexto real do usuário autenticado e pela matriz de permissões definitiva.
  @Post()
  @ApiOperation({ summary: 'Cadastra um novo lead na primeira etapa do funil (RF01-RF03, RN01)' })
  @ApiHeader({
    name: 'x-user-role',
    description: 'Perfil provisório do usuário autenticado (MARKETING ou COMERCIAL)',
    required: true,
  })
  create(@Body() dto: CreateLeadDto, @Headers('x-user-role') userRole?: string) {
    return this.leadsService.create(dto, userRole);
  }

  @Get()
  @ApiOperation({ summary: 'Lista leads com filtro opcional por etapa do funil' })
  findAll(@Query() query: ListLeadsQueryDto) {
    return this.leadsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulta os detalhes de um lead por ID' })
  findOne(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.leadsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Complementa ou atualiza os dados de um lead existente' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return this.leadsService.update(id, dto);
  }
}
