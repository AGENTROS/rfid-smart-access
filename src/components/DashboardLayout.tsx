'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import RealTimeSocketListener from './RealTimeSocketListener';
import { Cpu } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#060608] text-[#F8FAFC] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20 mx-auto animate-pulse">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <p className="text-[10px] text-slate-450 tracking-wider uppercase font-semibold">Apex Smart Access Loading...</p>
        </div>
      </div>
    );
  }

  if (isLoginPage) {
    return (
      <main className="flex-grow min-h-screen w-full bg-[#060608]">
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#060608] text-[#F8FAFC] flex">
      {/* Real-time event listener */}
      <RealTimeSocketListener />

      {/* Sidebar - fixed left */}
      <Sidebar />
      
      {/* Main Content Area - scrolled right */}
      <div className="flex-1 pl-64 flex flex-col min-h-screen">
        <Header />
        <main className="flex-grow p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
