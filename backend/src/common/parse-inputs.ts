import { BadRequestException } from '@nestjs/common';
import { validateInputs } from '../calculator/calculator';
import type { ScenarioInputs } from '../calculator/calculator';

export function parseInputs(value: unknown): ScenarioInputs {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException('Inputs must be an object');
  }
  const input = value as ScenarioInputs;
  try {
    validateInputs(input);
  } catch (error) {
    throw new BadRequestException(error instanceof Error ? error.message : 'Invalid inputs');
  }
  return input;
}
