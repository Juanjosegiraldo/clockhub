import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Ensure this import path is correct
import jwt from 'jsonwebtoken';

export async function POST(request: NextRequest) {
  try {
    // 1) Read refresh token from cookies
    const refreshToken = request.cookies.get('refresh_token')?.value;

    if (!refreshToken) {
      return NextResponse.json({ error: 'No hay token de renovación' }, { status: 401 });
    }

    // 2) Find token in database
    const savedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true }, // Include related user
    });

    // 3) Security validation
    if (!savedToken || savedToken.expiresAt < new Date()) {
      // If token is missing/expired in DB, clear session cookies
      const response = NextResponse.json({ error: 'Sesión expirada' }, { status: 401 });
      response.cookies.delete('auth_token');
      response.cookies.delete('refresh_token');
      return response;
    }

    // 4) Create a new short-lived access token
    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    const newAccessToken = jwt.sign(
      { id: savedToken.user.id, role: savedToken.user.role, email: savedToken.user.email },
      secret,
      { expiresIn: '15m' }
    );

    const response = NextResponse.json({ success: true });

    // 5) Update only access-token cookie
    response.cookies.set({
      name: 'auth_token',
      value: newAccessToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60, // 15 minutes
    });

    return response;

  } catch (error) {
    console.error('Error en refresh token:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
