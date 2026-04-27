import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // Ensure Prisma import path is correct

export async function POST(request: NextRequest) {
  try {
    // 1) Read refresh token to revoke it in DB
    const refreshToken = request.cookies.get('refresh_token')?.value;

    if (refreshToken) {
      // Revoke token from database
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken },
      });
    }

    const response = NextResponse.json(
      { message: 'Sesión cerrada exitosamente' }, 
      { status: 200 }
    );

    // 2) Clear auth cookies
    response.cookies.delete('auth_token');
    response.cookies.delete('refresh_token');

    // Note: delete() sets maxAge=0 and clears value internally
    
    return response;
  } catch (error) {
    console.error('Error cerrando sesión:', error);
    return NextResponse.json(
      { error: 'Error al cerrar sesión' }, 
      { status: 500 }
    );
  }
}
