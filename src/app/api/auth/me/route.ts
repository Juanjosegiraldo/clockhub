import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    // 1) Read token cookie from request
    const token = request.cookies.get('auth_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'No hay sesión activa' }, { status: 401 });
    }

    // 2) Verify JWT signature
    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    const decoded = jwt.verify(token, secret) as { id: string };

    // 3) Load user by token id
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      // Security: do not select password
      select: { 
        id: true, 
        email: true, 
        name: true, 
        role: true, 
        status: true 
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    // 4) Return sanitized user payload
    return NextResponse.json({ user }, { status: 200 });

  } catch (error) {
    console.error('Error verificando el token:', error);
    // Expired or invalid token
    return NextResponse.json({ error: 'Token inválido o expirado' }, { status: 401 });
  }
}
