'use client';

import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Database, 
  FileSpreadsheet, 
  Wifi, 
  RefreshCw, 
  ShieldCheck, 
  User as UserIcon,
  Trash2,
  CheckCheck
} from 'lucide-react';
import { useAppState } from '@/lib/store';

export default function Header() {
  const { 
    currentUser, 
    setCurrentUser, 
    isLiveMode, 
    setLiveMode, 
    notifications, 
    markNotificationsAsRead, 
    clearNotifications,
    resetState,
    settings,
    logs
  } = useAppState();

  const [showNotiDropdown, setShowNotiDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [latency, setLatency] = useState(12);

  // Random minor latency fluctuate to make the dashboard feel alive
  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(prev => {
        const delta = Math.floor(Math.random() * 5) - 2;
        const next = prev + delta;
        return next > 4 && next < 30 ? next : 12;
      });
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const roles = ['Super Admin', 'Admin', 'Security Staff', 'Viewer'] as const;

  const handleRoleChange = (role: typeof roles[number]) => {
    if (currentUser) {
      setCurrentUser({
        ...currentUser,
        role
      });
    }
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset the database state? This will wipe all changes and restore seed data.')) {
      resetState();
      // Write reset call to server
      fetch('/api/notifications', { method: 'DELETE' }); // clean server notis
      alert('System data reset successfully!');
    }
  };

  return (
    <header className="h-16 border-b border-[#222235] bg-[#07070C]/80 backdrop-blur-md sticky top-0 z-20 flex items-center justify-between px-6">
      {/* Search Bar / Page title */}
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-white tracking-wide">{settings.orgName}</h2>
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full border border-blue-500/25 bg-blue-500/10 text-[11px] text-blue-400 font-semibold tracking-wide">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 ping-glow-green" />
          <span>API Gate: Active</span>
        </div>
      </div>

      {/* Operations Controls */}
      <div className="flex items-center gap-5">
        
        {/* System Health Indicators */}
        <div className="hidden lg:flex items-center gap-4 text-slate-400 text-xs border-r border-[#222235] pr-5">
          <div className="flex items-center gap-1.5" title="Latency to Server">
            <Wifi className="w-3.5 h-3.5 text-blue-400" />
            <span>Server: <span className="font-semibold text-slate-200">{latency}ms</span></span>
          </div>

          <div className="flex items-center gap-1.5" title="Database status">
            <Database className={`w-3.5 h-3.5 ${isLiveMode ? 'text-emerald-400' : 'text-amber-400'}`} />
            <span>DB: <span className={`font-semibold ${isLiveMode ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isLiveMode ? 'Firestore Live' : 'Local JSON'}
            </span></span>
          </div>

          <div className="flex items-center gap-1.5" title="Google Sheets Sync status">
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-400" />
            <span>Sheets: <span className="font-semibold text-slate-200">
              {logs.filter(l => l.sheetsSyncStatus === 'failed').length > 0 ? 'Queued Errors' : 'Synced'}
            </span></span>
          </div>
        </div>

        {/* Notifications Bell */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowNotiDropdown(!showNotiDropdown);
              setShowProfileDropdown(false);
            }}
            className="p-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-slate-300 hover:text-white transition-all cursor-pointer relative"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center rounded-full border border-[#060608]">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotiDropdown && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#2B2B3E] bg-[#0E0E16]/95 backdrop-blur-xl shadow-2xl shadow-black p-3 space-y-2 z-50">
              <div className="flex items-center justify-between border-b border-[#222235] pb-2">
                <span className="font-semibold text-xs text-white">System Alerts ({unreadCount})</span>
                <div className="flex gap-2">
                  <button 
                    onClick={markNotificationsAsRead}
                    className="p-1 text-slate-400 hover:text-emerald-400 transition" 
                    title="Mark all as read"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={clearNotifications}
                    className="p-1 text-slate-400 hover:text-rose-400 transition" 
                    title="Clear all alerts"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1.5 scrollbar-thin">
                {notifications.length === 0 ? (
                  <p className="text-[11px] text-slate-500 text-center py-6">No system notifications.</p>
                ) : (
                  notifications.map(n => (
                    <div 
                      key={n.id} 
                      className={`p-2 rounded-xl border transition text-left ${
                        n.read 
                          ? 'bg-[#151522]/30 border-slate-800/40 opacity-70' 
                          : 'bg-rose-500/5 border-rose-500/10'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-1">
                        <span className={`text-[11px] font-semibold ${
                          n.severity === 'high' ? 'text-rose-400' : 'text-blue-400'
                        }`}>
                          {n.title}
                        </span>
                        <span className="text-[9px] text-slate-500">
                          {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile / Role Switcher Menu */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowProfileDropdown(!showProfileDropdown);
              setShowNotiDropdown(false);
            }}
            className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 transition-all text-left cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/20 flex items-center justify-center font-bold text-xs uppercase">
              {currentUser?.name.substring(0, 2)}
            </div>
            <div className="hidden sm:block leading-none">
              <p className="text-xs text-white font-medium">{currentUser?.name}</p>
              <span className="text-[10px] text-blue-400 font-semibold">{currentUser?.role}</span>
            </div>
          </button>

          {/* Profile Dropdown */}
          {showProfileDropdown && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#2B2B3E] bg-[#0E0E16]/95 backdrop-blur-xl shadow-2xl shadow-black p-3 space-y-3 z-50">
              <div className="border-b border-[#222235] pb-2">
                <p className="text-xs text-slate-400">Signed in as</p>
                <p className="text-xs font-semibold text-white truncate mt-0.5">{currentUser?.email}</p>
              </div>

              {/* Role Select */}
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Set Simulator Role</span>
                <div className="grid grid-cols-1 gap-1">
                  {roles.map((r) => (
                    <button
                      key={r}
                      onClick={() => handleRoleChange(r)}
                      className={`text-left text-xs px-2.5 py-1.5 rounded-lg border transition-all ${
                        currentUser?.role === r 
                          ? 'bg-blue-600/15 text-blue-400 border-blue-500/20 font-semibold' 
                          : 'text-slate-400 hover:bg-white/5 border-transparent'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin Tools */}
              <div className="border-t border-[#222235] pt-2 space-y-1">
                <button
                  onClick={handleReset}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-amber-400 hover:bg-amber-500/10 border border-transparent hover:border-amber-500/20 font-medium transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Database State</span>
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
