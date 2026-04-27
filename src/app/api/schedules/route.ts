import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import jwt from 'jsonwebtoken';

// Helper to validate request actor from auth token
export const verifyToken = (request: NextRequest) => {
  const token = request.cookies.get('auth_token')?.value;
  if (!token) return null;
  try {
    const secret = process.env.JWT_SECRET || 'secret_de_respaldo';
    return jwt.verify(token, secret) as { id: string, role: string };
  } catch {
    return null;
  }
};

// ==========================================
// GET: FETCH SCHEDULES
// ==========================================
export async function GET(request: NextRequest) {
  try {
    const user = verifyToken(request);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    // RBAC: EMPLOYEE sees only owned schedules; ADMIN/MANAGER can see all
    const whereClause = user.role === 'EMPLOYEE' ? { userId: user.id } : {};

    const schedules = await prisma.schedule.findMany({
      where: {
        ...whereClause,
        status: { not: 'CANCELLED' } // Soft delete: hide cancelled records
      },
      include: {
        user: { select: { name: true, email: true } } // Include schedule owner info
      },
      orderBy: { startTime: 'asc' } // Sort chronologically
    });

    return NextResponse.json(schedules, { status: 200 });
  } catch (error) {
    console.error('Error GET schedules:', error);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}

// ==========================================
// POST: CREATE A NEW SCHEDULE
// ==========================================
export async function POST(request: NextRequest) {
  try {
    const user = verifyToken(request);
    if (!user) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

    // --- RBAC validation ---
    // EMPLOYEE cannot create schedules (403)
    if (user.role === 'EMPLOYEE') {
      return NextResponse.json(
        { error: 'Tu rol no tiene permisos para crear horarios.' },
        { status: 403 }
      );
    }
    // -------------------------------------------------

    const body = await request.json();
    const { title, description, startTime, endTime, assignedUserId } = body;

    if (assignedUserId) {
      const userExists = await prisma.user.findUnique({ where: { id: assignedUserId } });
      if (!userExists) {
        return NextResponse.json({ error: 'El usuario asignado no existe' }, { status: 404 });
      }
    }

    // Required field validation
    if (!title || !startTime || !endTime) {
      return NextResponse.json({ error: 'Faltan campos obligatorios' }, { status: 400 });
    }

    // For ADMIN/MANAGER, resolve target assignee
    // Use assignedUserId when provided, fallback to current user
    const targetUserId = assignedUserId || user.id;

    // 1) Create schedule
    const newSchedule = await prisma.schedule.create({
      data: {
        title,
        description,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        userId: targetUserId,
      }
    });

    // 2) Create audit log entry
    await prisma.auditLog.create({
      data: {
        action: 'CREATE_SCHEDULE',
        entity: 'Schedule',
        entityId: newSchedule.id,
        details: JSON.stringify(newSchedule),
        userId: user.id,
      }
    });

    return NextResponse.json(newSchedule, { status: 201 });
  } catch (error) {
    console.error('Error POST schedule:', error);
    return NextResponse.json({ error: 'Error al crear el horario' }, { status: 500 });
  }
}

// ==========================================
// PATCH: CANCEL OR EDIT A SCHEDULE
// ==========================================
export async function PATCH(request: NextRequest) {
  try {
    const user = verifyToken(request);
    if (!user || (user.role !== 'ADMIN' && user.role !== 'MANAGER')) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
    }

    const body = await request.json();
    // 1) Extract all supported update fields
    const { id, title, description, startTime, endTime, status, userId: assignedUserId } = body;

    if (!id) return NextResponse.json({ error: 'ID requerido' }, { status: 400 });

    // 2) Update schedule fields
    const updatedSchedule = await prisma.schedule.update({
      where: { id },
      data: { 
        title, 
        description,
        // Convert to Date only when field exists in payload
        ...(startTime && { startTime: new Date(startTime) }),
        ...(endTime && { endTime: new Date(endTime) }),
        status,
        userId: assignedUserId // Enables schedule reassignment
      }
    });

    // 3) Save final state in audit log
    await prisma.auditLog.create({
      data: {
        action: status === 'CANCELLED' ? 'CANCEL_SCHEDULE' : 'UPDATE_SCHEDULE',
        entity: 'Schedule',
        entityId: updatedSchedule.id,
        details: JSON.stringify(updatedSchedule), // Store full updated object
        userId: user.id,
      }
    });

    return NextResponse.json(updatedSchedule);
  } catch (error) {
    console.error('Error PATCH schedule:', error);
    return NextResponse.json({ error: 'Error al actualizar' }, { status: 500 });
  }
}
