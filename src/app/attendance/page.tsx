'use client';

import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Search, 
  Filter, 
  Clock, 
  AlertCircle, 
  TrendingUp, 
  CheckCircle,
  FileSpreadsheet,
  Download,
  AlertTriangle
} from 'lucide-react';
import { useAppState, AttendanceRecord } from '@/lib/store';

export default function AttendancePage() {
  const { attendance, users } = useAppState();

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [anomalyFilter, setAnomalyFilter] = useState<'all' | 'late' | 'early' | 'any'>('all');
  const [dateFilter, setDateFilter] = useState('');

  // Extract departments for filter dropdown
  const departments = useMemo(() => {
    const depts = new Set<string>();
    attendance.forEach(a => { if (a.department) depts.add(a.department); });
    return ['all', ...Array.from(depts)];
  }, [attendance]);

  // Filtered Attendance List
  const filteredAttendance = useMemo(() => {
    return attendance.filter(a => {
      const matchSearch = 
        a.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.userId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchDept = deptFilter === 'all' || a.department === deptFilter;

      const matchDate = !dateFilter || a.date === dateFilter;

      let matchAnomaly = true;
      if (anomalyFilter === 'late') matchAnomaly = a.lateEntry;
      else if (anomalyFilter === 'early') matchAnomaly = a.earlyExit;
      else if (anomalyFilter === 'any') matchAnomaly = a.lateEntry || a.earlyExit;

      return matchSearch && matchDept && matchDate && matchAnomaly;
    });
  }, [attendance, searchTerm, deptFilter, anomalyFilter, dateFilter]);

  // Compute Metrics Summaries
  const metrics = useMemo(() => {
    const totalRecords = filteredAttendance.length;
    if (totalRecords === 0) return { avgDuration: '0h 0m', lateCount: 0, earlyCount: 0, perfectCount: 0 };

    let totalMins = 0;
    let lateCount = 0;
    let earlyCount = 0;
    let perfectCount = 0;
    let recordsWithDuration = 0;

    filteredAttendance.forEach(a => {
      if (a.duration) {
        totalMins += a.duration;
        recordsWithDuration++;
      }
      if (a.lateEntry) lateCount++;
      if (a.earlyExit) earlyCount++;
      if (!a.lateEntry && !a.earlyExit && a.exitTime) perfectCount++;
    });

    const avgMins = recordsWithDuration > 0 ? Math.round(totalMins / recordsWithDuration) : 0;
    const hours = Math.floor(avgMins / 60);
    const mins = avgMins % 60;

    return {
      avgDuration: `${hours}h ${mins}m`,
      lateCount,
      earlyCount,
      perfectCount
    };
  }, [filteredAttendance]);

  // Helper to format check-in/out times
  const formatTime = (isoString?: string) => {
    if (!isoString) return <span className="text-slate-500 italic">No Clock-Out</span>;
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (mins?: number) => {
    if (mins === undefined) return <span className="text-slate-500 italic">--</span>;
    const hrs = Math.floor(mins / 60);
    const m = mins % 60;
    return `${hrs}h ${m}m`;
  };

  // Export Attendance CSV
  const exportCSV = () => {
    const headers = ['Date', 'User Name', 'Employee ID', 'Department', 'Clock In', 'Clock Out', 'Working Hours', 'Late Entry', 'Early Exit'];
    const rows = filteredAttendance.map(a => [
      a.date,
      a.userName,
      a.userId,
      a.department,
      a.entryTime ? new Date(a.entryTime).toLocaleTimeString() : 'N/A',
      a.exitTime ? new Date(a.exitTime).toLocaleTimeString() : 'N/A',
      a.duration ? (a.duration / 60).toFixed(2) : '0',
      a.lateEntry ? 'Yes' : 'No',
      a.earlyExit ? 'Yes' : 'No'
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rfid_attendance_sheet_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Attendance Sheets</h1>
          <p className="text-xs text-slate-400">Track check-ins, calculate shift durations, and audit working hour infractions.</p>
        </div>

        <button
          onClick={exportCSV}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer font-medium"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Summary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Avg hours */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Average Shift</span>
            <p className="text-xl font-bold text-white">{metrics.avgDuration}</p>
            <span className="text-[9px] text-slate-500">Per logged user today</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-400 border border-blue-500/15 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        {/* Late checkins */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Late Entries</span>
            <p className="text-xl font-bold text-amber-400">{metrics.lateCount}</p>
            <span className="text-[9px] text-slate-500">Grace period: 15 minutes</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-600/10 text-amber-400 border border-amber-500/15 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Early exits */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Early Departures</span>
            <p className="text-xl font-bold text-rose-400">{metrics.earlyCount}</p>
            <span className="text-[9px] text-slate-500">Before standard 17:00 close</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-600/10 text-rose-400 border border-rose-500/15 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* On-Time / Perfect */}
        <div className="glass-panel rounded-2xl p-4 flex items-center justify-between shadow-md">
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Perfect Shifts</span>
            <p className="text-xl font-bold text-emerald-400">{metrics.perfectCount}</p>
            <span className="text-[9px] text-slate-500">No anomalies recorded</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-400 border border-emerald-500/15 flex items-center justify-center">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 shadow-md">
        
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search employee name or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl glass-input placeholder-slate-500 font-medium"
          />
        </div>

        {/* Date Filter */}
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-3 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        />

        {/* Department Filter */}
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">All Departments</option>
          {departments.filter(d => d !== 'all').map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        {/* Anomaly Filter */}
        <select
          value={anomalyFilter}
          onChange={(e) => setAnomalyFilter(e.target.value as any)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">No Anomaly Filter</option>
          <option value="late">Late Arrival Only</option>
          <option value="early">Early Departure Only</option>
          <option value="any">Any Shift Anomalies</option>
        </select>

      </div>

      {/* Attendance Logs Table */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-[#252538]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#252538] bg-white/2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Clock In</th>
                <th className="py-3 px-4">Clock Out</th>
                <th className="py-3 px-4">Shift Duration</th>
                <th className="py-3 px-4">Status Anomalies</th>
              </tr>
            </thead>
            <tbody className="text-xs text-slate-300 divide-y divide-[#1D1D2C]">
              {filteredAttendance.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Calendar className="w-8 h-8 text-slate-600 animate-pulse" />
                      <p className="font-semibold text-slate-400">No attendance records found</p>
                      <p className="text-[10px]">Clock-in events will appear as users scan granted cards.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAttendance.map((record) => {
                  const hasAnomalies = record.lateEntry || record.earlyExit;
                  return (
                    <tr key={record.id} className="hover:bg-white/2 transition-all">
                      {/* Date */}
                      <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                        {record.date}
                      </td>

                      {/* User */}
                      <td className="py-3.5 px-4 font-semibold text-white">
                        {record.userName}
                      </td>

                      {/* Employee ID */}
                      <td className="py-3.5 px-4 font-mono text-slate-500">
                        {record.userId}
                      </td>

                      {/* Department */}
                      <td className="py-3.5 px-4 text-slate-300">
                        {record.department}
                      </td>

                      {/* Clock In */}
                      <td className="py-3.5 px-4 font-semibold text-emerald-400">
                        {formatTime(record.entryTime)}
                      </td>

                      {/* Clock Out */}
                      <td className="py-3.5 px-4 font-semibold text-slate-200">
                        {formatTime(record.exitTime)}
                      </td>

                      {/* Duration */}
                      <td className="py-3.5 px-4 font-semibold">
                        {formatDuration(record.duration)}
                      </td>

                      {/* Status Badges (Late/Early Exit) */}
                      <td className="py-3.5 px-4 space-x-1.5">
                        {!hasAnomalies && record.exitTime && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/10 border border-emerald-500/15 text-emerald-400">
                            ON-TIME
                          </span>
                        )}
                        
                        {record.lateEntry && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 border border-amber-500/15 text-amber-400">
                            LATE IN
                          </span>
                        )}

                        {record.earlyExit && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold bg-rose-500/10 border border-rose-500/15 text-rose-400">
                            EARLY OUT
                          </span>
                        )}

                        {!record.exitTime && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-500/10 border border-blue-500/15 text-blue-400">
                            ON SHIFT
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
