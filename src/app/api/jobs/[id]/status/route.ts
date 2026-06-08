import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, checkServiceCenterAccess } from '@/lib/auth-utils';
import { Status } from '@prisma/client';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, note } = body;

    if (!status || !Object.values(Status).includes(status)) {
      return NextResponse.json({ error: 'สถานะที่ระบุไม่ถูกต้อง' }, { status: 400 });
    }

    const job = await db.serviceJob.findUnique({
      where: { id },
    });

    if (!job) {
      return NextResponse.json({ error: 'ไม่พบงานบริการนี้' }, { status: 404 });
    }

    // Authorization
    if (!checkServiceCenterAccess(user, job.serviceCenterId)) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์ปรับปรุงสถานะของศูนย์บริการอื่น' }, { status: 403 });
    }

    const oldStatus = job.currentStatus;
    const newStatus = status as Status;

    // Check timestamps for state transitions
    const updateData: any = {
      currentStatus: newStatus,
    };

    if (newStatus === Status.REPAIR_COMPLETED && !job.completedAt) {
      updateData.completedAt = new Date();
    }

    if (newStatus === Status.DELIVERED && !job.deliveredAt) {
      updateData.deliveredAt = new Date();
    }

    // Perform transaction to update job status and create log
    const updatedJob = await db.$transaction(async (tx) => {
      const uJob = await tx.serviceJob.update({
        where: { id },
        data: updateData,
      });

      // Default status logs messages in Thai
      const defaultNotes: Record<Status, string> = {
        WAITING_FOR_REPAIR: 'รอเข้าซ่อม',
        REPAIRING: 'กำลังซ่อมบำรุง',
        REPAIR_COMPLETED: 'ซ่อมเสร็จแล้ว',
        CAR_WASH: 'กำลังล้างรถทำความสะอาด',
        WAITING_FOR_DELIVERY: 'พร้อมส่งมอบรถ',
        DELIVERED: 'ส่งมอบสำเร็จเรียบร้อย',
      };

      const logNote = note || `เปลี่ยนสถานะเป็น ${defaultNotes[newStatus]}`;

      await tx.statusLog.create({
        data: {
          serviceJobId: id,
          oldStatus,
          newStatus,
          note: logNote,
          updatedBy: user.name || user.email || 'ระบบ',
        },
      });

      return uJob;
    });

    return NextResponse.json(updatedJob);
  } catch (error: any) {
    console.error('Error updating job status:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการเปลี่ยนสถานะ' }, { status: 500 });
  }
}
