import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../shared/database/prisma.service';
import { CreateFunnelStageDto } from './dto/create-funnel-stage.dto';
import { UpdateFunnelStageDto } from './dto/update-funnel-stage.dto';

@Injectable()
export class FunnelStagesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(includeInactive = false) {
    return this.prisma.funnelStage.findMany({
      where: includeInactive ? undefined : { active: true },
      orderBy: { order: 'asc' },
    });
  }

  async findOne(id: number) {
    const stage = await this.prisma.funnelStage.findUnique({ where: { id } });
    if (!stage) throw new NotFoundException('Funnel stage not found');
    return stage;
  }

  async create(dto: CreateFunnelStageDto) {
    await this.ensureUniqueName(dto.name);

    const { _max } = await this.prisma.funnelStage.aggregate({
      _max: { order: true },
    });

    return this.prisma.funnelStage.create({
      data: { ...dto, order: (_max.order ?? 0) + 1 },
    });
  }

  async update(id: number, dto: UpdateFunnelStageDto) {
    await this.findOne(id);
    if (dto.name) await this.ensureUniqueName(dto.name, id);

    return this.prisma.funnelStage.update({ where: { id }, data: dto });
  }

  async deactivate(id: number) {
    await this.findOne(id);
    await this.prisma.funnelStage.update({
      where: { id },
      data: { active: false },
    });
  }

  async reorder(ids: number[]) {
    const activeStages = await this.prisma.funnelStage.findMany({
      where: { active: true },
      select: { id: true },
    });

    const activeIds = activeStages.map((s) => s.id).sort((a, b) => a - b);
    const receivedIds = [...ids].sort((a, b) => a - b);

    const isValid =
      activeIds.length === receivedIds.length &&
      activeIds.every((value, index) => value === receivedIds[index]);

    if (!isValid) {
      throw new BadRequestException(
        'The list must contain exactly all active stages, with no duplicates',
      );
    }

    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.funnelStage.update({
          where: { id },
          data: { order: index + 1 },
        }),
      ),
    );

    return this.findAll();
  }

  private async ensureUniqueName(name: string, ignoreId?: number) {
    const existing = await this.prisma.funnelStage.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        active: true,
        ...(ignoreId ? { NOT: { id: ignoreId } } : {}),
      },
    });

    if (existing) {
      throw new ConflictException('An active stage with this name already exists');
    }
  }
}
