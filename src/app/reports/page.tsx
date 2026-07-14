'use client';

import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  Calendar, 
  Search, 
  ShieldAlert, 
  Filter, 
  Sparkles,
  TrendingUp,
  Clock,
  Layers,
  FileSpreadsheet
} from 'lucide-react';
import { useAppState, ScanLog } from '@/lib/store';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

export default function ReportsPage() {
  const { logs, users, attendance } = useAppState();

  // Report Builder state
  const [reportType, setReportType] = useState<'activity' | 'attendance' | 'security' | 'department'>('activity');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7); // Default to last 7 days
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedDept, setSelectedDept] = useState('all');

  const departments = useMemo(() => {
    const depts = new Set<string>();
    users.forEach(u => depts.add(u.department));
    return ['all', ...Array.from(depts)];
  }, [users]);

  // Generate Report Results
  const reportResults = useMemo(() => {
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    if (reportType === 'activity') {
      // General scans report
      return logs.filter(l => {
        const time = new Date(l.timestamp);
        const matchTime = time >= start && time <= end;
        const matchDept = selectedDept === 'all' || l.department === selectedDept;
        return matchTime && matchDept;
      });
    }

    if (reportType === 'security') {
      // Denied scans only
      return logs.filter(l => {
        const time = new Date(l.timestamp);
        const matchTime = time >= start && time <= end;
        const matchDept = selectedDept === 'all' || l.department === selectedDept;
        const isDenied = l.status === 'denied';
        return matchTime && matchDept && isDenied;
      });
    }

    if (reportType === 'attendance') {
      // Attendance records
      return attendance.filter(a => {
        const time = new Date(a.date);
        const matchTime = time >= start && time <= end;
        const matchDept = selectedDept === 'all' || a.department === selectedDept;
        return matchTime && matchDept;
      });
    }

    if (reportType === 'department') {
      // Group scans by department
      const deptsGroup: { [key: string]: { dept: string; total: number; granted: number; denied: number } } = {};
      
      logs.forEach(l => {
        const time = new Date(l.timestamp);
        if (time < start || time > end) return;
        const dept = l.department || 'Visitor';
        
        if (!deptsGroup[dept]) {
          deptsGroup[dept] = { dept, total: 0, granted: 0, denied: 0 };
        }
        
        deptsGroup[dept].total++;
        if (l.status === 'granted') deptsGroup[dept].granted++;
        else deptsGroup[dept].denied++;
      });

      return Object.values(deptsGroup);
    }

    return [];
  }, [reportType, startDate, endDate, selectedDept, logs, attendance]);

  // Executive Summary Card Metrics
  const summaryMetrics = useMemo(() => {
    const total = reportResults.length;
    if (total === 0) return { title1: 'Total Records', val1: 0, title2: 'Success Rate', val2: '0%', title3: 'Audit Flags', val3: 0 };

    if (reportType === 'activity' || reportType === 'security') {
      const items = reportResults as ScanLog[];
      const granted = items.filter(i => i.status === 'granted').length;
      const rate = Math.round((granted / total) * 100) + '%';
      const uniqueUids = new Set(items.map(i => i.rfidUid)).size;
      const alerts = items.filter(i => i.status === 'denied').length;

      return {
        title1: 'Total Scans',
        val1: total,
        title2: 'Granted Rate',
        val2: rate,
        title3: 'Security Flags',
        val3: alerts
      };
    }

    if (reportType === 'attendance') {
      const items = reportResults as any[];
      const late = items.filter(i => i.lateEntry).length;
      const early = items.filter(i => i.earlyExit).length;
      const activeUsersCount = new Set(items.map(i => i.userId)).size;

      return {
        title1: 'Attendance Logs',
        val1: total,
        title2: 'Late Clock-Ins',
        val2: late,
        title3: 'Early Departures',
        val3: early
      };
    }

    // Department group type
    const items = reportResults as any[];
    const totalScans = items.reduce((acc, i) => acc + i.total, 0);
    const totalDenied = items.reduce((acc, i) => acc + i.denied, 0);

    return {
      title1: 'Departments Audited',
      val1: items.length,
      title2: 'Total Traffic Scans',
      val2: totalScans,
      title3: 'Blocked Access Scans',
      val3: totalDenied
    };
  }, [reportResults, reportType]);

  // Export CSV
  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: any[][] = [];

    if (reportType === 'activity' || reportType === 'security') {
      headers = ['Timestamp', 'Name', 'RFID UID', 'Department', 'Designation', 'Reader', 'Location', 'Status', 'Remarks'];
      rows = (reportResults as ScanLog[]).map(l => [
        l.timestamp, l.userName, l.rfidUid, l.department || 'N/A', l.designation || 'N/A', l.deviceName, l.location, l.status, l.remarks
      ]);
    } else if (reportType === 'attendance') {
      headers = ['Date', 'Name', 'Employee ID', 'Department', 'Clock In', 'Clock Out', 'Duration (Min)', 'Late Entry', 'Early Exit'];
      rows = (reportResults as any[]).map(a => [
        a.date, a.userName, a.userId, a.department, a.entryTime, a.exitTime || 'N/A', a.duration || '0', a.lateEntry ? 'Yes' : 'No', a.earlyExit ? 'Yes' : 'No'
      ]);
    } else {
      headers = ['Department', 'Total Scans', 'Granted Scans', 'Denied Scans', 'Rejection Rate'];
      rows = (reportResults as any[]).map(d => [
        d.dept, d.total, d.granted, d.denied, (d.denied / d.total * 100).toFixed(1) + '%'
      ]);
    }

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rfid_report_${reportType}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF Report
  const handleExportPDF = () => {
    const doc = new jsPDF() as jsPDFWithAutoTable;
    const today = new Date().toLocaleDateString();

    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text(`RFID smartAccess - Executive Report`, 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Report Type: ${reportType.toUpperCase()} | Date: ${today}`, 14, 26);
    doc.text(`Range: ${startDate} to ${endDate} | Department: ${selectedDept.toUpperCase()}`, 14, 32);

    // Summary block in PDF
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`Executive Summary`, 14, 42);
    doc.setFontSize(9);
    doc.text(`- ${summaryMetrics.title1}: ${summaryMetrics.val1}`, 14, 48);
    doc.text(`- ${summaryMetrics.title2}: ${summaryMetrics.val2}`, 14, 53);
    doc.text(`- ${summaryMetrics.title3}: ${summaryMetrics.val3}`, 14, 58);

    let headers: string[][] = [];
    let data: any[][] = [];

    if (reportType === 'activity' || reportType === 'security') {
      headers = [['Time', 'User Name', 'UID', 'Department', 'Location', 'Access', 'Remarks']];
      data = (reportResults as ScanLog[]).map(l => [
        new Date(l.timestamp).toLocaleString(), l.userName, l.rfidUid, l.department || 'Visitor', l.location, l.status.toUpperCase(), l.remarks
      ]);
    } else if (reportType === 'attendance') {
      headers = [['Date', 'User Name', 'ID', 'Department', 'Clock In', 'Clock Out', 'Duration']];
      data = (reportResults as any[]).map(a => [
        a.date, a.userName, a.userId, a.department, 
        a.entryTime ? new Date(a.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A', 
        a.exitTime ? new Date(a.exitTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A', 
        a.duration ? Math.round(a.duration / 60) + 'h ' + (a.duration % 60) + 'm' : 'N/A'
      ]);
    } else {
      headers = [['Department', 'Total Traffic', 'Granted Scans', 'Blocked Scans', 'Block Rate']];
      data = (reportResults as any[]).map(d => [
        d.dept, d.total, d.granted, d.denied, (d.denied / d.total * 100).toFixed(1) + '%'
      ]);
    }

    doc.autoTable({
      head: headers,
      body: data,
      startY: 65,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [37, 99, 235] },
      alternateRowStyles: { fillColor: [241, 245, 249] }
    });

    doc.save(`rfid_report_${reportType}_${startDate}_to_${endDate}.pdf`);
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Reports Center</h1>
        <p className="text-xs text-slate-400">Query compiled system logs, generate PDF summaries, and audit hardware events.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Control Panel */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between h-96 border border-[#27273C] shadow-lg">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#222235] pb-2.5">
              <Filter className="w-4 h-4 text-blue-400" />
              <h3 className="text-xs font-semibold text-white tracking-wider uppercase">Query Parameters</h3>
            </div>

            {/* Type selector */}
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Report Category</span>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as any)}
                className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none"
              >
                <option value="activity">Daily Activity Logs</option>
                <option value="attendance">Shift Attendance Sheets</option>
                <option value="security">Security & Access Denials</option>
                <option value="department">Department Traffic statistics</option>
              </select>
            </div>

            {/* Date range inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">From Date</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl text-[11px] px-2.5 py-1.5 text-slate-300 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">To Date</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl text-[11px] px-2.5 py-1.5 text-slate-300 focus:outline-none"
                />
              </div>
            </div>

            {/* Department constraint */}
            {reportType !== 'department' && (
              <div className="space-y-1">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Filter Department</span>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none"
                >
                  <option value="all">All Departments</option>
                  {departments.filter(d => d !== 'all').map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Export tools */}
          <div className="flex gap-2 border-t border-[#222235] pt-4">
            <button
              onClick={handleExportCSV}
              disabled={reportResults.length === 0}
              className="flex-1 py-2 px-3 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer flex items-center justify-center gap-1.5 font-medium disabled:opacity-30 disabled:pointer-events-none"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={handleExportPDF}
              disabled={reportResults.length === 0}
              className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs text-white transition cursor-pointer flex items-center justify-center gap-1.5 font-semibold disabled:opacity-30 disabled:pointer-events-none"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Right Stats and Preview Panel */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* Executive Summary Card */}
          <div className="glass-panel rounded-2xl p-5 border border-[#27273C] bg-[#12121E]/30 grid grid-cols-3 gap-4 shadow-lg">
            
            {/* KPI 1 */}
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase block">
                {summaryMetrics.title1}
              </span>
              <p className="text-2xl font-bold text-white leading-none">{summaryMetrics.val1}</p>
              <span className="text-[9px] text-slate-500">Filtered logs</span>
            </div>

            {/* KPI 2 */}
            <div className="space-y-1 text-center sm:text-left border-x border-[#222235] px-4">
              <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase block">
                {summaryMetrics.title2}
              </span>
              <p className="text-2xl font-bold text-blue-400 leading-none">{summaryMetrics.val2}</p>
              <span className="text-[9px] text-slate-500">Performance indicator</span>
            </div>

            {/* KPI 3 */}
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase block">
                {summaryMetrics.title3}
              </span>
              <p className="text-2xl font-bold text-rose-400 leading-none">{summaryMetrics.val3}</p>
              <span className="text-[9px] text-rose-500">Requiring review</span>
            </div>

          </div>

          {/* Quick Preview Grid */}
          <div className="glass-panel rounded-2xl p-5 border border-[#27273C] h-[284px] overflow-hidden flex flex-col justify-between shadow-lg">
            <div className="border-b border-[#222235] pb-2 mb-3">
              <h3 className="text-xs font-semibold text-white tracking-wider uppercase">Document Preview (Limit 15 rows)</h3>
            </div>
            
            <div className="flex-1 overflow-y-auto text-[11px] text-slate-350 pr-1 scrollbar-thin">
              {reportResults.length === 0 ? (
                <p className="text-slate-500 italic text-center py-16">No records match the active query range.</p>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-slate-500 font-bold border-b border-slate-800">
                      {reportType === 'department' ? (
                        <>
                          <th className="pb-1.5">Department</th>
                          <th className="pb-1.5 text-center">Total Scans</th>
                          <th className="pb-1.5 text-center">Approved</th>
                          <th className="pb-1.5 text-center">Blocked</th>
                        </>
                      ) : reportType === 'attendance' ? (
                        <>
                          <th className="pb-1.5">Date</th>
                          <th className="pb-1.5">Employee Name</th>
                          <th className="pb-1.5">Clock In</th>
                          <th className="pb-1.5">Clock Out</th>
                          <th className="pb-1.5">Duration</th>
                        </>
                      ) : (
                        <>
                          <th className="pb-1.5">Time</th>
                          <th className="pb-1.5">Employee Name</th>
                          <th className="pb-1.5">UID</th>
                          <th className="pb-1.5">Location</th>
                          <th className="pb-1.5">Status</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40">
                    {reportResults.slice(0, 15).map((row: any, idx: number) => (
                      <tr key={idx} className="hover:bg-white/1">
                        {reportType === 'department' ? (
                          <>
                            <td className="py-2 text-white font-semibold">{row.dept}</td>
                            <td className="py-2 text-center">{row.total}</td>
                            <td className="py-2 text-center text-emerald-400">{row.granted}</td>
                            <td className="py-2 text-center text-rose-400">{row.denied}</td>
                          </>
                        ) : reportType === 'attendance' ? (
                          <>
                            <td className="py-2 text-slate-400 font-mono">{row.date}</td>
                            <td className="py-2 font-semibold text-white">{row.userName}</td>
                            <td className="py-2 text-emerald-400">{new Date(row.entryTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</td>
                            <td className="py-2">{row.exitTime ? new Date(row.exitTime).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : 'On Shift'}</td>
                            <td className="py-2 font-semibold">{row.duration ? Math.round(row.duration/60) + 'h ' + (row.duration%60) + 'm' : '--'}</td>
                          </>
                        ) : (
                          <>
                            <td className="py-2 text-slate-400 font-mono">{new Date(row.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</td>
                            <td className="py-2 font-semibold text-white">{row.userName}</td>
                            <td className="py-2 text-slate-400 font-mono">{row.rfidUid}</td>
                            <td className="py-2">{row.location}</td>
                            <td className={`py-2 font-semibold ${row.status === 'granted' ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {row.status.toUpperCase()}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
