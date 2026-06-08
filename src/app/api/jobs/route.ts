import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, isSuperAdmin } from '@/lib/auth-utils';
import { Status } from '@prisma/client';

// Generate tracking code: GI-[8 random alphanumeric uppercase chars]
function generateTrackingCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = 'GI-';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function GET(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    
    // Multi-tenant check
    let targetCenterId = '';
    if (isSuperAdmin(user)) {
      targetCenterId = searchParams.get('serviceCenterId') || '';
    } else {
      // Force filter to user's service center
      if (!user.serviceCenterId) {
        return NextResponse.json({ error: 'บัญชีผู้ใช้ของคุณไม่ได้เชื่อมต่อกับศูนย์บริการใดๆ' }, { status: 403 });
      }
      targetCenterId = user.serviceCenterId;
    }

    // Build query conditions
    const where: any = {};

    if (targetCenterId) {
      where.serviceCenterId = targetCenterId;
    }

    if (status) {
      where.currentStatus = status as Status;
    }

    if (search) {
      where.OR = [
        { plateNumber: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
        { customerPhone: { contains: search, mode: 'insensitive' } },
        { carModel: { contains: search, mode: 'insensitive' } },
        { trackingCode: { contains: search, mode: 'insensitive' } },
      ];
    }

    const jobs = await db.serviceJob.findMany({
      where,
      include: {
        serviceCenter: { select: { name: true, code: true } },
        assignedStaff: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(jobs);
  } catch (error: any) {
    console.error('Error fetching jobs:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const body = await request.json();
    const {
      plateNumber,
      plateProvince,
      customerName,
      customerPhone,
      carModel,
      carColor,
      vinNo,
      serviceType,
      claimNo,
      policyNo,
      note,
      images, // Array of relative image strings, e.g. ["/uploads/..."]
      assignedStaffId,
    } = body;

    if (!plateNumber || !plateProvince || !customerName || !customerPhone || !carModel || !serviceType) {
      return NextResponse.json({ error: 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน' }, { status: 400 });
    }

    // Resolve serviceCenterId
    let targetCenterId = '';
    if (isSuperAdmin(user)) {
      if (!body.serviceCenterId) {
        return NextResponse.json({ error: 'กรุณาระบุศูนย์บริการ' }, { status: 400 });
      }
      targetCenterId = body.serviceCenterId;
    } else {
      if (!user.serviceCenterId) {
        return NextResponse.json({ error: 'ไม่พบข้อมูลศูนย์บริการของคุณ' }, { status: 403 });
      }
      targetCenterId = user.serviceCenterId;
    }

    // Double check that center exists
    const center = await db.serviceCenter.findUnique({
      where: { id: targetCenterId },
    });
    if (!center || !center.active) {
      return NextResponse.json({ error: 'ศูนย์บริการไม่มีอยู่หรือปิดใช้งานอยู่' }, { status: 400 });
    }

    const trackingCode = generateTrackingCode();

    // Create Job and logs inside a transaction
    const job = await db.$transaction(async (tx) => {
      const newJob = await tx.serviceJob.create({
        data: {
          trackingCode,
          serviceCenterId: targetCenterId,
          plateNumber,
          plateProvince,
          customerName,
          customerPhone,
          carModel,
          carColor: carColor || null,
          vinNo: vinNo || null,
          serviceType,
          claimNo: claimNo || null,
          policyNo: policyNo || null,
          currentStatus: Status.WAITING_FOR_REPAIR,
          note: note || '',
          assignedStaffId: assignedStaffId || null,
        },
      });

      // Create initial StatusLog
      await tx.statusLog.create({
        data: {
          serviceJobId: newJob.id,
          oldStatus: Status.WAITING_FOR_REPAIR,
          newStatus: Status.WAITING_FOR_REPAIR,
          note: note || 'รับรถเข้าศูนย์บริการระบบอัตโนมัติ',
          updatedBy: user.name || user.email || 'ระบบ',
        },
      });

      // Handle images if any
      if (Array.isArray(images) && images.length > 0) {
        await tx.jobImage.createMany({
          data: images.map((url: string) => ({
            serviceJobId: newJob.id,
            imageUrl: url,
          })),
        });
      }

      return newJob;
    });

    return NextResponse.json(job);
  } catch (error: any) {
    console.error('Error creating job:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการบันทึกข้อมูล' }, { status: 500 });
  }
}
