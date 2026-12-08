import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ContractsService } from './contracts.service';
import { ContractResponseDto, ContractsPageResponseDto } from './dto/contract-response.dto';
import { CreateContractDto } from './dto/create-contract.dto';
import { ListContractsQueryDto } from './dto/list-contracts-query.dto';
import { UpdateContractDto } from './dto/update-contract.dto';

@ApiTags('contracts')
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Post()
  @ApiOperation({ summary: 'Cadastra o contrato de um lead em DRAFT (RF12, RF13)' })
  @ApiCreatedResponse({ type: ContractResponseDto })
  @ApiBadRequestResponse({ description: 'Body inválido ou lead inexistente' })
  @ApiConflictResponse({ description: 'O lead já possui contrato' })
  create(@Body() dto: CreateContractDto) {
    return this.contractsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista contratos paginados, mais recentes primeiro' })
  @ApiOkResponse({ type: ContractsPageResponseDto })
  @ApiBadRequestResponse({ description: 'Query inválida' })
  findAll(@Query() query: ListContractsQueryDto) {
    return this.contractsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Consulta um contrato por ID' })
  @ApiOkResponse({ type: ContractResponseDto })
  @ApiBadRequestResponse({ description: 'UUID inválido' })
  @ApiNotFoundResponse({ description: 'Contrato não encontrado' })
  findById(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.contractsService.findById(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Altera valor e/ou link do Drive de um contrato em DRAFT (RN14)' })
  @ApiOkResponse({ type: ContractResponseDto })
  @ApiBadRequestResponse({ description: 'Body ou UUID inválido' })
  @ApiNotFoundResponse({ description: 'Contrato não encontrado' })
  @ApiConflictResponse({ description: 'Contrato finalizado não pode ser alterado' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateContractDto,
  ) {
    return this.contractsService.update(id, dto);
  }
}
