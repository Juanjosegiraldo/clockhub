import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { verifyToken } from '../schedules/route'; // Consider moving verifyToken to @/lib/auth

// --- LIST USERS ---
export async function GET(request: NextRequest) {
  const user = verifyToken(request);
  if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 });

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, status: true },
    orderBy: { createdAt: 'desc' }
  });
  return NextResponse.json(users);
}

// --- CREATE USER ---
export async function POST(request: NextRequest) {
  const admin = verifyToken(request);
  if (!admin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (admin.role !== 'ADMIN') return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 });

  try {
    const { name, email, password, role } = await request.json();

    // 1) Check if email already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return NextResponse.json({ error: 'El correo ya está registrado' }, { status: 400 });

    // 2) Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: { name, email, password: hashedPassword, role }
    });

    return NextResponse.json({ message: 'Usuario creado', id: newUser.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Error al crear usuario' }, { status: 500 });
  }
}

