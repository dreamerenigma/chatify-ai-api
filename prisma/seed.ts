import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main(): Promise<void> {
  await prisma.aIAssistant.upsert({
    where: { id: 'chatify-ai-default' },
    update: {},
    create: {
      id: 'chatify-ai-default',
      name: 'Chatify AI',
      description: 'Ваш универсальный AI-помощник для общения, работы и творчества.',
      shortDescription: 'Универсальный AI-помощник',
      avatar: '',
      type: 'GENERAL',
      category: 'general',
      welcomeMessage: 'Привет! Чем могу помочь?',
      isEnabled: true,
      isFeatured: true,
      isPremium: false,
      modelId: 'qwen3:8b',
      capabilities: [],
      sortOrder: 0,
    },
  });

  console.log('[SEED] Chatify AI assistant initialized');
}

main()
  .catch((error: unknown) => {
    console.error('[SEED] Failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
