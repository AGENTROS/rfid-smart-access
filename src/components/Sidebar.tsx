'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Activity, 
  Users, 
  CreditCard, 
  Calendar, 
  Cpu, 
  FileBarChart2, 
  Settings, 
  Play, 
  Square,
  Sparkles,
  ShieldAlert
} from 'lucide-react';
import { useAppState } from '@/lib/store';

export default function Sidebar() {
  const pathname = usePathname();
  const { 
    simulationActive, 
    setSimulationActive, 
    systemMode, 
    setSystemMode, 
    deviceConnection 
  } = useAppState();

  const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Live Monitoring', href: '/monitoring', icon: Activity },
    { name: 'Security Alerts', href: '/security-alerts', icon: ShieldAlert },
    { name: 'User Directory', href: '/users', icon: Users },
    { name: 'RFID Cards', href: '/cards', icon: CreditCard },
    { name: 'Attendance Sheet', href: '/attendance', icon: Calendar },
    { name: 'ESP32 Devices', href: '/devices', icon: Cpu },
    { name: 'Reports Builder', href: '/reports', icon: FileBarChart2 },
    { name: 'System Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 z-30 border-r border-[#222235] bg-[#0A0A10]/95 backdrop-blur-xl flex flex-col justify-between p-4">
      <div>
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-2 py-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-white tracking-tight leading-none">Apex RFID</h1>
            <span className="text-[10px] text-blue-400 font-medium tracking-wider uppercase">Access System</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-blue-600/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_-3px_rgba(37,99,235,0.15)]'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
                  isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                }`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* System Mode Footer */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#161625]/60 to-[#0F0F1A]/80 border border-[#27273C] space-y-3">
        <div className="space-y-1">
          <span className="text-[10px] font-semibold text-slate-450 uppercase tracking-wider block">Operation Mode</span>
          <div className="grid grid-cols-2 gap-1 bg-black/45 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setSystemMode('simulation')}
              className={`py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${
                systemMode === 'simulation'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              Simulation
            </button>
            <button
              onClick={() => setSystemMode('hardware')}
              className={`py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${
                systemMode === 'hardware'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-450 hover:text-slate-200'
              }`}
            >
              Hardware
            </button>
          </div>
        </div>

        {systemMode === 'simulation' ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-350">Local Simulator</span>
              <span className={`w-2 h-2 rounded-full ${simulationActive ? 'bg-emerald-500 ping-glow-green' : 'bg-slate-650'}`} />
            </div>
            
            <button
              onClick={() => setSimulationActive(!simulationActive)}
              className={`w-full py-1.5 px-3 rounded-xl text-[10px] font-semibold flex items-center justify-center gap-1.5 border transition-all duration-200 cursor-pointer ${
                simulationActive
                  ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border-rose-500/20'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-450 border-emerald-500/20'
              }`}
            >
              {simulationActive ? 'Halt Ticker' : 'Launch Ticker'}
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-slate-350">ESP32 Client</span>
              <span className={`w-2 h-2 rounded-full ${
                deviceConnection.connectionStatus === 'connected'
                  ? 'bg-emerald-500 ping-glow-green'
                  : (deviceConnection.connectionStatus === 'waiting' ? 'bg-amber-500 animate-pulse' : 'bg-rose-500')
              }`} />
            </div>
            <p className="text-[9px] text-slate-500 leading-normal">
              {deviceConnection.connectionStatus === 'connected'
                ? 'Device Connected. Logging active swipes.'
                : (deviceConnection.connectionStatus === 'waiting' 
                  ? 'Waiting for ESP32 Connection...' 
                  : 'Client Disconnected.')}
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
