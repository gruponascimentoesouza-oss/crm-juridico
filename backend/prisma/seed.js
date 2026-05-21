import { PrismaClient, Role, LeadStatus, ContractStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  const adminPass = await bcrypt.hash('123456', 10);
  const sellerPass = await bcrypt.hash('123456', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@escritorio.com' },
    update: {},
    create: {
      name: 'Administrador',
      email: 'admin@escritorio.com',
      password: adminPass,
      role: Role.ADMIN
    }
  });

  const seller = await prisma.user.upsert({
    where: { email: 'vendedor@escritorio.com' },
    update: {},
    create: {
      name: 'Vendedor Teste',
      email: 'vendedor@escritorio.com',
      password: sellerPass,
      role: Role.COLABORADOR
    }
  });

  const now = new Date();

  await prisma.lead.create({
    data: {
      name: 'João Almeida',
      phone: '(11) 99999-1111',
      document: '000.000.000-00',
      origin: 'WhatsApp',
      caseType: 'Busca e Apreensão',
      status: LeadStatus.PROPOSTA_ENVIADA,
      value: 42000,
      payment: '6x no boleto',
      notes: 'Lead teste já vencido para aparecer no funil geral.',
      ownerId: seller.id,
      createdById: seller.id,
      createdAt: addDays(now, -6),
      deadlineAt: addDays(now, -2)
    }
  });

  await prisma.lead.create({
    data: {
      name: 'Maria Souza',
      phone: '(21) 98888-2222',
      origin: 'Indicação',
      caseType: 'Renegociação Bancária',
      status: LeadStatus.FECHADO,
      value: 18000,
      payment: 'Entrada + parcelas',
      notes: 'Lead fechado para testar contratos.',
      ownerId: admin.id,
      createdById: admin.id,
      deadlineAt: addDays(now, 4),
      contractStatus: ContractStatus.CONTRATO_FECHADO
    }
  });

  console.log('Seed concluído.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
