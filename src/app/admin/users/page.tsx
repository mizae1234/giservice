'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Role } from '@prisma/client';
import { toast } from 'react-hot-toast';
import {
  Users,
  UserPlus,
  Search,
  Warehouse,
  KeyRound,
  ShieldAlert,
  Loader2,
  Edit,
  UserX,
  UserCheck,
} from 'lucide-react';

export default function UserManagementPage() {
  const { data: session } = useSession();
  const currentUser = session?.user;
  const queryClient = useQueryClient();

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  // Filters and queries
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [centerFilter, setCenterFilter] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editUser, setEditUser] = useState<any | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<any | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formRole, setFormRole] = useState<Role>(Role.STAFF);
  const [formCenterId, setFormCenterId] = useState('');
  const [formActive, setFormActive] = useState(true);

  // Reset Password form state
  const [newPassword, setNewPassword] = useState('');

  // 1. Fetch Service Centers (usable for dropdowns)
  const { data: centers = [] } = useQuery({
    queryKey: ['serviceCenters'],
    queryFn: async () => {
      const res = await fetch('/api/service-centers');
      if (!res.ok) throw new Error('เกิดข้อผิดพลาดในการดึงข้อมูลสาขา');
      return res.json();
    },
    enabled: !!currentUser,
  });

  // 2. Fetch Users list (automatically constrained to branch by server for CENTER_ADMIN)
  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['users', search, roleFilter, centerFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (roleFilter) params.append('role', roleFilter);
      if (isSuperAdmin && centerFilter) params.append('serviceCenterId', centerFilter);

      const res = await fetch(`/api/users?${params.toString()}`);
      if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลรายชื่อพนักงานได้');
      return res.json();
    },
    enabled: !!currentUser,
  });

  // 3. Create User Mutation
  const createUserMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('สร้างผู้ใช้งานสำเร็จ');
      closeCreateModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'บันทึกล้มเหลว');
    },
  });

  // 4. Edit User Mutation
  const editUserMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await fetch(`/api/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'เกิดข้อผิดพลาดในการอัปเดตข้อมูล');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('ปรับปรุงข้อมูลพนักงานสำเร็จ');
      setEditUser(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'บันทึกล้มเหลว');
    },
  });

  const closeCreateModal = () => {
    setCreateModalOpen(false);
    setFormName('');
    setFormEmail('');
    setFormPassword('');
    setFormRole(Role.STAFF);
    setFormCenterId('');
    setFormActive(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formEmail || !formPassword || !formRole) {
      toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
      return;
    }

    createUserMutation.mutate({
      name: formName,
      email: formEmail,
      password: formPassword,
      role: formRole,
      serviceCenterId: isSuperAdmin ? (formCenterId || null) : currentUser?.serviceCenterId,
      active: formActive,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;

    editUserMutation.mutate({
      id: editUser.id,
      payload: {
        name: formName,
        email: formEmail,
        role: formRole,
        serviceCenterId: isSuperAdmin ? (formCenterId || null) : currentUser?.serviceCenterId,
        active: formActive,
      },
    });
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPasswordUser || !newPassword) return;

    editUserMutation.mutate({
      id: resetPasswordUser.id,
      payload: { password: newPassword },
    });
    setResetPasswordUser(null);
    setNewPassword('');
  };

  const toggleUserActive = (u: any) => {
    if (u.id === currentUser?.id) {
      toast.error('ไม่สามารถปิดการใช้งานบัญชีที่คุณกำลังล็อกอินอยู่ได้');
      return;
    }
    editUserMutation.mutate({
      id: u.id,
      payload: { active: !u.active },
    });
  };

  const openEditModal = (u: any) => {
    setEditUser(u);
    setFormName(u.name);
    setFormEmail(u.email);
    setFormRole(u.role);
    setFormCenterId(u.serviceCenterId || '');
    setFormActive(u.active);
  };

  const roleNameTh: Record<Role, string> = {
    SUPER_ADMIN: 'ผู้ดูแลระบบสูงสุด',
    CENTER_ADMIN: 'ผู้จัดการสาขา',
    STAFF: 'พนักงานประจำศูนย์',
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
        <span className="text-sm text-gray-500 font-medium">กำลังโหลดรายชื่อบุคลากร...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">จัดการข้อมูลบุคลากร</h1>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
            {isSuperAdmin
              ? 'เพิ่ม แก้ไข เปิด/ปิดบัญชี หรือรีเซ็ตรหัสผ่านพนักงานได้ทุกศูนย์บริการ'
              : `พนักงานและช่างเทคนิคภายใต้ศูนย์บริการ [${currentUser?.serviceCenterName || 'สาขาของคุณ'}]`}
          </p>
        </div>

        <button
          onClick={() => {
            closeCreateModal();
            setCreateModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer select-none"
        >
          <UserPlus className="h-4.5 w-4.5" />
          <span>เพิ่มพนักงานใหม่</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-sm flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="ค้นหาชื่อ, อีเมล..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-2.5 pl-10 pr-4 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-2.5 px-3 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
          >
            <option value="">ทุกตำแหน่ง (All Roles)</option>
            {isSuperAdmin && <option value="SUPER_ADMIN">ผู้ดูแลระบบสูงสุด</option>}
            <option value="CENTER_ADMIN">ผู้จัดการสาขา</option>
            <option value="STAFF">พนักงานประจำศูนย์</option>
          </select>

          {isSuperAdmin && (
            <select
              value={centerFilter}
              onChange={(e) => setCenterFilter(e.target.value)}
              className="rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-2.5 px-3 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
            >
              <option value="">ทุกศูนย์บริการ (All Branches)</option>
              {centers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Roster Table Card */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-slate-700/60 bg-gray-50/50 dark:bg-slate-800 text-gray-400 font-bold uppercase tracking-wider">
                <th className="p-4">พนักงาน</th>
                <th className="p-4">ตำแหน่ง</th>
                <th className="p-4">ศูนย์บริการต้นสังกัด</th>
                <th className="p-4">สถานะการใช้งาน</th>
                <th className="p-4 text-right">เครื่องมือ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/50 font-semibold text-gray-700 dark:text-slate-300">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400 font-medium">
                    ไม่พบข้อมูลผู้ใช้งานพนักงานตามเงื่อนไขที่กำหนด
                  </td>
                </tr>
              ) : (
                users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-gray-50/40 dark:hover:bg-slate-800/20">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20">
                          {u.name.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-gray-900 dark:text-white font-bold">{u.name}</span>
                          <span className="text-[10px] text-gray-400 font-medium mt-0.5">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800">
                        {roleNameTh[u.role as Role] || u.role}
                      </span>
                    </td>
                    <td className="p-4 text-brand-primary font-bold">
                      {u.serviceCenter?.name || 'ส่วนกลาง (SUPER)'}
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => toggleUserActive(u)}
                        disabled={u.id === currentUser?.id}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold border px-2.5 py-1 rounded-full cursor-pointer transition-colors disabled:opacity-50 ${
                          u.active
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-200 dark:border-emerald-500/20'
                            : 'bg-red-500/10 text-red-500 border-red-200 dark:border-red-500/20'
                        }`}
                      >
                        {u.active ? (
                          <>
                            <UserCheck className="h-3 w-3" />
                            <span>ปกติ</span>
                          </>
                        ) : (
                          <>
                            <UserX className="h-3 w-3" />
                            <span>ระงับการใช้</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        {/* Edit btn */}
                        <button
                          onClick={() => openEditModal(u)}
                          className="p-2 border border-gray-100 dark:border-slate-700 hover:border-brand-primary/30 rounded-xl text-gray-500 hover:text-brand-primary dark:text-slate-400 transition-colors cursor-pointer"
                          title="แก้ไขพนักงาน"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        
                        {/* Reset password */}
                        <button
                          onClick={() => setResetPasswordUser(u)}
                          className="p-2 border border-gray-100 dark:border-slate-700 hover:border-brand-primary/30 rounded-xl text-gray-500 hover:text-brand-primary dark:text-slate-400 transition-colors cursor-pointer"
                          title="รีเซ็ตรหัสผ่าน"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">เพิ่มพนักงานใหม่</h3>
              <button onClick={closeCreateModal} className="text-gray-400 hover:text-gray-500 focus:outline-none">✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ชื่อผู้ใช้งาน *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น นายสมชาย ชื่นชอบ"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">อีเมลผู้ใช้งาน (Email) *</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="example@goldintegrate.com"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">รหัสผ่านสำหรับเข้าใช้ *</label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="รหัสผ่านขั้นต่ำ 6 ตัว"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">สิทธิ์ / บทบาท (Role) *</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as Role)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
                >
                  <option value={Role.STAFF}>พนักงานประจำศูนย์ (STAFF)</option>
                  <option value={Role.CENTER_ADMIN}>ผู้จัดการสาขา (CENTER_ADMIN)</option>
                  {isSuperAdmin && <option value={Role.SUPER_ADMIN}>ผู้ดูแลระบบสูงสุด (SUPER_ADMIN)</option>}
                </select>
              </div>

              {isSuperAdmin && formRole !== Role.SUPER_ADMIN && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ผูกศูนย์บริการ *</label>
                  <select
                    value={formCenterId}
                    onChange={(e) => setFormCenterId(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
                    required
                  >
                    <option value="">กรุณาเลือกสาขาต้นสังกัด</option>
                    {centers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 select-none">
                <input
                  type="checkbox"
                  id="formActive"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded text-brand-primary border-gray-300 accent-brand-primary cursor-pointer"
                />
                <label htmlFor="formActive" className="text-xs font-semibold text-gray-600 dark:text-slate-400 cursor-pointer">
                  อนุญาตการทำงานของบัญชีผู้ใช้งาน (Active)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2 text-xs font-semibold transition-colors"
                >
                  {createUserMutation.isPending ? 'กำลังลงทะเบียน...' : 'บันทึกรายชื่อ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">แก้ไขข้อมูลพนักงาน</h3>
              <button onClick={() => setEditUser(null)} className="text-gray-400 hover:text-gray-500 focus:outline-none">✕</button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ชื่อผู้ใช้งาน *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">อีเมลผู้ใช้งาน (Email) *</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">สิทธิ์การทำงาน *</label>
                <select
                  value={formRole}
                  onChange={(e) => setFormRole(e.target.value as Role)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
                >
                  <option value={Role.STAFF}>พนักงานประจำศูนย์ (STAFF)</option>
                  <option value={Role.CENTER_ADMIN}>ผู้จัดการสาขา (CENTER_ADMIN)</option>
                  {isSuperAdmin && <option value={Role.SUPER_ADMIN}>ผู้ดูแลระบบสูงสุด (SUPER_ADMIN)</option>}
                </select>
              </div>

              {isSuperAdmin && formRole !== Role.SUPER_ADMIN && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ย้ายศูนย์บริการต้นสังกัด *</label>
                  <select
                    value={formCenterId}
                    onChange={(e) => setFormCenterId(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white cursor-pointer"
                    required
                  >
                    <option value="">เลือกสาขาต้นสังกัด</option>
                    {centers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2 select-none">
                <input
                  type="checkbox"
                  id="formActiveEdit"
                  checked={formActive}
                  disabled={editUser.id === currentUser?.id}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded text-brand-primary border-gray-300 accent-brand-primary cursor-pointer disabled:opacity-50"
                />
                <label htmlFor="formActiveEdit" className="text-xs font-semibold text-gray-600 dark:text-slate-400 cursor-pointer">
                  เปิดการใช้งานของบัญชีนี้ (Active)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditUser(null)}
                  className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={editUserMutation.isPending}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2 text-xs font-semibold transition-colors"
                >
                  {editUserMutation.isPending ? 'กำลังแก้ไข...' : 'อัปเดตข้อมูล'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetPasswordUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <ShieldAlert className="h-4.5 w-4.5 text-brand-warning shrink-0" />
                <span>รีเซ็ตรหัสผ่านพนักงาน</span>
              </h3>
              <button onClick={() => setResetPasswordUser(null)} className="text-gray-400 hover:text-gray-500 focus:outline-none">✕</button>
            </div>

            <div className="mb-4">
              <p className="text-xs text-gray-500">
                คุณกำลังทำการรีเซ็ตรหัสผ่านของ <span className="font-bold text-brand-primary">{resetPasswordUser.name}</span>
              </p>
            </div>

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">รหัสผ่านใหม่ (New Password) *</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={editUserMutation.isPending}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2 text-xs font-semibold transition-colors"
                >
                  {editUserMutation.isPending ? 'กำลังเปลี่ยน...' : 'เปลี่ยนรหัสผ่าน'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
