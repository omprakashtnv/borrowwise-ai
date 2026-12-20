import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { BorrowingService } from '../lenders/borrowing.service';
import { PrismaService } from '../prisma/prisma.service';

function parseName(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 100) {
    throw new BadRequestException('Scenario name must be 1–100 characters');
  }
  return value.trim();
}

@Injectable()
export class ScenariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly borrowing: BorrowingService,
  ) {}

  list() {
    return this.prisma.scenario.findMany({
      select: { id: true, name: true, createdAt: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async get(id: string) {
    const scenario = await this.prisma.scenario.findUnique({ where: { id } });
    if (!scenario) throw new NotFoundException('Scenario not found');
    return scenario;
  }

  async create(body: unknown) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Scenario must be an object');
    }
    const request = body as Record<string, unknown>;
    const name = parseName(request.name);
    const { inputs, results } = await this.borrowing.calculate(request.inputs);
    return this.prisma.scenario.create({ data: {
      name,
      inputs: inputs as unknown as Prisma.InputJsonValue,
      results: results as unknown as Prisma.InputJsonValue,
    } });
  }

  async update(id: string, body: unknown) {
    await this.get(id);
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new BadRequestException('Scenario must be an object');
    }
    const request = body as Record<string, unknown>;
    const name = parseName(request.name);
    const { inputs, results } = await this.borrowing.calculate(request.inputs);
    return this.prisma.scenario.update({ where: { id }, data: {
      name,
      inputs: inputs as unknown as Prisma.InputJsonValue,
      results: results as unknown as Prisma.InputJsonValue,
    } });
  }
}
