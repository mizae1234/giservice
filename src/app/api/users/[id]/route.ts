import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, isSuperAdmin } from '@/lib/auth-utils';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    if (user.role !== Role.SUPER_ADMIN && user.role !== Role.CENTER_ADMIN) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์ทำรายการนี้' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    const targetUser = await db.user.findUnique({
      where: { id },
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'ไม่พบผู้ใช้งานนี้ในระบบ' }, { status: 404 });
    }

    // Role-based scope checks
    if (!isSuperAdmin(user)) {
      // CENTER_ADMIN can only edit users in their own branch
      if (targetUser.serviceCenterId !== user.serviceCenterId) {
        return NextResponse.json({ error: 'ไม่มีสิทธิ์เข้าถึงผู้ใช้งานของศูนย์บริการอื่น' }, { status: 403 });
      }

      // CENTER_ADMIN cannot promote themselves or anyone to SUPER_ADMIN
      if (body.role === Role.SUPER_ADMIN) {
        return NextResponse.json({ error: 'ไม่มีสิทธิ์กำหนดสิทธิ์เป็นผู้ดูแลระบบสูงสุด' }, { status: 403 });
      }

      // CENTER_ADMIN cannot edit a SUPER_ADMIN
      if (targetUser.role === Role.SUPER_ADMIN) {
        return NextResponse.json({ error: 'ไม่มีสิทธิ์แก้ไขผู้ใช้งานนี้' }, { status: 403 });
      }
    }

    // Prepare update payload
    const { name, email, password, role, serviceCenterId, active } = body;
    const updateData: any = {};

    if (name) updateData.name = name;
    if (email) {
      // Check if email already taken by another user
      const existing = await db.user.findFirst({
        where: {
          email: email.trim().toLowerCase(),
          id: { not: id },
        },
      });
      if (existing) {
        return NextResponse.json({ error: 'อีเมลนี้ถูกใช้งานโดยผู้อื่นแล้ว' }, { status: 400 });
      }
      updateData.email = email.trim().toLowerCase();
    }

    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    if (role && role !== targetUser.role) {
      updateData.role = role as Role;
    }

    if (active !== undefined) {
      // Prevent disabling own account
      if (id === user.id && !active) {
        return NextResponse.json({ error: 'ไม่สามารถระงับการใช้งานบัญชีของคุณเองได้' }, { status: 400 });
      }
      updateData.active = active;
    }

    // Only SUPER_ADMIN can change user's service center
    if (serviceCenterId !== undefined && isSuperAdmin(user)) {
      updateData.serviceCenterId = serviceCenterId || null;
    }

    const updated = await db.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        serviceCenterId: true,
        active: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการปรับปรุงข้อมูล' }, { status: 500 });
  }
}
