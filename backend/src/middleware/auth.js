import jwt from 'jsonwebtoken';
import { prisma } from '../prisma.js';

export async function auth(req, res, next) {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token não informado.' });
    }

    const token = header.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true, active: true }
    });

    if (!user || !user.active) {
      return res.status(401).json({ error: 'Usuário inválido.' });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Sessão inválida.' });
  }
}

export function adminOnly(req, res, next) {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Apenas administradores.' });
  }

  next();
}
