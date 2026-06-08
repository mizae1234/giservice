import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-utils';
import { Role } from '@prisma/client';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    // Only SUPER_ADMIN can modify service centers
    if (user.role !== Role.SUPER_ADMIN) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์ทำรายการนี้' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    const center = await db.serviceCenter.findUnique({
      where: { id },
    });

    if (!center) {
      return NextResponse.json({ error: 'ไม่พบศูนย์บริการนี้ในระบบ' }, { status: 404 });
    }

    const { name, code, address, phone, active } = body;
    const updateData: any = {};

    if (name) updateData.name = name;
    if (code) {
      // Check code duplication with other centers
      const existing = await db.serviceCenter.findFirst({
        where: {
          code: code.trim().toUpperCase(),
          id: { not: id },
        },
      });
      if (existing) {
        return NextResponse.json({ error: 'รหัสศูนย์บริการนี้ถูกใช้งานโดยสาขาอื่นแล้ว' }, { status: 400 });
      }
      updateData.code = code.trim().toUpperCase();
    }
    if (address) updateData.address = address;
    if (phone) updateData.phone = phone;
    if (active !== undefined) updateData.active = active;

    const updated = await db.serviceCenter.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Error updating service center:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการปรับปรุงข้อมูล' }, { status: 500 });
  }
}
