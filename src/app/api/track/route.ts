import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { Status } from '@prisma/client';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const plateNumber = searchParams.get('plateNumber')?.trim();
    const phoneLast4 = searchParams.get('phoneLast4')?.trim();

    if (!plateNumber) {
      return NextResponse.json({ error: 'กรุณาระบุเลขทะเบียนรถ' }, { status: 400 });
    }

    if (!phoneLast4) {
      return NextResponse.json({ error: 'กรุณาระบุเบอร์โทรศัพท์ 4 หลักสุดท้าย' }, { status: 400 });
    }

    // Fetch jobs to compare
    const jobs = await db.serviceJob.findMany({
      include: {
        statusLogs: {
          orderBy: { createdAt: 'asc' }, // asc is timeline progress order
        },
      },
    });

    // Enforce security matching (normalizing spaces)
    const matchedJobs = jobs.filter((job) => {
      const cleanDbPlate = job.plateNumber.replace(/\s+/g, '').toLowerCase();
      const cleanUserPlate = plateNumber.replace(/\s+/g, '').toLowerCase();

      if (cleanDbPlate !== cleanUserPlate) {
        return false;
      }

      // Match last 4 digits of customer phone
      if (phoneLast4 && job.customerPhone.endsWith(phoneLast4)) {
        return true;
      }
      return false;
    });

    if (matchedJobs.length === 0) {
      return NextResponse.json({ error: 'ไม่พบข้อมูลงานบริการที่ตรงกับเงื่อนไข' }, { status: 404 });
    }

    // Get the most recent active/non-delivered or just the latest job
    const job = matchedJobs[0]; // Take the first matched job

    // Map database status to public status message
    const publicStatusMessages: Record<Status, string> = {
      WAITING_FOR_REPAIR: 'รถของท่านอยู่ในคิวรอเข้าซ่อม',
      REPAIRING: 'รถของท่านกำลังอยู่ระหว่างดำเนินการซ่อม',
      REPAIR_COMPLETED: 'รถของท่านซ่อมเสร็จเรียบร้อยแล้ว',
      CAR_WASH: 'รถของท่านกำลังอยู่ในขั้นตอนทำความสะอาด',
      WAITING_FOR_DELIVERY: 'รถของท่านพร้อมรอส่งมอบ',
      DELIVERED: 'รถของท่านถูกส่งมอบเรียบร้อยแล้ว',
    };

    // Mask the logs to exclude any internal notes or update staff names
    const publicLogs = job.statusLogs.map((log) => {
      return {
        id: log.id,
        createdAt: log.createdAt,
        oldStatus: log.oldStatus,
        newStatus: log.newStatus,
        // Provide standard messages rather than exposing raw notes
        statusMessage: publicStatusMessages[log.newStatus] || '',
      };
    });

    // Construct response containing only safe fields
    const publicJobData = {
      id: job.id,
      trackingCode: job.trackingCode,
      plateNumber: job.plateNumber,
      plateProvince: job.plateProvince,
      carModel: job.carModel,
      vinNo: job.vinNo,
      receivedAt: job.receivedAt,
      completedAt: job.completedAt,
      deliveredAt: job.deliveredAt,
      currentStatus: job.currentStatus,
      statusMessage: publicStatusMessages[job.currentStatus] || '',
      statusLogs: publicLogs,
    };

    return NextResponse.json(publicJobData);
  } catch (error: any) {
    console.error('Error tracking job publically:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' }, { status: 500 });
  }
}
