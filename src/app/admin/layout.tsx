'use client';

import React from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { useUiStore } from '@/store/uiStore';
import {
  LayoutDashboard,
  Users,
  Warehouse,
  PlusCircle,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  ExternalLink,
} from 'lucide-react';

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
  roles: string[];
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen, toggleSidebar, theme, toggleTheme } = useUiStore();

  if (status === 'loading') {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-gray-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-primary border-t-transparent"></div>
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">กำลังโหลดระบบ...</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return null; // Route protection handled by middleware, will redirect to /login
  }

  const user = session.user;

  // Sidebar links definition
  const menuItems: SidebarItem[] = [
    {
      name: 'บอร์ดงานและข้อมูล',
      href: '/admin',
      icon: LayoutDashboard,
      roles: ['SUPER_ADMIN', 'CENTER_ADMIN', 'STAFF'],
    },
    {
      name: 'ลงทะเบียนรับรถใหม่',
      href: '/admin/jobs/new',
      icon: PlusCircle,
      roles: ['SUPER_ADMIN', 'CENTER_ADMIN', 'STAFF'],
    },
    {
      name: 'จัดการพนักงาน',
      href: '/admin/users',
      icon: Users,
      roles: ['SUPER_ADMIN', 'CENTER_ADMIN'],
    },
    {
      name: 'จัดการศูนย์บริการ',
      href: '/admin/service-centers',
      icon: Warehouse,
      roles: ['SUPER_ADMIN'],
    },
  ];

  const roleNameTh: Record<string, string> = {
    SUPER_ADMIN: 'ผู้ดูแลระบบสูงสุด',
    CENTER_ADMIN: 'ผู้จัดการศูนย์บริการ',
    STAFF: 'พนักงานประจำศูนย์',
  };

  const activeBranch = user.serviceCenterName || 'ทุกศูนย์บริการ (ส่วนกลาง)';

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-slate-900 text-gray-800 dark:text-slate-100 transition-colors duration-200">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-brand-secondary text-white transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex h-20 items-center justify-between px-6 border-b border-gray-700/50 bg-gray-900/40">
          <Logo layout="horizontal" size="sm" themeColor="dark" />
          <button
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-800 hover:text-white lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Sidebar Branch Details */}
        <div className="px-6 py-4 border-b border-gray-700/30 bg-gray-900/20">
          <p className="text-[11px] text-gray-400 uppercase tracking-widest font-semibold">ศูนย์บริการของคุณ</p>
          <p className="text-sm font-semibold text-brand-primary truncate mt-1">{activeBranch}</p>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 space-y-1 px-4 py-6">
          {menuItems.map((item) => {
            const hasAccess = item.roles.includes(user.role);
            if (!hasAccess) return null;

            const isActive =
              pathname === item.href ||
              (item.href !== '/admin' && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20'
                    : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                }`}
              >
                <item.icon
                  className={`h-5 w-5 shrink-0 transition-transform group-hover:scale-110 ${
                    isActive ? 'text-white' : 'text-gray-400 group-hover:text-white'
                  }`}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer / User Profile */}
        <div className="border-t border-gray-700/50 p-4 bg-gray-900/30 space-y-3">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary/25 border border-brand-primary/30">
              <span className="text-sm font-bold text-brand-primary">{user.name?.charAt(0) || 'U'}</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold truncate">{user.name}</span>
              <span className="text-[10px] text-gray-400 font-medium truncate mt-0.5">
                {roleNameTh[user.role] || user.role}
              </span>
            </div>
          </div>

          <Link
            href="/track"
            target="_blank"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-700 hover:border-gray-600 px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-gray-800 hover:text-white transition-all"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>หน้าติดตามสาธารณะ</span>
          </Link>

          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Panel Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="flex h-20 items-center justify-between border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-800/50 px-6 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleSidebar}
              className="rounded-xl border border-gray-200 dark:border-slate-700 p-2 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 lg:hidden focus:outline-none"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden lg:block">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                ระบบจัดการศูนย์บริการ Gold Integrate
              </h2>
            </div>
            <div className="block lg:hidden">
              <Logo layout="icon-only" size="sm" />
            </div>
          </div>

          {/* Right Header actions */}
          <div className="flex items-center gap-4">
            {/* Theme switcher */}
            <button
              onClick={toggleTheme}
              className="rounded-xl border border-gray-200 dark:border-slate-700 p-2.5 text-gray-500 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors focus:outline-none"
              title={theme === 'dark' ? 'เปลี่ยนเป็นโหมดสว่าง' : 'เปลี่ยนเป็นโหมดมืด'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Quick Action (Register Job) */}
            <Link
              href="/admin/jobs/new"
              className="hidden md:flex items-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-4 py-2.5 text-sm font-semibold shadow-sm shadow-brand-primary/10 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              <span>รับรถเข้าใหม่</span>
            </Link>
          </div>
        </header>

        {/* Page Content viewport */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
