import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, isSuperAdmin } from '@/lib/auth-utils';
import { Role } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const includeInactive = searchParams.get('includeInactive') === 'true';

    const where: any = {};

    // Standard users should only see active branches.
    // SUPER_ADMIN can query for active and inactive.
    if (!isSuperAdmin(user)) {
      where.active = true;
    } else if (!includeInactive) {
      // For admin dashboard, maybe they filter active/inactive
      // default: allow showing all for SUPER_ADMIN
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { address: { contains: search, mode: 'insensitive' } },
      ];
    }

    const centers = await db.serviceCenter.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(centers);
  } catch (error: any) {
    console.error('Error fetching service centers:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    // Only SUPER_ADMIN can create service centers
    if (user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์ทำรายการนี้' }, { status: 403 });
    }

    const body = await request.json();
    const { name, code, address, phone, active } = body;

    if (!name || !code || !address || !phone) {
      return NextResponse.json({ error: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }

    // Check code duplication
    const existing = await db.serviceCenter.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (existing) {
      return NextResponse.json({ error: 'รหัสศูนย์บริการนี้ถูกใช้งานแล้ว' }, { status: 400 });
    }

    const newCenter = await db.serviceCenter.create({
      data: {
        name,
        code: code.trim().toUpperCase(),
        address,
        phone,
        active: active !== undefined ? active : true,
      },
    });

    return NextResponse.json(newCenter);
  } catch (error: any) {
    console.error('Error creating service center:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' }, { status: 500 });
  }
}
