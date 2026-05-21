import express from 'express';
import { prisma } from '../prisma.js';
import { auth } from '../middleware/auth.js';
import { updateExpiredLeads } from '../jobs/pipelineJob.js';

const router = express.Router();

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function canAccessLead(user, lead) {
  if (user.role === 'ADMIN') return true;
  if (lead.pipeline === 'FUNIL_GERAL') return true;
  if (lead.ownerId === user.id || lead.createdById === user.id) return true;
  return false;
}

router.get('/', auth, async (req, res) => {
  await updateExpiredLeads();

  const { scope = 'mine' } = req.query;

  let where = {};

  if (req.user.role !== 'ADMIN') {
    if (scope === 'general') {
      where = { pipeline: 'FUNIL_GERAL' };
    } else {
      where = {
        pipeline: 'CARTEIRA',
        OR: [
          { ownerId: req.user.id },
          { createdById: req.user.id }
        ]
      };
    }
  } else {
    if (scope === 'general') where = { pipeline: 'FUNIL_GERAL' };
    if (scope === 'mine') where = { pipeline: 'CARTEIRA' };
  }

  const leads = await prisma.lead.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      documents: true
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json(leads);
});

router.get('/all-visible', auth, async (req, res) => {
  await updateExpiredLeads();

  const where = req.user.role === 'ADMIN'
    ? {}
    : {
        OR: [
          { pipeline: 'FUNIL_GERAL' },
          { ownerId: req.user.id },
          { createdById: req.user.id }
        ]
      };

  const leads = await prisma.lead.findMany({
    where,
    include: {
      owner: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      documents: true
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json(leads);
});

router.post('/', auth, async (req, res) => {
  const {
    name,
    phone,
    document,
    origin,
    city,
    caseType,
    status,
    value,
    payment,
    notes
  } = req.body;

  if (!name || !phone || !caseType) {
    return res.status(400).json({ error: 'Nome, telefone e tipo de caso são obrigatórios.' });
  }

  const now = new Date();

  const lead = await prisma.lead.create({
    data: {
      name,
      phone,
      document,
      origin,
      city,
      caseType,
      status: status || 'NOVO_LEAD',
      value: value ? Number(value) : null,
      payment,
      notes,
      ownerId: req.user.id,
      createdById: req.user.id,
      deadlineAt: addDays(now, 4),
      contractStatus: status === 'FECHADO' ? 'CONTRATO_FECHADO' : 'SEM_CONTRATO'
    }
  });

  res.status(201).json(lead);
});

router.put('/:id', auth, async (req, res) => {
  const existing = await prisma.lead.findUnique({
    where: { id: req.params.id }
  });

  if (!existing || !canAccessLead(req.user, existing)) {
    return res.status(404).json({ error: 'Lead não encontrado ou sem acesso.' });
  }

  const data = { ...req.body };

  if (data.value !== undefined && data.value !== null && data.value !== '') {
    data.value = Number(data.value);
  }

  if (data.status === 'FECHADO' && (!existing.contractStatus || existing.contractStatus === 'SEM_CONTRATO')) {
    data.contractStatus = 'CONTRATO_FECHADO';
  }

  if (data.contractStatus === 'CONTRATO_ASSINADO') {
    data.status = 'FECHADO';
    data.contractSignedAt = data.contractSignedAt ? new Date(data.contractSignedAt) : new Date();
  }

  const updated = await prisma.lead.update({
    where: { id: req.params.id },
    data
  });

  res.json(updated);
});

router.delete('/:id', auth, async (req, res) => {
  const existing = await prisma.lead.findUnique({
    where: { id: req.params.id }
  });

  if (!existing || !canAccessLead(req.user, existing)) {
    return res.status(404).json({ error: 'Lead não encontrado ou sem acesso.' });
  }

  await prisma.lead.delete({ where: { id: req.params.id } });

  res.status(204).send();
});

export default router;
