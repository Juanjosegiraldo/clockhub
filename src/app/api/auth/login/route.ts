import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';


export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: 'Faltan credenciales' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return NextResponse.json({ error: 'Credenciales inválidas' }, { status: 401 });
    }

    // --- TOKEN GENERATION ---
    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    
    // 1) Access token (short-lived)
    const accessToken = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      secret,
      { expiresIn: '15m' } 
    );

    // 2) Refresh token (long-lived, persisted in DB)
    const refreshTokenValue = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.refreshToken.create({
      data: {
        token: refreshTokenValue,
        userId: user.id,
        expiresAt,
      }
    });

    // --- RESPONSE PREPARATION ---
    // Lint-safe way to remove password from response object
    const userWithoutPassword: Partial<typeof user> = { ...user };

    delete userWithoutPassword.password;

    const response = NextResponse.json({ 
      message: 'Login exitoso', 
      user: userWithoutPassword 
    }, { status: 200 });

    // --- COOKIE CONFIGURATION ---
    
    // Cookie 1: access token
    response.cookies.set({
      name: 'auth_token',
      value: accessToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60, // 15 minutes in seconds
    });

    // Cookie 2: refresh token
    response.cookies.set({
      name: 'refresh_token',
      value: refreshTokenValue,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days in seconds
    });

    return response;

  } catch (error) {
    console.error('Error en el login:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}
