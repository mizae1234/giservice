'use client';

import React, { useState } from 'react';
import { Status, ServiceJob } from '@prisma/client';
import { DndContext, useDraggable, useDroppable, DragEndEvent } from '@dnd-kit/core';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  User,
  Phone,
  MessageSquare,
  Warehouse,
  ArrowRightLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'react-hot-toast';

interface KanbanTabProps {
  jobs: (ServiceJob & {
    serviceCenter: { name: string; code: string };
    assignedStaff: { name: string; email: string } | null;
  })[];
  userRole: string;
  onStatusChange: (id: string, newStatus: Status, note?: string) => Promise<void>;
  isUpdating: boolean;
}

// 6 Kanban Columns
const COLUMNS: { id: Status; title: string; colorClass: string; cardBorderClass: string }[] = [
  {
    id: Status.WAITING_FOR_REPAIR,
    title: 'รอเข้าซ่อม',
    colorClass: 'bg-red-500/10 text-red-500 border-red-500/20 dark:bg-red-500/20',
    cardBorderClass: 'border-l-4 border-l-red-500',
  },
  {
    id: Status.REPAIRING,
    title: 'อยู่ระหว่างซ่อม',
    colorClass: 'bg-red-400/10 text-red-400 border-red-400/20 dark:bg-red-400/20',
    cardBorderClass: 'border-l-4 border-l-red-400',
  },
  {
    id: Status.REPAIR_COMPLETED,
    title: 'ซ่อมเสร็จ',
    colorClass: 'bg-red-600/10 text-red-600 border-red-600/20 dark:bg-red-600/20',
    cardBorderClass: 'border-l-4 border-l-red-600',
  },
  {
    id: Status.CAR_WASH,
    title: 'ล้างรถ',
    colorClass: 'bg-sky-500/10 text-sky-500 border-sky-500/20 dark:bg-sky-500/20',
    cardBorderClass: 'border-l-4 border-l-sky-500',
  },
  {
    id: Status.WAITING_FOR_DELIVERY,
    title: 'รอส่งมอบ',
    colorClass: 'bg-amber-500/10 text-amber-500 border-amber-500/20 dark:bg-amber-500/20',
    cardBorderClass: 'border-l-4 border-l-amber-500',
  },
  {
    id: Status.DELIVERED,
    title: 'ส่งมอบสำเร็จ',
    colorClass: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 dark:bg-emerald-500/20',
    cardBorderClass: 'border-l-4 border-l-emerald-500',
  },
];

export default function KanbanTab({
  jobs,
  userRole,
  onStatusChange,
  isUpdating,
}: KanbanTabProps) {
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const router = useRouter();

  // Selected job for quick status update modal
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [quickNote, setQuickNote] = useState('');
  const [quickStatus, setQuickStatus] = useState<Status | null>(null);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const jobId = active.id as string;
    const newStatus = over.id as Status;

    const job = jobs.find((j) => j.id === jobId);
    if (!job) return;

    if (job.currentStatus === newStatus) return;

    try {
      await onStatusChange(jobId, newStatus, `ย้ายบอร์ดลากวางไปยังสถานะ [${COLUMNS.find(c => c.id === newStatus)?.title}]`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuickUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob || !quickStatus) return;

    try {
      await onStatusChange(selectedJob.id, quickStatus, quickNote);
      setSelectedJob(null);
      setQuickNote('');
      setQuickStatus(null);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DndContext onDragEnd={handleDragEnd}>
      <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-slate-700 min-h-[calc(100vh-220px)]">
        {COLUMNS.map((col) => {
          const colJobs = jobs.filter((j) => j.currentStatus === col.id);
          return (
            <KanbanColumn
              key={col.id}
              column={col}
              jobs={colJobs}
              isSuperAdmin={isSuperAdmin}
              onCardClick={(job) => {
                setSelectedJob(job);
                setQuickStatus(job.currentStatus);
              }}
              onCardDoubleClick={(jobId) => router.push(`/admin/jobs/${jobId}`)}
              onStatusChange={onStatusChange}
            />
          );
        })}
      </div>

      {/* Quick Update Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">อัปเดตสถานะด่วน</h3>
              <button
                onClick={() => setSelectedJob(null)}
                className="text-gray-400 hover:text-gray-500 focus:outline-none"
              >
                ✕
              </button>
            </div>

            <div className="mb-4">
              <p className="text-sm font-semibold text-gray-700 dark:text-slate-300">
                เลขทะเบียน: <span className="text-brand-primary">{selectedJob.plateNumber} {selectedJob.plateProvince}</span>
              </p>
              <p className="text-xs text-gray-400 mt-1">
                ลูกค้า: {selectedJob.customerName} | รุ่นรถ: {selectedJob.carModel}
              </p>
            </div>

            <form onSubmit={handleQuickUpdateSubmit} className="space-y-4">
              {/* Select Status */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wide">
                  สถานะการซ่อมบำรุง
                </label>
                <select
                  value={quickStatus || ''}
                  onChange={(e) => setQuickStatus(e.target.value as Status)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Note input */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400 uppercase tracking-wide">
                  บันทึกหมายเหตุการอัปเดต
                </label>
                <input
                  type="text"
                  placeholder="เช่น เริ่มตรวจเช็คระบบเกียร์, รอนำรถเข้าล้าง..."
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                />
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => router.push(`/admin/jobs/${selectedJob.id}`)}
                  className="flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 px-4 py-2.5 text-xs font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <span>รายละเอียดเต็ม</span>
                  <ExternalLink className="h-3 w-3" />
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2.5 text-xs font-semibold shadow-md shadow-brand-primary/10 transition-colors"
                >
                  {isUpdating ? 'กำลังบันทึก...' : 'บันทึกสถานะ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DndContext>
  );
}

/* --- Sub Component: Kanban Column --- */
function KanbanColumn({
  column,
  jobs,
  isSuperAdmin,
  onCardClick,
  onCardDoubleClick,
  onStatusChange,
}: {
  column: { id: Status; title: string; colorClass: string; cardBorderClass: string };
  jobs: any[];
  isSuperAdmin: boolean;
  onCardClick: (job: any) => void;
  onCardDoubleClick: (jobId: string) => void;
  onStatusChange: (id: string, newStatus: Status, note?: string) => Promise<void>;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col w-80 shrink-0 rounded-2xl border transition-all ${
        isOver
          ? 'border-brand-primary bg-cyan-500/5 dark:bg-cyan-500/10 shadow-lg scale-[1.01]'
          : 'border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/30'
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200/50 dark:border-slate-800/50">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${column.colorClass}`}>
            {column.title}
          </span>
        </div>
        <span className="text-xs font-bold text-gray-400 dark:text-slate-500">{jobs.length} รายการ</span>
      </div>

      {/* Column Cards Container */}
      <div className="flex-1 p-3 space-y-3 overflow-y-auto max-h-[calc(100vh-280px)] min-h-[400px]">
        {jobs.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-gray-200 dark:border-slate-800 text-xs text-gray-400 font-medium">
            ลากวางงานรถยนต์มาวางที่นี่
          </div>
        ) : (
          jobs.map((job) => (
            <KanbanCard
              key={job.id}
              job={job}
              column={column}
              isSuperAdmin={isSuperAdmin}
              onClick={() => onCardClick(job)}
              onDoubleClick={() => onCardDoubleClick(job.id)}
              onStatusChange={onStatusChange}
            />
          ))
        )}
      </div>
    </div>
  );
}

/* --- Sub Component: Kanban Card --- */
function KanbanCard({
  job,
  column,
  isSuperAdmin,
  onClick,
  onDoubleClick,
  onStatusChange,
}: {
  job: any;
  column: { id: Status; title: string; cardBorderClass: string };
  isSuperAdmin: boolean;
  onClick: () => void;
  onDoubleClick: () => void;
  onStatusChange: (id: string, newStatus: Status, note?: string) => Promise<void>;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: job.id,
  });

  // Apply visual dragging transformation using absolute inline styles
  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 50,
      }
    : undefined;

  const thDate = new Date(job.receivedAt).toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const STATUS_ORDER = [
    Status.WAITING_FOR_REPAIR,
    Status.REPAIRING,
    Status.REPAIR_COMPLETED,
    Status.CAR_WASH,
    Status.WAITING_FOR_DELIVERY,
    Status.DELIVERED
  ];

  const currentIdx = STATUS_ORDER.indexOf(job.currentStatus);
  const nextStatus = currentIdx < STATUS_ORDER.length - 1 ? STATUS_ORDER[currentIdx + 1] : null;

  const handleNextProcess = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Stop click propagation to prevent opening the modal
    if (!nextStatus) return;
    
    const nextTitle = COLUMNS.find(c => c.id === nextStatus)?.title || '';
    const note = `อัปเดตด่วนข้ามขั้นตอนสู่สถานะ [${nextTitle}]`;
    
    try {
      await onStatusChange(job.id, nextStatus, note);
      toast.success(`ย้ายงานไปยัง [${nextTitle}] เรียบร้อย`);
    } catch (err) {
      console.error(err);
      toast.error('ไม่สามารถอัปเดตสถานะด่วนได้');
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`group select-none relative bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing hover-scale ${
        column.cardBorderClass
      } ${isDragging ? 'opacity-50 border-brand-primary border-dashed ring-2 ring-brand-primary/20' : ''}`}
    >
      {/* Drag handle listener wrapped around the entire card metadata, allowing easy dragging */}
      <div {...listeners} {...attributes} className="absolute top-2 right-2 p-1 text-gray-300 dark:text-slate-600 hover:text-brand-primary dark:hover:text-brand-primary rounded cursor-grab">
        <ArrowRightLeft className="h-3 w-3" />
      </div>

      {/* Tracking and Branch */}
      <div className="flex flex-col gap-1 pr-6 mb-2">
        <span className="text-[10px] font-bold text-gray-400 tracking-wider">
          {job.trackingCode}
        </span>
        {isSuperAdmin && (
          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-brand-primary uppercase mt-0.5">
            <Warehouse className="h-2.5 w-2.5" />
            {job.serviceCenter.name.replace('Gold Integrate ', '')}
          </span>
        )}
      </div>

      {/* License plate */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-black text-gray-900 dark:text-white">
          {job.plateNumber}
        </span>
        <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-slate-700/50 px-1.5 py-0.5 rounded">
          {job.plateProvince}
        </span>
      </div>

      {/* Car Model & Color */}
      <div className="text-xs font-semibold text-gray-600 dark:text-slate-350 mb-3">
        {job.carModel}{job.carColor ? ` (${job.carColor})` : ''}
      </div>

      {/* Divider */}
      <div className="border-t border-gray-100 dark:border-slate-700/40 my-2.5" />

      {/* Customer details */}
      <div className="space-y-1.5 text-[11px] text-gray-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5 text-gray-400 shrink-0" />
          <span className="font-medium truncate">{job.customerName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Phone className="h-3.5 w-3.5 text-gray-400 shrink-0" />
          <span className="font-semibold">{job.customerPhone}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
          <span>รับเข้า: {thDate}</span>
        </div>
        {job.note && (
          <div className="flex items-center gap-1.5 pt-1">
            <MessageSquare className="h-3.5 w-3.5 text-gray-400 shrink-0" />
            <span className="italic truncate max-w-[200px]" title={job.note}>
              {job.note}
            </span>
          </div>
        )}
      </div>

      {/* Footer / Assigned Staff & Direct Process Transition */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-gray-100 dark:border-slate-700/40 pt-2.5 mt-3 gap-2 text-[10px] text-gray-400 font-semibold">
        <div className="flex flex-wrap items-center gap-2">
          {/* Staff Info */}
          <div className="flex items-center gap-1">
            <div className="h-4.5 w-4.5 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary">
              <User className="h-2.5 w-2.5" />
            </div>
            <span className="truncate max-w-[100px]" title={job.assignedStaff?.name || 'ยังไม่มอบหมาย'}>
              {job.assignedStaff?.name || 'ยังไม่มอบหมาย'}
            </span>
          </div>

          {/* Quick next process button */}
          {nextStatus && (
            <button
              onClick={handleNextProcess}
              className="px-2 py-1 bg-brand-primary hover:bg-brand-primary-hover text-white text-[9px] font-black rounded-lg transition-colors flex items-center gap-0.5 cursor-pointer shadow-sm shadow-brand-primary/10"
              title={`เปลี่ยนสถานะด่วนเป็น: ${COLUMNS.find(c => c.id === nextStatus)?.title}`}
            >
              <span>{COLUMNS.find(c => c.id === nextStatus)?.title}</span>
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
        </div>

        <span className="text-brand-primary opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 self-end sm:self-auto cursor-pointer">
          กดคลิกอัปเดต <ChevronRight className="h-2.5 w-2.5" />
        </span>
      </div>
    </div>
  );
}
