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
      select: { carModel: true },
      distinct: ['carModel'],
      orderBy: { carModel: 'asc' },
    });

    const models = jobs.map((j) => j.carModel).filter(Boolean);
    return NextResponse.json(models);
  } catch (error) {
    console.error('Error fetching car models:', error);
    return NextResponse.json([], { status: 500 });
  }
}
