'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Filter, 
  Download, 
  FileText, 
  FileSpreadsheet, 
  ArrowUpDown, 
  Clock, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Fingerprint
} from 'lucide-react';
import { useAppState, ScanLog } from '@/lib/store';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

// Extend jsPDF types for autotable compile-safety
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

export default function MonitoringPage() {
  const { 
    logs, 
    simulationActive, 
    setSimulationActive, 
    systemMode, 
    setLogs 
  } = useAppState();

  // Polling loop for Hardware Mode
  useEffect(() => {
    if (systemMode !== 'hardware') return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/logs');
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } catch (err) {
        console.error('Monitoring page hardware polling failed:', err);
      }
    }, 2000); // Poll every 2 seconds

    return () => clearInterval(interval);
  }, [systemMode, setLogs]);

  // Search, Filter, Sort States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'granted' | 'denied'>('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [deviceFilter, setDeviceFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Extract unique departments and devices for filter dropdowns
  const departments = useMemo(() => {
    const depts = new Set<string>();
    logs.forEach(l => { if (l.department) depts.add(l.department); });
    return ['all', ...Array.from(depts)];
  }, [logs]);

  const devicesList = useMemo(() => {
    const devs = new Set<string>();
    logs.forEach(l => { if (l.deviceName) devs.add(l.deviceName); });
    return ['all', ...Array.from(devs)];
  }, [logs]);

  // Search & Filter & Sort Logic
  const processedLogs = useMemo(() => {
    let result = [...logs];

    // Search
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(l => 
        l.userName.toLowerCase().includes(term) ||
        l.rfidUid.toLowerCase().includes(term) ||
        (l.department && l.department.toLowerCase().includes(term)) ||
        l.deviceName.toLowerCase().includes(term) ||
        l.remarks.toLowerCase().includes(term)
      );
    }

    // Status Filter
    if (statusFilter !== 'all') {
      result = result.filter(l => l.status === statusFilter);
    }

    // Department Filter
    if (deptFilter !== 'all') {
      result = result.filter(l => l.department === deptFilter);
    }

    // Device Filter
    if (deviceFilter !== 'all') {
      result = result.filter(l => l.deviceName === deviceFilter);
    }

    // Sort by Timestamp
    result.sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    });

    return result;
  }, [logs, searchTerm, statusFilter, deptFilter, deviceFilter, sortOrder]);

  // Paginated Logs
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [processedLogs, currentPage]);

  const totalPages = Math.ceil(processedLogs.length / itemsPerPage) || 1;

  // Reset page when filters change
  const handleFilterChange = (type: string, value: string) => {
    if (type === 'status') setStatusFilter(value as any);
    if (type === 'dept') setDeptFilter(value);
    if (type === 'device') setDeviceFilter(value);
    setCurrentPage(1);
  };

  const toggleSort = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    setCurrentPage(1);
  };

  // Export CSV
  const exportCSV = () => {
    const headers = ['Timestamp', 'User Name', 'RFID UID', 'Department', 'Designation', 'Device Name', 'Location', 'Status', 'Remarks'];
    const rows = processedLogs.map(l => [
      l.timestamp,
      l.userName,
      l.rfidUid,
      l.department || 'N/A',
      l.designation || 'N/A',
      l.deviceName,
      l.location,
      l.status,
      l.remarks
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val}"`).join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `rfid_scan_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Excel (Tab-delimited XLS structure)
  const exportExcel = () => {
    const headers = ['Timestamp', 'User Name', 'RFID UID', 'Department', 'Designation', 'Device Name', 'Location', 'Status', 'Remarks'];
    const rows = processedLogs.map(l => [
      l.timestamp,
      l.userName,
      l.rfidUid,
      l.department || 'N/A',
      l.designation || 'N/A',
      l.deviceName,
      l.location,
      l.status,
      l.remarks
    ]);

    let xlsContent = headers.join('\t') + '\n';
    rows.forEach(r => {
      xlsContent += r.join('\t') + '\n';
    });

    const blob = new Blob([xlsContent], { type: 'application/vnd.ms-excel' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `rfid_scan_logs_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF via jsPDF AutoTable
  const exportPDF = () => {
    const doc = new jsPDF() as jsPDFWithAutoTable;
    
    // Title styling
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text('RFID Access Control System - Scan Logs', 14, 20);
    
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleString()} | Filtered records: ${processedLogs.length}`, 14, 26);

    const headers = [['Date/Time', 'Name', 'UID', 'Department', 'Device', 'Status', 'Remarks']];
    const data = processedLogs.map(l => [
      new Date(l.timestamp).toLocaleString(),
      l.userName,
      l.rfidUid,
      l.department || 'N/A',
      l.deviceName,
      l.status.toUpperCase(),
      l.remarks
    ]);

    doc.autoTable({
      head: headers,
      body: data,
      startY: 32,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [37, 99, 235] }, // Blue primary
      alternateRowStyles: { fillColor: [241, 245, 249] }
    });

    doc.save(`rfid_scan_report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title & Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Live Activity Feed</h1>
            <span className={`w-2 h-2 rounded-full ${simulationActive ? 'bg-emerald-500 ping-glow-green' : 'bg-slate-600'}`} />
          </div>
          <p className="text-xs text-slate-400">Instantly displays RFID authentication requests from ESP32 clients.</p>
        </div>

        {/* Action button grouping */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer"
            title="Download CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          
          <button
            onClick={exportExcel}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer"
            title="Download Excel"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Excel</span>
          </button>
          
          <button
            onClick={exportPDF}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer"
            title="Download PDF report"
          >
            <FileText className="w-3.5 h-3.5 text-rose-400" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* Search & Filters Panel */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 shadow-md">
        
        {/* Search */}
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name, UID, remarks..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl glass-input placeholder-slate-500 font-medium"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
          >
            <option value="all">All Access</option>
            <option value="granted">Access Granted</option>
            <option value="denied">Access Denied</option>
          </select>
        </div>

        {/* Department Filter */}
        <select
          value={deptFilter}
          onChange={(e) => handleFilterChange('dept', e.target.value)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">All Departments</option>
          {departments.filter(d => d !== 'all').map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        {/* Device Filter */}
        <select
          value={deviceFilter}
          onChange={(e) => handleFilterChange('device', e.target.value)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">All Devices</option>
          {devicesList.filter(dev => dev !== 'all').map(dev => (
            <option key={dev} value={dev}>{dev}</option>
          ))}
        </select>

      </div>

      {/* Logs Grid Table */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-[#252538]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#252538] bg-white/2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 cursor-pointer hover:text-white transition flex items-center gap-1.5" onClick={toggleSort}>
                  <span>Time</span>
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </th>
                <th className="py-3 px-4">User Name</th>
                <th className="py-3 px-4">UID</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Reader Location</th>
                <th className="py-3 px-4">Sync Status</th>
                <th className="py-3 px-4">Access Status</th>
                <th className="py-3 px-4">Remarks</th>
              </tr>
            </thead>
            <tbody className="text-xs text-slate-300 divide-y divide-[#1D1D2C]">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Fingerprint className="w-8 h-8 text-slate-600 animate-pulse" />
                      <p className="font-semibold text-slate-400">No matching logs found</p>
                      <p className="text-[10px]">Try adjusting your search criteria or filter fields.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/2 transition-all">
                    {/* Timestamp */}
                    <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                      {new Date(log.timestamp).toLocaleString([], {
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </td>

                    {/* User Name */}
                    <td className="py-3.5 px-4 font-semibold text-white">
                      {log.userName}
                    </td>

                    {/* RFID UID */}
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      {log.rfidUid}
                    </td>

                    {/* Department */}
                    <td className="py-3.5 px-4 text-slate-300">
                      {log.department || <span className="text-slate-500 italic">Visitor / Guest</span>}
                    </td>

                    {/* Device & Location */}
                    <td className="py-3.5 px-4">
                      <div className="leading-tight">
                        <p className="text-slate-200 font-semibold">{log.deviceName}</p>
                        <span className="text-[10px] text-slate-500">{log.location}</span>
                      </div>
                    </td>

                    {/* Sheets sync status */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                        log.sheetsSyncStatus === 'synced' ? 'text-emerald-400' : (log.sheetsSyncStatus === 'pending' ? 'text-blue-400' : 'text-rose-400')
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          log.sheetsSyncStatus === 'synced' ? 'bg-emerald-500' : (log.sheetsSyncStatus === 'pending' ? 'bg-blue-500' : 'bg-rose-500')
                        }`} />
                        <span>{log.sheetsSyncStatus === 'synced' ? 'Synced' : (log.sheetsSyncStatus === 'pending' ? 'Pending' : 'Fail')}</span>
                      </span>
                    </td>

                    {/* Access Status badge */}
                    <td className="py-3.5 px-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${
                        log.status === 'granted'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/15'
                      }`}>
                        {log.status.toUpperCase()}
                      </span>
                    </td>

                    {/* Remarks */}
                    <td className="py-3.5 px-4 text-slate-400 font-medium max-w-xs truncate">
                      {log.remarks}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Panel */}
        {processedLogs.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[#252538] bg-white/1 text-xs">
            <span className="text-slate-400">
              Showing <span className="font-semibold text-slate-200">{(currentPage-1)*itemsPerPage + 1}</span> to{' '}
              <span className="font-semibold text-slate-200">{Math.min(currentPage*itemsPerPage, processedLogs.length)}</span> of{' '}
              <span className="font-semibold text-slate-200">{processedLogs.length}</span> logs
            </span>
            
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg border border-[#27273C] bg-white/3 hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-slate-300" />
              </button>
              
              <span className="px-3 text-slate-400">
                Page <span className="font-semibold text-white">{currentPage}</span> of <span className="font-semibold">{totalPages}</span>
              </span>

              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg border border-[#27273C] bg-white/3 hover:bg-white/5 disabled:opacity-30 disabled:pointer-events-none transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
