import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, adminOnly, async (req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true,
      createdAt: true
    }
  });

  res.json(users);
});

router.post('/', auth, adminOnly, async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nome, e-mail e senha são obrigatórios.' });
  }

  const exists = await prisma.user.findUnique({ where: { email } });

  if (exists) {
    return res.status(400).json({ error: 'Já existe usuário com esse e-mail.' });
  }

  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hash,
      role: role === 'ADMIN' ? 'ADMIN' : 'COLABORADOR'
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      active: true
    }
  });

  res.status(201).json(user);
});

export default router;
