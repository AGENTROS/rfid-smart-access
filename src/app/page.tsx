'use client';

import React, { useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users as UsersIcon, 
  CalendarCheck, 
  UserMinus, 
  Radio, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  Settings as SettingsIcon,
  Play,
  Square,
  FileSpreadsheet,
  ArrowRight,
  TrendingUp,
  Fingerprint,
  Cpu
} from 'lucide-react';
import Link from 'next/link';
import { useAppState } from '@/lib/store';
import AnalyticsCharts from '@/components/AnalyticsCharts';

export default function DashboardPage() {
  const { 
    users, 
    cards, 
    devices, 
    logs, 
    attendance, 
    simulationActive, 
    setSimulationActive, 
    syncAllPendingLogs,
    systemMode,
    setLogs,
    setDevices,
    setAttendance
  } = useAppState();

  // Polling loop for Hardware Mode
  useEffect(() => {
    if (systemMode !== 'hardware') return;

    const interval = setInterval(async () => {
      try {
        const [logsRes, devsRes, attRes] = await Promise.all([
          fetch('/api/logs'),
          fetch('/api/devices'),
          fetch('/api/attendance')
        ]);

        if (logsRes.ok) setLogs(await logsRes.json());
        if (devsRes.ok) setDevices(await devsRes.json());
        if (attRes.ok) setAttendance(await attRes.json());
      } catch (err) {
        console.error('Hardware Mode polling error:', err);
      }
    }, 2000); // Poll every 2 seconds

    return () => clearInterval(interval);
  }, [systemMode, setLogs, setDevices, setAttendance]);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Compute stats dynamically
  const stats = useMemo(() => {
    const totalUsers = users.length;
    const activeCards = cards.filter(c => c.status === 'active').length;
    
    // Attendance count today
    const checkinsToday = attendance.filter(a => a.date === todayStr).length;
    
    // Visitors active today
    const visitorsActive = cards.filter(c => c.status === 'visitor').length;

    // Devices status
    const onlineDevs = devices.filter(d => d.status === 'online').length;
    const offlineDevs = devices.filter(d => d.status === 'offline').length;

    // Logs metrics today
    const todayLogs = logs.filter(l => l.timestamp.split('T')[0] === todayStr);
    const successEntries = todayLogs.filter(l => l.status === 'granted').length;
    const deniedEntries = todayLogs.filter(l => l.status === 'denied').length;

    // Compute late entries percentage
    const todayCheckins = attendance.filter(a => a.date === todayStr);
    const lateEntries = todayCheckins.filter(c => c.lateEntry).length;
    const attendanceRate = totalUsers > 0 ? Math.round((checkinsToday / totalUsers) * 100) : 0;

    return {
      totalUsers,
      activeCards,
      checkinsToday,
      visitorsActive,
      onlineDevs,
      offlineDevs,
      successEntries,
      deniedEntries,
      attendanceRate,
      lateEntries
    };
  }, [users, cards, devices, logs, attendance, todayStr]);

  // Filter logs for Today's Activity timeline (max 5)
  const recentLogs = useMemo(() => {
    return logs.slice(0, 5);
  }, [logs]);

  // Find cards expiring soon (next 30 days)
  const expiringCards = useMemo(() => {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return users.filter(u => {
      const expiry = new Date(u.expiryDate);
      return expiry > now && expiry <= thirtyDaysFromNow;
    }).slice(0, 3);
  }, [users]);

  const handleSyncSheets = async () => {
    try {
      const res = await fetch('/api/sync/sheets', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        alert(`Google Sheets Sync complete. Synced ${data.syncedCount} pending logs!`);
        window.location.reload();
      } else {
        alert(`Sync failed: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      alert('Error triggering manual sync.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Stats Overview */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Access Overview</h1>
          <p className="text-xs text-slate-400">Real-time surveillance and attendance monitoring dashboard.</p>
        </div>
        
        {/* Quick Actions Header */}
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleSyncSheets}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition-all cursor-pointer font-medium"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Force Sheets Sync</span>
          </button>
          
          <button
            onClick={() => setSimulationActive(!simulationActive)}
            disabled={systemMode === 'hardware'}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              systemMode === 'hardware'
                ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed opacity-50'
                : (simulationActive
                  ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border-rose-500/20 hover:border-rose-500/30'
                  : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-450 border-blue-500/20 border-blue-500/30')
            }`}
          >
            {systemMode === 'hardware' ? (
              <>
                <Cpu className="w-3.5 h-3.5 text-slate-500" />
                <span>Hardware Active</span>
              </>
            ) : (
              <>
                {simulationActive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{simulationActive ? 'Halt Simulator' : 'Start Simulation'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Stats Counter Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Users */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Registered Users</span>
            <p className="text-xl font-bold text-white">{stats.totalUsers}</p>
            <span className="text-[9px] text-slate-500 block">{stats.activeCards} Active RFID credentials</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/15 flex items-center justify-center">
            <UsersIcon className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 2: Checkins */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Today's Attendance</span>
            <p className="text-xl font-bold text-white">{stats.checkinsToday}</p>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-emerald-400 font-semibold">{stats.attendanceRate}% Rate</span>
              <span className="text-[9px] text-slate-500">({stats.lateEntries} Late entries)</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/15 flex items-center justify-center">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 3: Devices */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Active Readers</span>
            <p className="text-xl font-bold text-white">
              {stats.onlineDevs} <span className="text-xs font-normal text-slate-400">/ {stats.onlineDevs + stats.offlineDevs}</span>
            </p>
            <span className="text-[9px] text-rose-400 font-medium">
              {stats.offlineDevs > 0 ? `${stats.offlineDevs} Device offline` : 'All hardware online'}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-600/10 text-cyan-400 border border-cyan-500/15 flex items-center justify-center">
            <Radio className="w-5 h-5" />
          </div>
        </div>

        {/* Stat 4: Scan success rate */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Today's Entry Stream</span>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-bold text-emerald-400">{stats.successEntries}</p>
              <span className="text-xs text-slate-500">Ok</span>
              <p className="text-xl font-bold text-rose-400 ml-1">{stats.deniedEntries}</p>
              <span className="text-xs text-slate-500">Denied</span>
            </div>
            <span className="text-[9px] text-slate-500 block">Realtime access logs</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-600/10 text-rose-400 border border-rose-500/15 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Analytics Charts Panel */}
      <AnalyticsCharts />

      {/* Live Timeline and Health Checks Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Real-time Activity Timeline */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col h-112 lg:col-span-2 shadow-xl">
          <div className="flex items-center justify-between mb-4 border-b border-[#222235] pb-3">
            <div>
              <h3 className="text-sm font-semibold text-white tracking-wide">Live Activity Feed</h3>
              <p className="text-[11px] text-slate-400">Card scans streaming in real time</p>
            </div>
            <Link 
              href="/monitoring" 
              className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-semibold transition"
            >
              <span>View full log grid</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-grow overflow-y-auto space-y-3.5 pr-1 scrollbar-thin">
            <AnimatePresence initial={false}>
              {recentLogs.length === 0 || (systemMode === 'hardware' && logs.length === 0) ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-2 py-10">
                  <Fingerprint className="w-10 h-10 text-slate-600 animate-pulse" />
                  <p className="text-xs">
                    {systemMode === 'hardware' ? 'Waiting for ESP32 Connection...' : 'Waiting for RFID card scans...'}
                  </p>
                </div>
              ) : (
                recentLogs.map((log) => (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                    className="p-3 rounded-xl border border-slate-800/40 bg-[#12121E]/30 flex items-center justify-between hover:bg-[#161625]/45 transition duration-150"
                  >
                    <div className="flex items-center gap-3.5">
                      {/* Avatar / Status pulse */}
                      <div className="relative">
                        <div className="w-9 h-9 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center font-bold text-xs uppercase overflow-hidden border border-slate-700/50">
                          {log.userName.substring(0, 2)}
                        </div>
                        <span className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center border-2 border-[#0A0A0F] ${
                          log.status === 'granted' ? 'bg-emerald-500' : 'bg-rose-500'
                        }`} />
                      </div>

                      {/* Scan Details */}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-white">{log.userName}</span>
                          <span className="text-[10px] text-slate-500 font-mono">({log.rfidUid})</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">
                          {log.department ? `${log.department} • ` : ''}
                          <span className="text-slate-300 font-medium">{log.location}</span>
                        </p>
                      </div>
                    </div>

                    {/* Status & Timestamp */}
                    <div className="text-right space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-semibold border ${
                        log.status === 'granted'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/15'
                      }`}>
                        {log.remarks}
                      </span>
                      <div className="flex items-center justify-end gap-1 text-[9px] text-slate-500 font-medium">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* System Health Status Panel */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col h-112 shadow-xl justify-between">
          <div className="space-y-4">
            <div className="border-b border-[#222235] pb-3">
              <h3 className="text-sm font-semibold text-white tracking-wide">System Health Monitors</h3>
              <p className="text-[11px] text-slate-400">ESP32 gateway connections and storage audits</p>
            </div>

            {/* Health parameters */}
            <div className="space-y-3">
              {/* WiFi Status */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/25 border border-slate-800/40">
                <span className="text-xs text-slate-400">Gateway WiFi Network</span>
                <span className="text-xs font-semibold text-emerald-400">92% Signal (Strong)</span>
              </div>

              {/* Database Status */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/25 border border-slate-800/40">
                <span className="text-xs text-slate-400">Firestore Cloud DB</span>
                <span className="text-xs font-semibold text-emerald-400">Online (Synced)</span>
              </div>

              {/* Sheets Sync Status */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/25 border border-slate-800/40">
                <span className="text-xs text-slate-400">Google Sheets Sync</span>
                <span className="text-xs font-semibold text-emerald-400">Auto Sync Active</span>
              </div>

              {/* CPU Temperature / Health */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/25 border border-slate-800/40">
                <span className="text-xs text-slate-400">Gateway API Latency</span>
                <span className="text-xs font-semibold text-blue-400">12ms (Optimal)</span>
              </div>

              {/* Database Size / Usage */}
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/25 border border-slate-800/40">
                <span className="text-xs text-slate-400">Firestore Storage Volume</span>
                <span className="text-xs font-semibold text-slate-300">0.8 MB / 1 GB Free</span>
              </div>
            </div>
          </div>

          {/* Cards expiring soon section */}
          <div className="border-t border-[#222235] pt-3.5">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase block mb-2.5">Credentials Expiring (30 Days)</span>
            {expiringCards.length === 0 ? (
              <p className="text-[11px] text-slate-500 italic py-2">No credentials expiring soon.</p>
            ) : (
              <div className="space-y-1.5">
                {expiringCards.map(c => (
                  <div key={c.id} className="flex justify-between items-center text-xs">
                    <span className="text-slate-300 font-medium">{c.name}</span>
                    <span className="text-[10px] text-rose-400 font-semibold">
                      Exp. {new Date(c.expiryDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
