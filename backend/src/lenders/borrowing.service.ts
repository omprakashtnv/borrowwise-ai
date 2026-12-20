import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { calculateBorrowing } from '../calculator/calculator';
import type { BorrowingResult, LenderRules, ScenarioInputs } from '../calculator/calculator';
import { PrismaService } from '../prisma/prisma.service';
import { parseInputs } from '../common/parse-inputs';

type EditableLenderRules = Pick<LenderRules,
  'annualInterestRatePercent' | 'assessmentBufferPercent' | 'rentalIncomeShare'
  | 'monthlyCardCommitmentShare' | 'minimumSingleExpenses' | 'minimumCoupleExpenses'
  | 'minimumPerDependant' | 'maximumDti'>;

function parseLenderRuleValues(raw: Record<string, unknown>): EditableLenderRules {
  const fields = [
    'annualInterestRatePercent', 'assessmentBufferPercent', 'rentalIncomeShare',
    'monthlyCardCommitmentShare', 'minimumSingleExpenses', 'minimumCoupleExpenses',
    'minimumPerDependant', 'maximumDti',
  ] as const;
  const rules: Record<(typeof fields)[number], number> = {} as Record<(typeof fields)[number], number>;
  for (const field of fields) {
    const number = raw[field];
    if (typeof number !== 'number' || !Number.isFinite(number)) {
      throw new BadRequestException(`${field} must be a finite number`);
    }
    rules[field] = number;
  }
  if (rules.annualInterestRatePercent <= 0 || rules.annualInterestRatePercent > 100
    || rules.assessmentBufferPercent < 0 || rules.assessmentBufferPercent > 50
    || rules.rentalIncomeShare < 0 || rules.rentalIncomeShare > 1
    || rules.monthlyCardCommitmentShare < 0 || rules.monthlyCardCommitmentShare > 1
    || rules.minimumSingleExpenses < 0 || rules.minimumSingleExpenses > 100_000
    || rules.minimumCoupleExpenses < 0 || rules.minimumCoupleExpenses > 100_000
    || rules.minimumPerDependant < 0 || rules.minimumPerDependant > 100_000
    || rules.maximumDti <= 0 || rules.maximumDti > 100) {
    throw new BadRequestException('Lender rule values are outside the supported ranges');
  }
  return rules;
}

@Injectable()
export class BorrowingService {
  constructor(private readonly prisma: PrismaService) {}

  async lenders() {
    return this.prisma.lender.findMany({ orderBy: { id: 'asc' } });
  }

  async createLender(value: unknown) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new BadRequestException('Lender details must be an object');
    }
    const raw = value as Record<string, unknown>;
    const id = typeof raw.id === 'string' ? raw.id.trim().toLowerCase() : '';
    const name = typeof raw.name === 'string' ? raw.name.trim() : '';
    if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id)) {
      throw new BadRequestException('Lender id must be 1-32 lowercase letters, numbers, hyphens, or underscores');
    }
    if (!name || name.length > 80) throw new BadRequestException('Lender name must be 1-80 characters');
    const rules = parseLenderRuleValues(raw);
    try {
      return await this.prisma.lender.create({ data: { id, name, ...rules } });
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
        throw new BadRequestException('A lender with this id already exists');
      }
      throw error;
    }
  }

  async updateLenderRules(id: string, value: unknown) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new BadRequestException('Lender rules must be an object');
    }
    const raw = value as Record<string, unknown>;
    const rules = parseLenderRuleValues(raw);
    try {
      return await this.prisma.lender.update({ where: { id }, data: rules });
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
        throw new NotFoundException('Lender was not found');
      }
      throw error;
    }
  }

  async calculate(value: unknown): Promise<{ inputs: ScenarioInputs; results: BorrowingResult[] }> {
    const inputs = parseInputs(value);
    const lenders = await this.lenders();
    if (lenders.length === 0) throw new ServiceUnavailableException('Lender rules are not available');
    const results = lenders.map((lender: LenderRules) => calculateBorrowing(inputs, lender));
    return { inputs, results };
  }
}
