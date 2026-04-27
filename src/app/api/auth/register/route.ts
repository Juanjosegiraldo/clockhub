import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';

export async function POST(request: NextRequest) {
    try {
        const { name, email, password, role } = await request.json();

        // 1) Basic input validation
        if (!name || !email || !password) {
            return NextResponse.json({ error: 'Todos los campos son obligatorios' }, { status: 400 });
        }

        // 2) Check if email already exists
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return NextResponse.json({ error: 'El correo ya está registrado' }, { status: 400 });
        }

        // 3) Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // 4) Create user (force EMPLOYEE for security, even if frontend sends another role)
        const safeRole = role === 'EMPLOYEE' ? 'EMPLOYEE' : 'EMPLOYEE';

        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: safeRole,
                status: 'ACTIVE' // Default account status
            }
        });

        return NextResponse.json(
            { message: 'Usuario registrado exitosamente', id: newUser.id },
            { status: 201 }
        );

    } catch (error) {
        console.error("Error en registro:", error);
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}
