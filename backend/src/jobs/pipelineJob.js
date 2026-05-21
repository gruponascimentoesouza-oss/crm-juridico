import cron from 'node-cron';
import { prisma } from '../prisma.js';

export async function updateExpiredLeads() {
  const now = new Date();

  await prisma.lead.updateMany({
    where: {
      pipeline: 'CARTEIRA',
      status: {
        notIn: ['FECHADO', 'PERDIDO']
      },
      deadlineAt: {
        lt: now
      }
    },
    data: {
      pipeline: 'FUNIL_GERAL',
      movedToGeneralAt: now
    }
  });
}

export function startPipelineJob() {
  cron.schedule('0 7 * * *', async () => {
    console.log('Executando esteira automática de leads...');
    await updateExpiredLeads();
  });
}
