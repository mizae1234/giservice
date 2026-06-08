import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth';

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  return session?.user || null;
}

export function isSuperAdmin(user: { role: string }) {
  return user.role === 'SUPER_ADMIN';
}

export function isCenterAdmin(user: { role: string }) {
  return user.role === 'CENTER_ADMIN';
}

export function isStaff(user: { role: string }) {
  return user.role === 'STAFF';
}

export function checkServiceCenterAccess(
  user: { role: string; serviceCenterId: string | null },
  serviceCenterId: string
) {
  if (user.role === 'SUPER_ADMIN') return true;
  return user.serviceCenterId === serviceCenterId;
}
