'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  Warehouse,
  Plus,
  Search,
  Phone,
  MapPin,
  Edit,
  Loader2,
  Lock,
} from 'lucide-react';

export default function ServiceCenterManagementPage() {
  const { data: session } = useSession();
  const currentUser = session?.user;
  const queryClient = useQueryClient();

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN';

  // State queries
  const [search, setSearch] = useState('');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editCenter, setEditCenter] = useState<any | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formActive, setFormActive] = useState(true);

  // 1. Fetch Service Centers (includes active & inactive for SUPER_ADMIN admin purposes)
  const {
    data: centers = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['serviceCentersAdmin', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      params.append('includeInactive', 'true');

      const res = await fetch(`/api/service-centers?${params.toString()}`);
      if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลศูนย์บริการได้');
      return res.json();
    },
    enabled: !!currentUser && isSuperAdmin,
  });

  // 2. Create Service Center Mutation
  const createCenterMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await fetch('/api/service-centers', {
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
      queryClient.invalidateQueries({ queryKey: ['serviceCentersAdmin'] });
      toast.success('สร้างศูนย์บริการใหม่สำเร็จ');
      closeCreateModal();
    },
    onError: (err: any) => {
      toast.error(err.message || 'ไม่สามารถสร้างศูนย์บริการได้');
    },
  });

  // 3. Edit Service Center Mutation
  const editCenterMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await fetch(`/api/service-centers/${id}`, {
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
      queryClient.invalidateQueries({ queryKey: ['serviceCentersAdmin'] });
      toast.success('ปรับปรุงข้อมูลศูนย์บริการสำเร็จ');
      setEditCenter(null);
    },
    onError: (err: any) => {
      toast.error(err.message || 'แก้ไขข้อมูลล้มเหลว');
    },
  });

  const closeCreateModal = () => {
    setCreateModalOpen(false);
    setFormName('');
    setFormCode('');
    setFormAddress('');
    setFormPhone('');
    setFormActive(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formCode || !formAddress || !formPhone) {
      toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
      return;
    }

    createCenterMutation.mutate({
      name: formName,
      code: formCode,
      address: formAddress,
      phone: formPhone,
      active: formActive,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCenter) return;

    editCenterMutation.mutate({
      id: editCenter.id,
      payload: {
        name: formName,
        code: formCode,
        address: formAddress,
        phone: formPhone,
        active: formActive,
      },
    });
  };

  const openEditModal = (c: any) => {
    setEditCenter(c);
    setFormName(c.name);
    setFormCode(c.code);
    setFormAddress(c.address);
    setFormPhone(c.phone);
    setFormActive(c.active);
  };

  const toggleCenterActive = (c: any) => {
    editCenterMutation.mutate({
      id: c.id,
      payload: { active: !c.active },
    });
  };

  // Lock UI if not SUPER_ADMIN
  if (!isSuperAdmin) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-500 border border-amber-100 dark:border-amber-500/20">
          <Lock className="h-8 w-8" />
        </div>
        <div>
          <h4 className="text-base font-bold text-gray-900 dark:text-white">จำกัดสิทธิ์เฉพาะผู้ดูแลระบบสูงสุด</h4>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            บัญชีของคุณไม่มีสิทธิ์เข้าถึงหน้านี้ หากมีข้อสงสัยโปรดติดต่อฝ่ายสนับสนุนระบบ
          </p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
        <span className="text-sm text-gray-500 font-medium">กำลังโหลดโครงข่ายศูนย์บริการ...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">จัดการศูนย์บริการ (Service Centers)</h1>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
            ตรวจสอบข้อมูล แก้ไข หรือระงับการใช้งานศูนย์บริการสาขาเพื่อรองรับสิทธิ์ผู้จัดการและพนักงาน
          </p>
        </div>

        <button
          onClick={() => {
            closeCreateModal();
            setCreateModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-4 py-2.5 text-sm font-semibold shadow-sm transition-colors cursor-pointer select-none"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>เพิ่มศูนย์บริการใหม่</span>
        </button>
      </div>

      {/* Filter / Search bar */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-sm">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder="ค้นหาศูนย์บริการ ชื่อ, รหัส, ที่อยู่..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-2.5 pl-10 pr-4 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Grid List of Centers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {centers.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-400 border border-dashed border-gray-200 dark:border-slate-800 rounded-2xl font-medium">
            ไม่พบข้อมูลศูนย์บริการที่ค้นหา
          </div>
        ) : (
          centers.map((c: any) => (
            <div
              key={c.id}
              className={`bg-white dark:bg-slate-800 border rounded-2xl p-6 shadow-sm flex flex-col justify-between hover-scale transition-colors ${
                c.active ? 'border-gray-200 dark:border-slate-800' : 'border-red-200 dark:border-red-900/30 opacity-75'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-700/50 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-brand-primary" />
                    <span className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest">
                      Code: {c.code}
                    </span>
                  </div>
                  <button
                    onClick={() => toggleCenterActive(c)}
                    className={`text-[10px] font-bold border px-2.5 py-0.5 rounded-lg cursor-pointer ${
                      c.active
                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-200 dark:border-emerald-500/20'
                        : 'bg-red-500/10 text-red-500 border-red-200 dark:border-red-500/20'
                    }`}
                  >
                    {c.active ? 'เปิดบริการ' : 'ปิดใช้งาน'}
                  </button>
                </div>

                {/* Name */}
                <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Warehouse className="h-5 w-5 text-brand-primary shrink-0" />
                  <span className="truncate">{c.name}</span>
                </h3>

                {/* Contact and address */}
                <div className="space-y-3 text-xs text-gray-600 dark:text-slate-300 font-semibold mb-6">
                  <div className="flex gap-2">
                    <MapPin className="h-4.5 w-4.5 text-gray-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed line-clamp-2" title={c.address}>
                      {c.address}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4.5 w-4.5 text-gray-400 shrink-0" />
                    <span>โทรศัพท์: {c.phone}</span>
                  </div>
                </div>
              </div>

              {/* Footer Edit button */}
              <div className="border-t border-gray-50 dark:border-slate-700/50 pt-4 flex justify-between items-center">
                <span className="text-[10px] text-gray-400">
                  อัปเดตเมื่อ: {new Date(c.updatedAt).toLocaleDateString('th-TH')}
                </span>
                <button
                  onClick={() => openEditModal(c)}
                  className="flex items-center gap-1 rounded-lg border border-gray-200 dark:border-slate-700 hover:border-brand-primary/30 text-xs font-semibold text-gray-500 hover:text-brand-primary dark:text-slate-400 px-3 py-1.5 transition-colors cursor-pointer"
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>แก้ไขข้อมูล</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* CREATE MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">เพิ่มศูนย์บริการใหม่</h3>
              <button onClick={closeCreateModal} className="text-gray-400 hover:text-gray-500 focus:outline-none">✕</button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ชื่อศูนย์บริการ *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="เช่น Gold Integrate สาขาพระราม 9"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">รหัสศูนย์บริการ (Code) *</label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="เช่น BKK02"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เบอร์โทรศัพท์ติดต่อ *</label>
                <input
                  type="text"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  placeholder="เช่น 02-123-4567"
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ที่ตั้งศูนย์บริการ *</label>
                <textarea
                  rows={3}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="เลขที่, ถนน, แขวง, เขต, จังหวัด, รหัสไปรษณีย์..."
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2 select-none">
                <input
                  type="checkbox"
                  id="centerActive"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded text-brand-primary border-gray-300 accent-brand-primary cursor-pointer"
                />
                <label htmlFor="centerActive" className="text-xs font-semibold text-gray-600 dark:text-slate-400 cursor-pointer">
                  เปิดการทำงานบริการ (Active)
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
                  disabled={createCenterMutation.isPending}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2 text-xs font-semibold transition-colors"
                >
                  {createCenterMutation.isPending ? 'กำลังบันทึก...' : 'บันทึกศูนย์บริการ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editCenter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">แก้ไขข้อมูลศูนย์บริการ</h3>
              <button onClick={() => setEditCenter(null)} className="text-gray-400 hover:text-gray-500 focus:outline-none">✕</button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ชื่อศูนย์บริการ *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">รหัสศูนย์บริการ (Code) *</label>
                <input
                  type="text"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เบอร์โทรศัพท์ติดต่อ *</label>
                <input
                  type="text"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ที่ตั้งศูนย์บริการ *</label>
                <textarea
                  rows={3}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-2.5 text-xs outline-none focus:border-brand-primary text-gray-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2 select-none">
                <input
                  type="checkbox"
                  id="centerActiveEdit"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="h-4 w-4 rounded text-brand-primary border-gray-300 accent-brand-primary cursor-pointer"
                />
                <label htmlFor="centerActiveEdit" className="text-xs font-semibold text-gray-600 dark:text-slate-400 cursor-pointer">
                  เปิดการทำงานบริการ (Active)
                </label>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditCenter(null)}
                  className="rounded-xl border border-gray-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={editCenterMutation.isPending}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2 text-xs font-semibold transition-colors"
                >
                  {editCenterMutation.isPending ? 'กำลังอัปเดต...' : 'อัปเดตสาขา'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
