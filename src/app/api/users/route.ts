import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, isSuperAdmin, isCenterAdmin } from '@/lib/auth-utils';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.CENTER_ADMIN) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์เข้าถึงหน้านี้' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';

    const where: any = {};

    // Multi-branch scope
    if (isSuperAdmin(user)) {
      const centerId = searchParams.get('serviceCenterId');
      if (centerId) {
        where.serviceCenterId = centerId;
      }
    } else {
      // CENTER_ADMIN sees only their branch
      where.serviceCenterId = user.serviceCenterId;
    }

    if (role) {
      where.role = role as Role;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const usersList = await db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        serviceCenterId: true,
        active: true,
        createdAt: true,
        serviceCenter: {
          select: {
            name: true,
            code: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(usersList);
  } catch (error: any) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    // Role-based auth
    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.CENTER_ADMIN) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์ทำรายการนี้' }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, password, role, serviceCenterId, active } = body;

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }

    // Email duplication check
    const existing = await db.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (existing) {
      return NextResponse.json({ error: 'อีเมลนี้ถูกใช้งานแล้วในระบบ' }, { status: 400 });
    }

    let targetCenterId: string | null = null;
    let targetRole: Role = role as Role;

    if (isSuperAdmin(user)) {
      targetCenterId = serviceCenterId || null;
    } else {
      // CENTER_ADMIN can only create for their own branch
      targetCenterId = user.serviceCenterId;
      // CENTER_ADMIN cannot create SUPER_ADMINs
      if (targetRole === Role.SUPER_ADMIN) {
        return NextResponse.json({ error: 'ไม่สามารถสร้างผู้ใช้งานที่มีสิทธิ์นี้ได้' }, { status: 403 });
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await db.user.create({
      data: {
        name,
        email: email.trim().toLowerCase(),
        passwordHash,
        role: targetRole,
        serviceCenterId: targetCenterId,
        active: active !== undefined ? active : true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        serviceCenterId: true,
        active: true,
      },
    });

    return NextResponse.json(newUser);
  } catch (error: any) {
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' }, { status: 500 });
  }
}
