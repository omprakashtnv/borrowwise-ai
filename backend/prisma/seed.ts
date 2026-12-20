import { PrismaClient } from '@prisma/client';
import { initialLenderRules } from '../src/calculator/lender-rules';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  for (const lender of initialLenderRules) {
    await prisma.lender.upsert({
      where: { id: lender.id },
      update: {},
      create: lender,
    });
  }
  console.log(`Seeded ${initialLenderRules.length} lenders`);
}

main()
  .catch((error) => {
    console.error('Lender seed failed:', error instanceof Error ? error.message : 'Unknown error');
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
