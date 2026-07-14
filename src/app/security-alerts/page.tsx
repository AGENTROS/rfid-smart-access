'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  ShieldAlert, 
  Search, 
  Filter, 
  CheckCheck, 
  Trash2, 
  Download, 
  Clock, 
  Radio, 
  Server, 
  UserCheck, 
  AlertOctagon,
  FileText
} from 'lucide-react';
import { useAppState, SecurityAlert } from '@/lib/store';

export default function SecurityAlertsPage() {
  const { 
    securityAlerts, 
    setSecurityAlerts,
    acknowledgeAlert, 
    clearSecurityAlerts,
    currentUser 
  } = useAppState();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'medium'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'acknowledged'>('all');
  const [loading, setLoading] = useState(true);

  // Fetch alerts on page load
  useEffect(() => {
    async function loadAlerts() {
      try {
        const res = await fetch('/api/security-alerts');
        if (res.ok) {
          const data = await res.json();
          setSecurityAlerts(data);
        }
      } catch (err) {
        console.error('Failed to load security alerts:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAlerts();
  }, [setSecurityAlerts]);

  // Handle Search and Filtering
  const filteredAlerts = useMemo(() => {
    return securityAlerts.filter(alert => {
      // Search matches Card UID, Device ID, or Location
      const matchesSearch = 
        alert.rfidUid.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.deviceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.reason.toLowerCase().includes(searchQuery.toLowerCase());

      // Filter by Severity
      const matchesSeverity = 
        filterSeverity === 'all' || 
        (filterSeverity === 'critical' && alert.isCritical) ||
        (filterSeverity === 'medium' && !alert.isCritical);

      // Filter by Status (Acknowledged vs Active)
      const matchesStatus = 
        filterStatus === 'all' ||
        (filterStatus === 'acknowledged' && alert.acknowledged) ||
        (filterStatus === 'active' && !alert.acknowledged);

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [securityAlerts, searchQuery, filterSeverity, filterStatus]);

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredAlerts.length === 0) return;

    const headers = ['ID', 'Date', 'Time', 'Card UID', 'Location', 'Device ID', 'IP Address', 'Attempts', 'Severity', 'Reason', 'Acknowledged', 'Ack By', 'Ack At'];
    
    const rows = filteredAlerts.map(alert => {
      const date = new Date(alert.timestamp).toLocaleDateString();
      const time = new Date(alert.timestamp).toLocaleTimeString();
      return [
        alert.id,
        date,
        time,
        alert.rfidUid,
        `"${alert.location.replace(/"/g, '""')}"`,
        alert.deviceId,
        alert.ipAddress,
        alert.failedAttempts,
        alert.isCritical ? 'Critical' : 'Medium',
        `"${alert.reason.replace(/"/g, '""')}"`,
        alert.acknowledged ? 'Yes' : 'No',
        alert.acknowledgedBy || 'N/A',
        alert.acknowledgedAt ? new Date(alert.acknowledgedAt).toLocaleString() : 'N/A'
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `security_alerts_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export to JSON
  const handleExportJSON = () => {
    if (filteredAlerts.length === 0) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredAlerts, null, 2));
    const link = document.createElement("a");
    link.setAttribute("href", dataStr);
    link.setAttribute("download", `security_alerts_export_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClearAll = async () => {
    if (confirm('Are you sure you want to delete all security alerts from the database? This action is irreversible.')) {
      await clearSecurityAlerts();
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title & Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center justify-center shadow-lg shadow-rose-500/5">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Security Alerts Log</h1>
              <p className="text-xs text-slate-405 mt-0.5">Surveillance hub tracking unauthorized access, cloning attempts, and card violations.</p>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={filteredAlerts.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition-all cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>Export CSV</span>
          </button>
          
          <button
            onClick={handleExportJSON}
            disabled={filteredAlerts.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition-all cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export JSON</span>
          </button>

          <button
            onClick={handleClearAll}
            disabled={securityAlerts.length === 0}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-xs font-semibold text-rose-450 hover:text-rose-400 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Logs</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-lg">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search Card UID, Device ID, or Location..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#27273C] bg-black/30 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500/50 focus:bg-black/50 transition-all"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Severity Filter */}
          <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-slate-800/60">
            <button
              onClick={() => setFilterSeverity('all')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterSeverity === 'all' ? 'bg-[#1e1e2f] text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Severities
            </button>
            <button
              onClick={() => setFilterSeverity('critical')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterSeverity === 'critical' ? 'bg-rose-500/15 text-rose-450 border border-rose-500/20 shadow-md' : 'text-slate-400 hover:text-slate-250'
              }`}
            >
              Critical Only
            </button>
            <button
              onClick={() => setFilterSeverity('medium')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterSeverity === 'medium' ? 'bg-amber-500/15 text-amber-450 border border-amber-500/20 shadow-md' : 'text-slate-400 hover:text-slate-250'
              }`}
            >
              Medium Only
            </button>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl border border-slate-800/60">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterStatus === 'all' ? 'bg-[#1e1e2f] text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Status
            </button>
            <button
              onClick={() => setFilterStatus('active')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterStatus === 'active' ? 'bg-amber-500/10 text-amber-450 border border-amber-500/15 shadow-md' : 'text-slate-400 hover:text-slate-250'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilterStatus('acknowledged')}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-semibold transition cursor-pointer ${
                filterStatus === 'acknowledged' ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/15 shadow-md' : 'text-slate-400 hover:text-slate-250'
              }`}
            >
              Acknowledged
            </button>
          </div>
        </div>
      </div>

      {/* Main Alerts Feed Grid */}
      <div className="space-y-4">
        {loading ? (
          <div className="glass-panel rounded-2xl py-20 text-center text-slate-400 text-xs">
            <Radio className="w-8 h-8 mx-auto text-blue-500 animate-pulse mb-3" />
            <p>Loading security alert database records...</p>
          </div>
        ) : filteredAlerts.length === 0 ? (
          <div className="glass-panel rounded-2xl py-16 text-center text-slate-500 text-xs space-y-2.5">
            <AlertOctagon className="w-10 h-10 mx-auto text-slate-600 animate-bounce" />
            <div>
              <p className="font-semibold text-slate-400">No Security Alerts Found</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Everything is clear or no events match your current filter parameters.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredAlerts.map((alert) => {
              const alertDate = new Date(alert.timestamp);
              return (
                <div
                  key={alert.id}
                  className={`glass-panel rounded-2xl p-5 border transition-all duration-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-5 ${
                    alert.acknowledged
                      ? 'border-slate-800/40 bg-[#0F0F17]/30 opacity-70 hover:opacity-100'
                      : alert.isCritical
                        ? 'border-rose-500/30 bg-rose-500/3 animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.05)]'
                        : 'border-amber-500/20 bg-amber-500/2 shadow-[0_0_15px_rgba(245,158,11,0.02)]'
                  }`}
                >
                  {/* Left Column: Severity, UID and Info */}
                  <div className="space-y-3 flex-grow">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold border tracking-wide uppercase ${
                        alert.isCritical
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {alert.isCritical ? '🚨 Critical Alert' : '⚠️ Warning'}
                      </span>
                      
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-semibold border ${
                        alert.acknowledged
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                          : 'bg-rose-500/10 text-rose-450 border-rose-500/15'
                      }`}>
                        {alert.acknowledged ? 'Acknowledged' : 'Active Breach'}
                      </span>

                      <span className="text-[10px] text-slate-500 font-medium font-mono">ID: {alert.id}</span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-baseline gap-2">
                        <h3 className="text-sm font-bold text-white tracking-wide">
                          {alert.reason}
                        </h3>
                        <span className="text-xs text-rose-400 font-semibold font-mono">({alert.rfidUid})</span>
                      </div>
                      <p className="text-xs text-slate-400">
                        Scanner location: <span className="text-slate-200 font-semibold">{alert.location}</span>
                      </p>
                    </div>

                    {/* Metadata strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-slate-800/40 text-[10px] text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <div>
                          <p className="text-[8px] text-slate-550 uppercase font-semibold leading-none">Time occurred</p>
                          <p className="text-slate-300 font-medium mt-0.5">
                            {alertDate.toLocaleDateString()} {alertDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Radio className="w-3.5 h-3.5 text-slate-500" />
                        <div>
                          <p className="text-[8px] text-slate-550 uppercase font-semibold leading-none">Device identifier</p>
                          <p className="text-slate-300 font-medium mt-0.5">{alert.deviceId}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Server className="w-3.5 h-3.5 text-slate-500" />
                        <div>
                          <p className="text-[8px] text-slate-550 uppercase font-semibold leading-none">ESP32 IP address</p>
                          <p className="text-slate-300 font-medium mt-0.5 font-mono">{alert.ipAddress}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
                        <div>
                          <p className="text-[8px] text-slate-550 uppercase font-semibold leading-none">Failed Attempts</p>
                          <p className={`font-bold mt-0.5 ${alert.failedAttempts >= 3 ? 'text-rose-450' : 'text-slate-300'}`}>
                            {alert.failedAttempts} Scans
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Acknowledgment history */}
                    {alert.acknowledged && (
                      <div className="flex items-center gap-1 text-[9px] text-emerald-400 font-medium bg-emerald-500/5 border border-emerald-500/10 px-2.5 py-1 rounded-lg w-max">
                        <UserCheck className="w-3 h-3 text-emerald-400" />
                        <span>Acknowledged by {alert.acknowledgedBy} on {new Date(alert.acknowledgedAt!).toLocaleString()}</span>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Action Button */}
                  <div className="w-full md:w-auto flex justify-end">
                    {!alert.acknowledged ? (
                      <button
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 border border-blue-500/30 transition-all cursor-pointer whitespace-nowrap"
                      >
                        <CheckCheck className="w-4 h-4" />
                        <span>Acknowledge</span>
                      </button>
                    ) : (
                      <div className="text-slate-500 text-[10px] font-semibold flex items-center gap-1 select-none pr-2">
                        <CheckCheck className="w-4 h-4 text-emerald-500" />
                        <span>Acknowledge Logged</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
