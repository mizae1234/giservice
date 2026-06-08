import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser, isSuperAdmin, checkServiceCenterAccess } from '@/lib/auth-utils';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const { id } = await params;

    const job = await db.serviceJob.findUnique({
      where: { id },
      include: {
        images: true,
        statusLogs: {
          orderBy: { createdAt: 'desc' },
        },
        serviceCenter: true,
        assignedStaff: { select: { id: true, name: true, email: true } },
      },
    });

    if (!job) {
      return NextResponse.json({ error: 'ไม่พบงานบริการนี้' }, { status: 404 });
    }

    // Authorization: Must belong to user's branch
    if (!checkServiceCenterAccess(user, job.serviceCenterId)) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์เข้าถึงข้อมูลของศูนย์บริการอื่น' }, { status: 403 });
    }

    return NextResponse.json(job);
  } catch (error: any) {
    console.error('Error fetching job details:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' }, { status: 500 });
  }
}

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

    const job = await db.serviceJob.findUnique({
      where: { id },
    });

    if (!job) {
      return NextResponse.json({ error: 'ไม่พบงานบริการนี้' }, { status: 404 });
    }

    // Authorization
    if (!checkServiceCenterAccess(user, job.serviceCenterId)) {
      return NextResponse.json({ error: 'ไม่มีสิทธิ์แก้ไขข้อมูลของศูนย์บริการอื่น' }, { status: 403 });
    }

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
      assignedStaffId,
    } = body;

    // Update job
    const updatedJob = await db.serviceJob.update({
      where: { id },
      data: {
        plateNumber: plateNumber ?? job.plateNumber,
        plateProvince: plateProvince ?? job.plateProvince,
        customerName: customerName ?? job.customerName,
        customerPhone: customerPhone ?? job.customerPhone,
        carModel: carModel ?? job.carModel,
        carColor: carColor !== undefined ? carColor : job.carColor,
        vinNo: vinNo !== undefined ? vinNo : job.vinNo,
        serviceType: serviceType ?? job.serviceType,
        claimNo: claimNo !== undefined ? claimNo : job.claimNo,
        policyNo: policyNo !== undefined ? policyNo : job.policyNo,
        note: note ?? job.note,
        assignedStaffId: assignedStaffId !== undefined ? assignedStaffId : job.assignedStaffId,
      },
    });

    // Write a generic update log if needed (status changes have their own API)
    await db.statusLog.create({
      data: {
        serviceJobId: id,
        oldStatus: job.currentStatus,
        newStatus: job.currentStatus,
        note: 'แก้ไขรายละเอียดข้อมูลทั่วไปของรถ',
        updatedBy: user.name || user.email || 'ระบบ',
      },
    });

    return NextResponse.json(updatedJob);
  } catch (error: any) {
    console.error('Error updating job:', error);
    return NextResponse.json({ error: 'เกิดข้อผิดพลาดในการแก้ไขข้อมูล' }, { status: 500 });
  }
}
