'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Status } from '@prisma/client';
import DashboardTab from '@/components/admin/DashboardTab';
import KanbanTab from '@/components/admin/KanbanTab';
import { toast } from 'react-hot-toast';
import {
  LayoutDashboard,
  Columns3,
  Search,
  Warehouse,
  RotateCcw,
  SlidersHorizontal,
  Loader2,
  AlertTriangle,
} from 'lucide-react';

export default function AdminPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const queryClient = useQueryClient();

  // Active view: 'dashboard' | 'kanban'
  const [activeTab, setActiveTab] = useState<'dashboard' | 'kanban'>('kanban');

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedCenterId, setSelectedCenterId] = useState('');

  // 1. Fetch Service Centers (for SUPER_ADMIN filter dropdown)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const { data: centers } = useQuery({
    queryKey: ['serviceCenters'],
    queryFn: async () => {
      const res = await fetch('/api/service-centers');
      if (!res.ok) throw new Error('เกิดข้อผิดพลาดในการดึงข้อมูลสาขา');
      return res.json();
    },
    enabled: !!user && isSuperAdmin,
  });

  // 2. Fetch Jobs (automatically filters in server API for non-SUPER_ADMIN)
  const {
    data: jobs = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['jobs', searchQuery, statusFilter, selectedCenterId],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      if (statusFilter) params.append('status', statusFilter);
      if (isSuperAdmin && selectedCenterId) {
        params.append('serviceCenterId', selectedCenterId);
      }
      
      const res = await fetch(`/api/jobs?${params.toString()}`);
      if (!res.ok) throw new Error('เกิดข้อผิดพลาดในการดึงข้อมูลงาน');
      return res.json();
    },
    enabled: !!user,
  });

  // 3. Mutation for updating job status
  const statusMutation = useMutation({
    mutationFn: async ({ jobId, newStatus, note }: { jobId: string; newStatus: Status; note?: string }) => {
      const res = await fetch(`/api/jobs/${jobId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, note }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'ไม่สามารถแก้ไขสถานะได้');
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      toast.success('อัปเดตสถานะงานสำเร็จ');
    },
    onError: (err: any) => {
      toast.error(err.message || 'เกิดข้อผิดพลาดในการเปลี่ยนสถานะ');
    },
  });

  const handleStatusChange = async (jobId: string, newStatus: Status, note?: string) => {
    await statusMutation.mutateAsync({ jobId, newStatus, note });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('');
    setSelectedCenterId('');
    toast.success('ล้างการตั้งค่าตัวกรองสำเร็จ');
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
        <span className="text-sm font-medium text-gray-500">กำลังดาวน์โหลดข้อมูลบอร์ดบริหาร...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-500/10 text-red-500 border border-red-100 dark:border-red-500/20">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <div>
          <h4 className="text-base font-bold text-gray-900 dark:text-white">ไม่สามารถเชื่อมต่อข้อมูลได้</h4>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">กรุณาลองใหม่อีกครั้ง หรือติดต่อผู้ดูแลระบบ</p>
        </div>
        <button
          onClick={() => refetch()}
          className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          ลองใหม่อีกครั้ง
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title & Tabs Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-wide text-gray-900 dark:text-white">แผงควบคุมระบบ (Workspace)</h1>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
            ยินดีต้อนรับคุณ {user?.name} | เข้าสู่บอร์ดติดตามงานและข้อมูลวิเคราะห์สาขา
          </p>
        </div>

        {/* Tab Toggle */}
        <div className="flex rounded-xl bg-gray-200/60 dark:bg-slate-800 p-1 self-start md:self-auto border border-gray-200 dark:border-slate-700/60">
          <button
            onClick={() => setActiveTab('kanban')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'kanban'
                ? 'bg-white dark:bg-slate-700 text-brand-primary dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
            }`}
          >
            <Columns3 className="h-4 w-4" />
            <span>บอร์ดงานซ่อม Kanban</span>
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-white dark:bg-slate-700 text-brand-primary dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>แดชบอร์ดสถิติวิเคราะห์</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
          <SlidersHorizontal className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-wider">ตัวค้นหาและกรองข้อมูลด่วน</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search bar */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
              <Search className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="ค้นหา ทะเบียน, ลูกค้า, เบอร์โทร..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/40 py-2.5 pl-10 pr-4 text-xs outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/40 py-2.5 px-3.5 text-xs outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white cursor-pointer"
            >
              <option value="">กรองตามสถานะ (ทั้งหมด)</option>
              <option value={Status.WAITING_FOR_REPAIR}>รอเข้าซ่อม</option>
              <option value={Status.REPAIRING}>อยู่ระหว่างซ่อม</option>
              <option value={Status.REPAIR_COMPLETED}>ซ่อมเสร็จ</option>
              <option value={Status.CAR_WASH}>ล้างรถ</option>
              <option value={Status.WAITING_FOR_DELIVERY}>รอส่งมอบ</option>
              <option value={Status.DELIVERED}>ส่งมอบสำเร็จ</option>
            </select>
          </div>

          {/* Service Center Filter (SUPER_ADMIN only) */}
          {isSuperAdmin ? (
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 pointer-events-none">
                <Warehouse className="h-4 w-4" />
              </span>
              <select
                value={selectedCenterId}
                onChange={(e) => setSelectedCenterId(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/40 py-2.5 pl-10 pr-4 text-xs outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white cursor-pointer"
              >
                <option value="">กรองตามศูนย์บริการ (ทุกศูนย์)</option>
                {centers?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center text-xs font-semibold px-4 border border-gray-100 dark:border-slate-700 rounded-xl bg-gray-50/50 dark:bg-slate-800/30 text-gray-400">
              <Warehouse className="h-4 w-4 text-brand-primary mr-2" />
              <span>สาขา: {user?.serviceCenterName || 'เฉพาะศูนย์บริการของคุณ'}</span>
            </div>
          )}

          {/* Reset Filters button */}
          <button
            onClick={handleResetFilters}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 py-2.5 px-4 text-xs font-bold text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ล้างตัวกรองทั้งหมด</span>
          </button>
        </div>
      </div>

      {/* Tabs View switcher content */}
      <div className="mt-6">
        {activeTab === 'kanban' ? (
          <KanbanTab
            jobs={jobs}
            userRole={user?.role || ''}
            onStatusChange={handleStatusChange}
            isUpdating={statusMutation.isPending}
          />
        ) : (
          <DashboardTab jobs={jobs} userRole={user?.role || ''} />
        )}
      </div>
    </div>
  );
}
