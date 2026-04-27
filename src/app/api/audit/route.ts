import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value;
    if (!token) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    const decoded = jwt.verify(token, secret) as { id: string, role: string };

    // RBAC: only ADMIN or MANAGER can access audit logs
    if (decoded.role !== 'ADMIN' && decoded.role !== 'MANAGER') {
      return NextResponse.json({ error: 'No tienes permisos de auditoría' }, { status: 403 });
    }

    const logs = await prisma.auditLog.findMany({
      include: {
        user: { select: { name: true, role: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 50 // Return the latest 50 records
    });

    return NextResponse.json(logs, { status: 200 });
  } catch {
    return NextResponse.json({ error: 'Error al obtener auditoría' }, { status: 500 });
  }
}
