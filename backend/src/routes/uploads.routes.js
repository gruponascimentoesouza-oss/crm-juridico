import express from 'express';
import multer from 'multer';
import path from 'path';
import { prisma } from '../prisma.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

router.post('/lead/:leadId', auth, upload.single('file'), async (req, res) => {
  const lead = await prisma.lead.findUnique({
    where: { id: req.params.leadId }
  });

  if (!lead) {
    return res.status(404).json({ error: 'Lead não encontrado.' });
  }

  if (req.user.role !== 'ADMIN' && lead.ownerId !== req.user.id && lead.createdById !== req.user.id && lead.pipeline !== 'FUNIL_GERAL') {
    return res.status(403).json({ error: 'Sem acesso.' });
  }

  const doc = await prisma.document.create({
    data: {
      leadId: lead.id,
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      type: req.body.type || 'DOCUMENTO'
    }
  });

  if (req.body.type === 'CONTRATO_ASSINADO') {
    await prisma.lead.update({
      where: { id: lead.id },
      data: {
        status: 'FECHADO',
        contractStatus: 'CONTRATO_ASSINADO',
        contractSignedAt: new Date()
      }
    });
  }

  res.status(201).json(doc);
});

export default router;
