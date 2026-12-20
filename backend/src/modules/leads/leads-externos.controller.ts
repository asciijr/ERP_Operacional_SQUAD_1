import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { CreateLeadExternoDto } from './dto/create-lead-externo.dto';
import { ApiKeyGuard } from './guards/api-key.guard';
import { LeadsService } from './leads.service';

@Controller('leads/externos')
@UseGuards(ApiKeyGuard)
export class LeadsExternosController {
  constructor(private readonly leadsService: LeadsService) {}

  @Post()
  @HttpCode(201)
  criar(@Body() dto: CreateLeadExternoDto) {
    return this.leadsService.criarExterno(dto);
  }
}
