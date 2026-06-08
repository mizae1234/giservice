import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-utils';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'กรุณาเข้าสู่ระบบ' }, { status: 401 });
    }

    const jobs = await db.serviceJob.findMany({
      select: { serviceType: true },
      distinct: ['serviceType'],
      orderBy: { serviceType: 'asc' },
    });

    const types = jobs.map((j) => j.serviceType).filter(Boolean);
    return NextResponse.json(types);
  } catch (error) {
    console.error('Error fetching service types:', error);
    return NextResponse.json([], { status: 500 });
  }
}
