import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

// Reuse auth validation helper
const verifyToken = (request: NextRequest) => {
  const token = request.cookies.get('auth_token')?.value;
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    return jwt.verify(token, secret) as { id: string, role: string };
  } catch {
    return null;
  }
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = verifyToken(request);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    const resolvedParams = await params;
    const scheduleId = resolvedParams.id;
    const body = await request.json();
    
    // Read update payload from client
    const { title, description, startTime, endTime, status } = body;

    // 1) Ensure schedule exists
    const existingSchedule = await prisma.schedule.findUnique({
      where: { id: scheduleId }
    });

    if (!existingSchedule) {
      return NextResponse.json({ error: 'Horario no encontrado' }, { status: 404 });
    }

    // RBAC: employees can edit/cancel only their own schedules
    if (user.role === 'EMPLOYEE' && existingSchedule.userId !== user.id) {
      return NextResponse.json({ error: 'No tienes permiso para modificar este horario' }, { status: 403 });
    }

    // 2) Apply update (or soft delete when status is CANCELLED)
    const updatedSchedule = await prisma.schedule.update({
      where: { id: scheduleId },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(startTime && { startTime: new Date(startTime) }),
        ...(endTime && { endTime: new Date(endTime) }),
        ...(status && { status }) // Soft delete happens when status is CANCELLED
      }
    });

    // 3) Persist audit trail
    const actionType = status === 'CANCELLED' ? 'CANCEL_SCHEDULE' : 'UPDATE_SCHEDULE';
    
    await prisma.auditLog.create({
      data: {
        action: actionType,
        entity: 'Schedule',
        entityId: scheduleId,
        details: JSON.stringify({ antes: existingSchedule, despues: updatedSchedule }),
        userId: user.id,
      }
    });

    return NextResponse.json(updatedSchedule, { status: 200 });

  } catch (error) {
    console.error('Error PATCH schedule:', error);
    return NextResponse.json({ error: 'Error al actualizar el horario' }, { status: 500 });
  }
}