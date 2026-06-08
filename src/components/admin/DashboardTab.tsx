'use client';

import React from 'react';
import { Status, ServiceJob } from '@prisma/client';
import {
  Car,
  CheckCircle2,
  Clock,
  Settings,
  ShieldCheck,
  TrendingUp,
  Warehouse,
} from 'lucide-react';

interface DashboardTabProps {
  jobs: (ServiceJob & {
    serviceCenter: { name: string; code: string };
    assignedStaff: { name: string; email: string } | null;
  })[];
  userRole: string;
}

export default function DashboardTab({ jobs, userRole }: DashboardTabProps) {
  const isSuperAdmin = userRole === 'SUPER_ADMIN';

  // 1. Calculations for widgets
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const jobsToday = jobs.filter((j) => {
    const d = new Date(j.createdAt);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  });

  const repairingJobs = jobs.filter((j) => j.currentStatus === Status.REPAIRING);
  const waitingDeliveryJobs = jobs.filter((j) => j.currentStatus === Status.WAITING_FOR_DELIVERY);
  const deliveredJobs = jobs.filter((j) => j.currentStatus === Status.DELIVERED);

  // 2. Status distribution for donut chart
  const statusCounts: Record<Status, number> = {
    WAITING_FOR_REPAIR: 0,
    REPAIRING: 0,
    REPAIR_COMPLETED: 0,
    CAR_WASH: 0,
    WAITING_FOR_DELIVERY: 0,
    DELIVERED: 0,
  };

  jobs.forEach((j) => {
    if (statusCounts[j.currentStatus] !== undefined) {
      statusCounts[j.currentStatus]++;
    }
  });

  const totalJobs = jobs.length || 1;

  const statusColors: Record<Status, string> = {
    WAITING_FOR_REPAIR: '#EF4444', // Red
    REPAIRING: '#F87171',         // Soft Red
    REPAIR_COMPLETED: '#DC2626',   // Dark Red
    CAR_WASH: '#0284C7',           // Blue
    WAITING_FOR_DELIVERY: '#F59E0B', // Yellow
    DELIVERED: '#10B981',          // Green
  };

  const statusLabels: Record<Status, string> = {
    WAITING_FOR_REPAIR: 'รอเข้าซ่อม',
    REPAIRING: 'อยู่ระหว่างซ่อม',
    REPAIR_COMPLETED: 'ซ่อมเสร็จ',
    CAR_WASH: 'ล้างรถ',
    WAITING_FOR_DELIVERY: 'รอส่งมอบ',
    DELIVERED: 'ส่งมอบสำเร็จ',
  };

  // 3. Monthly Jobs (last 6 months)
  const monthlyData: Record<string, number> = {};
  const monthNamesTh = [
    'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
    'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
  ];

  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(today.getMonth() - i);
    const label = `${monthNamesTh[d.getMonth()]} ${d.getFullYear() + 543}`; // Buddhist year
    monthlyData[label] = 0;
  }

  jobs.forEach((j) => {
    const d = new Date(j.createdAt);
    const label = `${monthNamesTh[d.getMonth()]} ${d.getFullYear() + 543}`;
    if (monthlyData[label] !== undefined) {
      monthlyData[label]++;
    }
  });

  // 4. Branch Distribution (Only for SUPER_ADMIN)
  const branchCounts: Record<string, { count: number; name: string }> = {};
  if (isSuperAdmin) {
    jobs.forEach((j) => {
      const bName = j.serviceCenter.name.replace('Gold Integrate ', '');
      if (!branchCounts[j.serviceCenterId]) {
        branchCounts[j.serviceCenterId] = { count: 0, name: bName };
      }
      branchCounts[j.serviceCenterId].count++;
    });
  }

  // 5. SLA Calculation (Target: complete repair in 24h)
  const slaTargetMs = 24 * 3600 * 1000; // 24 Hours
  let compliantCount = 0;
  let hasDeliveredCompleted = 0;

  jobs.forEach((j) => {
    if (j.completedAt) {
      hasDeliveredCompleted++;
      const duration = new Date(j.completedAt).getTime() - new Date(j.receivedAt).getTime();
      if (duration <= slaTargetMs) {
        compliantCount++;
      }
    }
  });

  const slaPercentage = hasDeliveredCompleted > 0
    ? Math.round((compliantCount / hasDeliveredCompleted) * 100)
    : 100; // default 100% compliance

  // Average time to deliver
  let totalDeliveryTimeMs = 0;
  let deliveredCount = 0;
  jobs.forEach((j) => {
    if (j.deliveredAt) {
      deliveredCount++;
      totalDeliveryTimeMs += new Date(j.deliveredAt).getTime() - new Date(j.receivedAt).getTime();
    }
  });

  const avgDeliveryDays = deliveredCount > 0
    ? (totalDeliveryTimeMs / (3600 * 24000)).toFixed(1)
    : '0.0';

  // Render SVG Donut Chart for Statuses
  const renderDonutChart = () => {
    let accumulatedAngle = 0;
    const radius = 35;
    const strokeWidth = 14;
    const center = 50;
    const circumference = 2 * Math.PI * radius;

    const segments = Object.entries(statusCounts)
      .map(([status, count]) => {
        if (count === 0) return null;
        const percentage = count / totalJobs;
        const strokeDasharray = `${percentage * circumference} ${circumference}`;
        const strokeDashoffset = `${-accumulatedAngle * circumference}`;
        accumulatedAngle += percentage;

        return {
          status,
          color: statusColors[status as Status],
          strokeDasharray,
          strokeDashoffset,
          percentage: Math.round(percentage * 100),
          count,
        };
      })
      .filter(Boolean);

    if (segments.length === 0) {
      return (
        <div className="flex h-48 items-center justify-center text-sm text-gray-400">
          ไม่มีข้อมูลสำหรับการแสดงกราฟ
        </div>
      );
    }

    return (
      <div className="flex flex-col md:flex-row items-center gap-6 justify-center">
        {/* SVG Circle */}
        <div className="relative w-44 h-44">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx={center}
              cy={center}
              r={radius}
              stroke={themeColorBorder()}
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {segments.map((seg, idx) => (
              <circle
                key={idx}
                cx={center}
                cy={center}
                r={radius}
                stroke={seg!.color}
                strokeWidth={strokeWidth}
                strokeDasharray={seg!.strokeDasharray}
                strokeDashoffset={seg!.strokeDashoffset}
                strokeLinecap="butt"
                fill="transparent"
                className="transition-all duration-500 hover:scale-105 origin-center"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold">{jobs.length}</span>
            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-wider">
              งานทั้งหมด
            </span>
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          {segments.map((seg, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: seg!.color }} />
              <span className="text-gray-600 dark:text-slate-400 truncate max-w-[100px]">
                {statusLabels[seg!.status as Status]}
              </span>
              <span className="font-semibold ml-auto">
                {seg!.count} ({seg!.percentage}%)
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Helper for background border
  const themeColorBorder = () => {
    return '#E5E7EB';
  };

  // SVG Bar Chart for Monthly Jobs
  const renderMonthlyChart = () => {
    const dataEntries = Object.entries(monthlyData);
    const maxVal = Math.max(...dataEntries.map(([, count]) => count), 5); // min axis limit is 5
    const chartHeight = 140;

    return (
      <div className="w-full">
        <div className="flex h-[160px] items-end justify-between gap-2 border-b border-gray-200 dark:border-slate-800 pb-2 px-1">
          {dataEntries.map(([label, count], idx) => {
            const barHeight = (count / maxVal) * chartHeight;
            return (
              <div key={idx} className="flex flex-col items-center flex-1 group">
                <span className="text-[10px] font-bold text-brand-primary opacity-0 group-hover:opacity-100 transition-opacity mb-1">
                  {count} งาน
                </span>
                <div
                  style={{ height: `${barHeight || 4}px` }}
                  className={`w-full rounded-t-lg transition-all duration-500 ${
                    count > 0 ? 'bg-gradient-to-t from-brand-primary to-cyan-400' : 'bg-gray-100 dark:bg-slate-800'
                  } group-hover:brightness-110`}
                />
                <span className="text-[9px] text-gray-400 font-semibold mt-2 truncate w-full text-center">
                  {label.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-[10px] text-gray-400 font-semibold px-1 mt-1">
          <span>{dataEntries[0]?.[0]}</span>
          <span>{dataEntries[dataEntries.length - 1]?.[0]}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4 Summary Widgets */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Widget 1: Today incoming */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-4 rounded-2xl shadow-sm flex items-center gap-4 hover-scale">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary">
            <Car className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-400 dark:text-slate-400 tracking-wider">รถเข้าวันนี้</p>
            <p className="text-xl font-bold mt-1 text-gray-900 dark:text-white">{jobsToday.length}</p>
          </div>
        </div>

        {/* Widget 2: Repairing */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-4 rounded-2xl shadow-sm flex items-center gap-4 hover-scale">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 border border-red-500/20 text-red-500">
            <Settings className="h-6 w-6 animate-spin-slow" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-400 dark:text-slate-400 tracking-wider">กำลังซ่อมอยู่</p>
            <p className="text-xl font-bold mt-1 text-gray-900 dark:text-white">{repairingJobs.length}</p>
          </div>
        </div>

        {/* Widget 3: Ready to deliver */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-4 rounded-2xl shadow-sm flex items-center gap-4 hover-scale">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500">
            <Clock className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-400 dark:text-slate-400 tracking-wider">รอส่งมอบ</p>
            <p className="text-xl font-bold mt-1 text-gray-900 dark:text-white">{waitingDeliveryJobs.length}</p>
          </div>
        </div>

        {/* Widget 4: Delivered successfully */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-4 rounded-2xl shadow-sm flex items-center gap-4 hover-scale">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-gray-400 dark:text-slate-400 tracking-wider">ส่งมอบแล้ว</p>
            <p className="text-xl font-bold mt-1 text-gray-900 dark:text-white">{deliveredJobs.length}</p>
          </div>
        </div>
      </div>

      {/* Main Charts Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Status Donut */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400">สัดส่วนตามสถานะ (Status Distribution)</h3>
            <span className="text-[10px] font-bold text-gray-400 border border-gray-200 dark:border-slate-700 rounded-lg px-2 py-1">สดจริง</span>
          </div>
          {renderDonutChart()}
        </div>

        {/* Chart 2: SLA Performance Gauge */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400">ตัวชี้วัดความเร็วบริการ (SLA Summary)</h3>
            <p className="text-xs text-gray-400 mt-1">เกณฑ์ซ่อมเสร็จภายใน 24 ชม.</p>
          </div>
          
          <div className="flex flex-col items-center justify-center py-4">
            <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" stroke="#f3f4f6" strokeWidth="10" fill="transparent" className="dark:stroke-slate-700" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - slaPercentage / 100)}`}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-2xl font-black text-emerald-500">{slaPercentage}%</span>
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">ผ่านเกณฑ์</span>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-slate-700 pt-4 flex justify-between text-center">
            <div className="flex-1 border-r border-gray-100 dark:border-slate-700">
              <p className="text-[10px] font-semibold text-gray-400">เฉลี่ยเวลาส่งมอบ</p>
              <p className="text-base font-bold text-brand-primary mt-1">{avgDeliveryDays} วัน</p>
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-semibold text-gray-400">ปิดงานสำเร็จ</p>
              <p className="text-base font-bold text-emerald-500 mt-1">{deliveredCount} รายการ</p>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Monthly Statistics and Branch distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend bar chart */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="h-4 w-4 text-brand-primary" />
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400">สถิติปริมาณงาน 6 เดือนย้อนหลัง</h3>
          </div>
          {renderMonthlyChart()}
        </div>

        {/* Branch distribution (SUPER_ADMIN) or Branch Info (CENTER_ADMIN) */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 p-6 rounded-2xl shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <Warehouse className="h-4 w-4 text-brand-primary" />
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400">
              {isSuperAdmin ? 'เปรียบเทียบปริมาณงานศูนย์บริการ' : 'สรุปข้อมูลสถานะศูนย์บริการของคุณ'}
            </h3>
          </div>

          {isSuperAdmin ? (
            <div className="space-y-4">
              {Object.entries(branchCounts).length > 0 ? (
                Object.entries(branchCounts)
                  .sort((a, b) => b[1].count - a[1].count)
                  .map(([centerId, data], idx) => {
                    const pct = Math.round((data.count / totalJobs) * 100);
                    return (
                      <div key={centerId} className="space-y-2">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="truncate max-w-[200px]">{data.name}</span>
                          <span>{data.count} งาน ({pct}%)</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${
                              idx === 0
                                ? 'bg-brand-primary'
                                : idx === 1
                                ? 'bg-cyan-400'
                                : 'bg-gray-400 dark:bg-gray-500'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })
              ) : (
                <div className="text-sm text-gray-400 py-6 text-center">ไม่มีข้อมูลสำหรับการแสดงผล</div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 py-3">
              <div className="border border-gray-100 dark:border-slate-700 rounded-xl p-4 text-center">
                <p className="text-xs font-semibold text-gray-400">คิวรถปัจจุบัน</p>
                <p className="text-2xl font-black text-brand-primary mt-1">
                  {jobs.filter((j) => j.currentStatus !== Status.DELIVERED).length}
                </p>
                <span className="text-[9px] text-gray-400">ยังไม่ได้รับการส่งมอบ</span>
              </div>
              <div className="border border-gray-100 dark:border-slate-700 rounded-xl p-4 text-center">
                <p className="text-xs font-semibold text-gray-400">อัตราความสำเร็จ</p>
                <p className="text-2xl font-black text-emerald-500 mt-1">
                  {jobs.length > 0
                    ? Math.round((jobs.filter((j) => j.currentStatus === Status.DELIVERED).length / jobs.length) * 100)
                    : 100}
                  %
                </p>
                <span className="text-[9px] text-gray-400">ส่งมอบเรียบร้อย</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
