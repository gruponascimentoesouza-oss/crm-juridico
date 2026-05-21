import express from 'express';
import { prisma } from '../prisma.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const whereBase = req.user.role === 'ADMIN'
    ? {}
    : {
        OR: [
          { ownerId: req.user.id },
          { createdById: req.user.id },
          { pipeline: 'FUNIL_GERAL' }
        ]
      };

  const leads = await prisma.lead.findMany({
    where: {
      ...whereBase,
      contractStatus: {
        in: ['CONTRATO_FECHADO', 'CONTRATO_ASSINADO']
      }
    },
    include: {
      owner: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      documents: true
    },
    orderBy: { updatedAt: 'desc' }
  });

  res.json(leads);
});

router.patch('/:id/sign', auth, async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.id }
  });

  if (!lead) {
    return res.status(404).json({ error: 'Contrato não encontrado.' });
  }

  if (req.user.role !== 'ADMIN' && lead.ownerId !== req.user.id && lead.createdById !== req.user.id && lead.pipeline !== 'FUNIL_GERAL') {
    return res.status(403).json({ error: 'Sem acesso.' });
  }

  const updated = await prisma.lead.update({
    where: { id: req.params.id },
    data: {
      status: 'FECHADO',
      contractStatus: 'CONTRATO_ASSINADO',
      contractSignedAt: new Date()
    }
  });

  res.json(updated);
});

export default router;
