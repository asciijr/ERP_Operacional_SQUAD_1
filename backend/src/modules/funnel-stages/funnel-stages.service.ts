import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../shared/database/prisma.service';
import { CreateFunnelStageDto } from './dto/create-funnel-stage.dto';
import { UpdateFunnelStageDto } from './dto/update-funnel-stage.dto';

@Injectable()
export class FunnelStagesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.funnelStage.findMany({ orderBy: { position: 'asc' } });
  }

  async findOne(id: string) {
    const stage = await this.prisma.funnelStage.findUnique({ where: { id } });
    if (!stage) throw new NotFoundException('Funnel stage not found');
    return stage;
  }

  async create(dto: CreateFunnelStageDto) {
    const sameKey = await this.prisma.funnelStage.findFirst({
      where: { key: dto.key },
    });
    if (sameKey) {
      throw new ConflictException('A stage with this key already exists');
    }

    const { _max } = await this.prisma.funnelStage.aggregate({
      _max: { position: true },
    });

    return this.prisma.funnelStage.create({
      data: {
        name: dto.name,
        key: dto.key,
        position: (_max.position ?? 0) + 1,
      },
    });
  }

  async update(id: string, dto: UpdateFunnelStageDto) {
    await this.findOne(id);
    return this.prisma.funnelStage.update({
      where: { id },
      data: { name: dto.name },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    try {
      await this.prisma.funnelStage.delete({ where: { id } });
    } catch (error) {
      // P2003: ainda existem registros (ex.: leads) apontando para esta etapa
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new ConflictException('This stage is in use and cannot be deleted');
      }
      throw error;
    }
  }

  async reorder(ids: string[]) {
    const stages = await this.prisma.funnelStage.findMany({
      select: { id: true },
    });

    const existing = stages.map((s) => s.id).sort();
    const received = [...ids].sort();
    const isValid =
      existing.length === received.length &&
      existing.every((value, index) => value === received[index]);

    if (!isValid) {
      throw new BadRequestException('The list must contain exactly all stages, with no duplicates');
    }

    // Duas fases (primeiro valores negativos) para n�o colidir caso
    // "position" tenha constraint de unicidade.
    await this.prisma.$transaction([
      ...ids.map((id, index) =>
        this.prisma.funnelStage.update({
          where: { id },
          data: { position: -(index + 1) },
        }),
      ),
      ...ids.map((id, index) =>
        this.prisma.funnelStage.update({
          where: { id },
          data: { position: index + 1 },
        }),
      ),
    ]);

    return this.findAll();
  }
}
