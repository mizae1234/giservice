'use client';

import React, { useState } from 'react';
import Logo from '@/components/Logo';
import { toast } from 'react-hot-toast';
import { useUiStore } from '@/store/uiStore';
import { Status } from '@prisma/client';
import {
  Search,
  Car,
  Calendar,
  CheckCircle,
  Clock,
  ShieldCheck,
  ChevronRight,
  Sun,
  Moon,
  AlertCircle,
  Loader2,
} from 'lucide-react';

interface PublicJobData {
  id: string;
  trackingCode: string;
  plateNumber: string;
  plateProvince: string;
  carModel: string;
  vinNo: string | null;
  receivedAt: string;
  completedAt: string | null;
  deliveredAt: string | null;
  currentStatus: Status;
  statusMessage: string;
  statusLogs: {
    id: string;
    createdAt: string;
    oldStatus: Status;
    newStatus: Status;
    statusMessage: string;
  }[];
}

// 6 tracking steps mapping
const TRACKING_STEPS: { id: Status; label: string; desc: string }[] = [
  { id: Status.WAITING_FOR_REPAIR, label: 'รอเข้าซ่อม', desc: 'รถอยู่ในคิวรอตรวจซ่อม' },
  { id: Status.REPAIRING, label: 'กำลังซ่อม', desc: 'อยู่ระหว่างดำเนินการซ่อม' },
  { id: Status.REPAIR_COMPLETED, label: 'ซ่อมเสร็จสิ้น', desc: 'งานซ่อมบำรุงเสร็จเรียบร้อย' },
  { id: Status.CAR_WASH, label: 'ทำความสะอาด', desc: 'ล้างดูดฝุ่นทำความสะอาดรถ' },
  { id: Status.WAITING_FOR_DELIVERY, label: 'รอส่งมอบ', desc: 'รถพร้อมรอส่งมอบให้ลูกค้า' },
  { id: Status.DELIVERED, label: 'ส่งมอบสำเร็จ', desc: 'ส่งคืนรถให้ลูกค้าเรียบร้อย' },
];

export default function PublicTrackingPage() {
  const { theme, toggleTheme } = useUiStore();

  // Search fields
  const [plateNumber, setPlateNumber] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [jobData, setJobData] = useState<PublicJobData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setJobData(null);

    if (!plateNumber.trim() || !phoneLast4.trim()) {
      toast.error('กรุณากรอกเลขทะเบียนรถและเบอร์โทรศัพท์ 4 ตัวท้ายให้ครบถ้วน');
      return;
    }

    setLoading(true);

    try {
      const params = new URLSearchParams();
      params.append('plateNumber', plateNumber.trim());
      params.append('phoneLast4', phoneLast4.trim());

      const res = await fetch(`/api/track?${params.toString()}`);
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'ไม่พบข้อมูลรถยนต์ที่ระบุ');
      }

      const data = await res.json();
      setJobData(data);
      toast.success('ดึงข้อมูลสถานะสำเร็จ');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการค้นหา');
      toast.error(err.message || 'ค้นหาไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const getStepIndex = (status: Status) => {
    return TRACKING_STEPS.findIndex((s) => s.id === status);
  };

  const activeStepIdx = jobData ? getStepIndex(jobData.currentStatus) : -1;

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="relative min-h-screen bg-gray-50 dark:bg-slate-950 text-gray-800 dark:text-slate-100 transition-colors duration-200">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-brand-primary/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-brand-primary/5 blur-[100px] pointer-events-none" />

      {/* Floating Theme switcher */}
      <div className="absolute top-6 right-6">
        <button
          onClick={toggleTheme}
          className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors focus:outline-none shadow-sm cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5" />}
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12 md:py-20 space-y-8 relative z-10">
        
        {/* Logo and Brand */}
        <div className="flex flex-col items-center justify-center text-center">
          <Logo layout="vertical" size="md" />
          <h2 className="text-xl font-bold tracking-wide mt-4">ระบบติดตามสถานะรถยนต์ลูกค้า</h2>
          <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
            เช็คสถานะการซ่อมบำรุงรถยนต์ของคุณได้ง่ายๆ แบบเรียลไทม์
          </p>
        </div>

        {/* Search Card Container */}
        <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 shadow-xl rounded-2xl p-6 transition-colors duration-200">
          <form onSubmit={handleSearch} className="space-y-4">
            <h3 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5 mb-2">
              <Search className="h-4 w-4 text-brand-primary" />
              <span>ระบุข้อมูลเพื่อค้นหาสถานะรถยนต์</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Plate Number */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 dark:text-slate-400">เลขทะเบียนรถ *</label>
                <input
                  type="text"
                  placeholder="เช่น กข 1234 (ไม่ต้องเว้นวรรคเยอะ)"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 px-4 text-xs outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                  required
                />
              </div>

              {/* Phone Last 4 */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 dark:text-slate-400">เบอร์โทรผู้ติดต่อ 4 ตัวท้าย *</label>
                <input
                  type="text"
                  placeholder="เช่น 5678"
                  value={phoneLast4}
                  onChange={(e) => setPhoneLast4(e.target.value)}
                  maxLength={4}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 px-4 text-xs outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                  required
                />
              </div>
            </div>

            <p className="text-[10px] text-gray-400">
              * ความปลอดภัยสูง: ต้องระบุเลขทะเบียนรถควบคู่กับเบอร์โทรศัพท์ผู้ติดต่อ 4 ตัวท้าย เพื่อเข้าถึงสถานะ
            </p>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white py-3 px-4 text-xs font-semibold shadow-lg shadow-brand-primary/10 transition-colors disabled:opacity-75 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  <span>กำลังค้นหาประวัติการซ่อม...</span>
                </>
              ) : (
                <>
                  <Search className="h-4.5 w-4.5" />
                  <span>ตรวจสอบสถานะ</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl p-4 flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span className="text-xs font-semibold">{errorMsg}</span>
          </div>
        )}

        {/* TRACKING PROGRESS DISPLAY CARD */}
        {jobData && (
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-850 shadow-xl rounded-2xl p-6 md:p-8 space-y-8 animate-in fade-in duration-300">
            
            {/* Info bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-850 pb-4">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-gray-400 tracking-wider">ระบบรับรถเข้าเรียบร้อย</span>
                <h3 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
                  <Car className="h-5 w-5 text-brand-primary" />
                  <span>{jobData.plateNumber}</span>
                  <span className="text-xs font-bold text-gray-400 bg-gray-50 dark:bg-slate-800 px-2 py-0.5 rounded-lg border dark:border-slate-700/50">
                    {jobData.plateProvince}
                  </span>
                </h3>
                <p className="text-xs font-semibold text-gray-600 dark:text-slate-350">
                  {jobData.carModel}{jobData.vinNo ? ` (เลขตัวถัง: ${jobData.vinNo})` : ''}
                </p>
              </div>

              <div className="text-left sm:text-right space-y-1">
                <span className="text-[10px] text-gray-400 block">รหัสติดตาม (Tracking Code)</span>
                <span className="text-base font-mono font-black text-brand-primary tracking-wide block">
                  {jobData.trackingCode}
                </span>
              </div>
            </div>

            {/* Current Status Message Display */}
            <div className="bg-brand-primary/10 border border-brand-primary/20 rounded-2xl p-4 flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-brand-primary shrink-0 animate-pulse" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-brand-primary uppercase tracking-wider">สถานะล่าสุด</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5">{jobData.statusMessage}</p>
              </div>
            </div>

            {/* Visual Steps Checkpoints Progress Bar */}
            <div className="space-y-6">
              <span className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block">ความคืบหน้าการทำงาน (Progress Checklist)</span>
              
              {/* Horizontal steps display on md, list view on mobile */}
              <div className="hidden md:flex items-center justify-between relative">
                {/* Horizontal Progress line */}
                <div className="absolute top-5 left-8 right-8 h-1 bg-gray-100 dark:bg-slate-800 -z-10" />
                <div
                  style={{ width: `${(activeStepIdx / (TRACKING_STEPS.length - 1)) * 100}%` }}
                  className="absolute top-5 left-8 right-8 h-1 bg-brand-primary -z-10 transition-all duration-1000"
                />

                {TRACKING_STEPS.map((step, idx) => {
                  const isDone = idx < activeStepIdx;
                  const isActive = idx === activeStepIdx;
                  const isFuture = idx > activeStepIdx;

                  return (
                    <div key={step.id} className="flex flex-col items-center text-center max-w-[120px] flex-1">
                      <div className={`h-10 w-10 rounded-full border-4 flex items-center justify-center transition-all ${
                        isDone
                          ? 'bg-brand-primary border-brand-primary text-white'
                          : isActive
                          ? 'bg-white dark:bg-slate-900 border-brand-primary text-brand-primary scale-110 shadow-lg shadow-brand-primary/20'
                          : 'bg-white dark:bg-slate-900 border-gray-100 dark:border-slate-800 text-gray-300'
                      }`}>
                        {isDone ? (
                          <CheckCircle className="h-5 w-5 fill-white text-brand-primary" />
                        ) : (
                          <span className="text-xs font-black">{idx + 1}</span>
                        )}
                      </div>
                      <span className={`text-[10px] font-bold mt-2 truncate w-full ${
                        isActive ? 'text-brand-primary' : isDone ? 'text-gray-900 dark:text-slate-350' : 'text-gray-400'
                      }`}>
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Mobile checklist view */}
              <div className="md:hidden space-y-4">
                {TRACKING_STEPS.map((step, idx) => {
                  const isDone = idx < activeStepIdx;
                  const isActive = idx === activeStepIdx;

                  return (
                    <div
                      key={step.id}
                      className={`flex items-center gap-3 border rounded-xl p-3 transition-colors ${
                        isActive
                          ? 'border-brand-primary bg-cyan-500/5'
                          : isDone
                          ? 'border-gray-250 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-900/10'
                          : 'border-gray-100 dark:border-slate-850 opacity-60'
                      }`}
                    >
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 ${
                        isDone
                          ? 'bg-brand-primary text-white'
                          : isActive
                          ? 'border-2 border-brand-primary text-brand-primary font-bold'
                          : 'border border-gray-200 dark:border-slate-800 text-gray-300'
                      }`}>
                        {isDone ? <CheckCircle className="h-4.5 w-4.5 fill-white text-brand-primary" /> : <span className="text-xs">{idx + 1}</span>}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold ${isActive ? 'text-brand-primary' : 'text-gray-900 dark:text-white'}`}>
                          {step.label}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Public Timeline details */}
            <div className="border-t border-gray-105 dark:border-slate-850 pt-6 space-y-4">
              <span className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-wider block">
                บันทึกการเดินทางของรถยนต์ (Timeline Logs)
              </span>

              <div className="relative pl-5 border-l border-gray-150 dark:border-slate-800 space-y-6 ml-2">
                {jobData.statusLogs.map((log) => (
                  <div key={log.id} className="relative">
                    <span className="absolute -left-[28px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-white dark:bg-slate-900 ring-2 ring-gray-200 dark:ring-slate-800 text-brand-primary">
                      <ChevronRight className="h-3 w-3" />
                    </span>
                    <div className="bg-gray-50/50 dark:bg-slate-900/30 rounded-xl p-3 border border-gray-100 dark:border-slate-850/60 flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold text-brand-primary">{log.statusMessage}</span>
                        <p className="text-xs text-gray-400 font-semibold mt-1">
                          {TRACKING_STEPS.find((s) => s.id === log.newStatus)?.desc || ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-gray-400 font-semibold shrink-0">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDate(log.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
