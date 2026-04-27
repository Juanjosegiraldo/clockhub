import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken } from '../../schedules/route';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = verifyToken(request);
  if (!admin) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  if (admin.role !== 'ADMIN') return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 });

  try {
    const { id } = await params;
    const body = await request.json();
    const { role, status } = body;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { 
        ...(role && { role }),
        ...(status && { status }) 
      }
    });

    return NextResponse.json({ message: 'Usuario actualizado', user: updatedUser });
  } catch (error) {
    console.error("Error PATCH:", error);
    return NextResponse.json({ error: 'Error al actualizar usuario' }, { status: 500 });
  }
}
