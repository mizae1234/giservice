'use client';

import React from 'react';
import Link from 'next/link';
import Logo from '@/components/Logo';
import { useUiStore } from '@/store/uiStore';
import { Search, ShieldAlert, ChevronRight, Sun, Moon, Sparkles } from 'lucide-react';

export default function Home() {
  const { theme, toggleTheme } = useUiStore();

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-between bg-gray-50 dark:bg-slate-950 text-gray-800 dark:text-slate-100 transition-colors duration-200 overflow-hidden">
      {/* Background Gradients */}
      <div className="absolute top-[-20%] left-[-20%] w-[65%] h-[65%] rounded-full bg-brand-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[65%] h-[65%] rounded-full bg-brand-primary/5 blur-[120px] pointer-events-none" />

      {/* Floating Theme Switcher */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex justify-between items-center z-10">
        <Logo layout="horizontal" size="sm" />
        <button
          onClick={toggleTheme}
          className="rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors focus:outline-none shadow-sm cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Main content hero options */}
      <main className="flex-1 flex flex-col items-center justify-center max-w-4xl px-6 py-12 text-center z-10 w-full">
        {/* Insignia */}
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/10 border border-brand-primary/20 text-brand-primary px-3.5 py-1 text-xs font-semibold uppercase tracking-widest mb-6 animate-pulse">
          <Sparkles className="h-3 w-3 shrink-0" />
          <span>ยินดีต้อนรับสู่ระบบบริการลูกค้า</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-black text-gray-900 dark:text-white tracking-wide leading-tight">
          บริหารจัดการศูนย์ซ่อมบำรุงและ<br className="hidden sm:inline" />
          <span className="text-brand-primary">ติดตามสถานะรถยนต์คิวงาน</span>
        </h1>
        
        <p className="text-xs md:text-sm text-gray-400 dark:text-slate-400 mt-4 max-w-xl mx-auto leading-relaxed">
          เข้าถึงบอร์ดติดตามสถานะความคืบหน้าการทำงานสำหรับลูกค้า เพื่อตรวจสอบรายละเอียดคิวรถ
          หรือล็อกอินสำหรับพนักงานเพื่อเข้าจัดการใบงานบริการ
        </p>

        {/* Choice buttons card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-2xl mt-12">
          {/* Card 1: Track Status */}
          <Link
            href="/track"
            className="group relative bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-850 hover:border-brand-primary/45 rounded-2xl p-6 md:p-8 text-left shadow-md hover:shadow-lg transition-all hover-scale flex flex-col justify-between"
          >
            <div>
              <div className="h-12 w-12 rounded-xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary mb-5 group-hover:scale-110 transition-transform">
                <Search className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-gray-950 dark:text-white">ลูกค้า: ติดตามสถานะรถซ่อม</h3>
              <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
                เช็คสถานะความคืบหน้าการตรวจซ่อม ทำความสะอาด หรือคิวส่งมอบได้เรียลไทม์ โดยใช้เลขทะเบียนรถยนต์
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-brand-primary mt-6">
              <span>เช็คสถานะรถของคุณ</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>

          {/* Card 2: Staff Login */}
          <Link
            href="/login"
            className="group relative bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-850 hover:border-brand-primary/45 rounded-2xl p-6 md:p-8 text-left shadow-md hover:shadow-lg transition-all hover-scale flex flex-col justify-between"
          >
            <div>
              <div className="h-12 w-12 rounded-xl bg-gray-800/10 border border-gray-700/20 dark:bg-slate-800/40 dark:border-slate-700/50 flex items-center justify-center text-gray-700 dark:text-slate-350 mb-5 group-hover:scale-110 transition-transform">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-gray-950 dark:text-white">เจ้าหน้าที่: เข้าใช้ระบบจัดการ</h3>
              <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
                ลงทะเบียนรับรถใหม่ มอบหมายช่างซ่อมบันทึกประวัติ อัปเดตบอร์ดคิวงาน Kanban หรือสรุปแดชบอร์ดรายสาขา
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700 dark:text-slate-350 mt-6">
              <span>เข้าสู่แผงควบคุมระบบ</span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        </div>
      </main>

      {/* Footer copyright */}
      <footer className="w-full border-t border-gray-200/50 dark:border-slate-900 py-6 text-center z-10 text-[10px] text-gray-400">
        © {new Date().getFullYear()} Gold Integrate. All rights reserved. | Service Kanban Portal
      </footer>
    </div>
  );
}
