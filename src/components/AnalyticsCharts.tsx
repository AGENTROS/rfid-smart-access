'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { useAppState } from '@/lib/store';

export default function AnalyticsCharts() {
  const { logs } = useAppState();

  // 1. Process Weekly Attendance
  // Get counts of granted access for the last 7 days
  const getWeeklyData = () => {
    const data: { [key: string]: { day: string; entries: number; denials: number } } = {};
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();

    // Init last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().split('T')[0];
      data[dateStr] = {
        day: days[d.getDay()],
        entries: 0,
        denials: 0
      };
    }

    // Accumulate
    logs.forEach(log => {
      const dateStr = log.timestamp.split('T')[0];
      if (data[dateStr]) {
        if (log.status === 'granted') {
          data[dateStr].entries++;
        } else {
          data[dateStr].denials++;
        }
      }
    });

    return Object.values(data);
  };

  // 2. Process Pie Chart Data (Success rate)
  const getPieData = () => {
    let granted = 0;
    let denied = 0;
    logs.forEach(l => {
      if (l.status === 'granted') granted++;
      else denied++;
    });
    
    // Fallback if empty
    if (granted === 0 && denied === 0) granted = 1;

    return [
      { name: 'Granted', value: granted, color: '#3B82F6' }, // Blue accent
      { name: 'Denied', value: denied, color: '#F43F5E' }   // Rose accent
    ];
  };

  // 3. Process Peak Hourly Traffic
  const getHourlyData = () => {
    const hours: { [key: number]: number } = {};
    // Init standard working hours
    for (let h = 7; h <= 19; h++) {
      hours[h] = 0;
    }

    logs.forEach(log => {
      const hr = new Date(log.timestamp).getHours();
      if (hr >= 7 && hr <= 19) {
        hours[hr]++;
      }
    });

    return Object.entries(hours).map(([h, count]) => {
      const displayHour = parseInt(h);
      const suffix = displayHour >= 12 ? 'PM' : 'AM';
      const formattedHour = displayHour > 12 ? displayHour - 12 : displayHour;
      return {
        time: `${formattedHour}${suffix}`,
        scans: count
      };
    });
  };

  const weeklyData = getWeeklyData();
  const pieData = getPieData();
  const hourlyData = getHourlyData();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Weekly Trend Bar Chart */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col h-80">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white tracking-wide">Weekly Access Analytics</h3>
          <p className="text-[11px] text-slate-400">Total authorized entries and denials (7 days)</p>
        </div>
        <div className="flex-1 w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222235" vertical={false} />
              <XAxis dataKey="day" stroke="#64748B" axisLine={false} tickLine={false} />
              <YAxis stroke="#64748B" axisLine={false} tickLine={false} />
              <Tooltip 
                contentStyle={{ background: '#0F0F16', borderColor: '#2B2B3E', borderRadius: '12px' }}
                labelStyle={{ color: '#fff', fontWeight: 'bold' }}
              />
              <Bar dataKey="entries" fill="#3B82F6" radius={[4, 4, 0, 0]} name="Granted" />
              <Bar dataKey="denials" fill="#F43F5E" radius={[4, 4, 0, 0]} name="Denied" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Peak Hours Area Chart */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col h-80 lg:col-span-2">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white tracking-wide">Hourly Scan Density</h3>
          <p className="text-[11px] text-slate-400">Traffic logs by hour (7:00 AM - 7:00 PM)</p>
        </div>
        <div className="flex-1 w-full text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorScans" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#222235" vertical={false} />
              <XAxis dataKey="time" stroke="#64748B" axisLine={false} tickLine={false} />
              <YAxis stroke="#64748B" axisLine={false} tickLine={false} />
              <Tooltip 
                contentStyle={{ background: '#0F0F16', borderColor: '#2B2B3E', borderRadius: '12px' }}
                labelStyle={{ color: '#fff', fontWeight: 'bold' }}
              />
              <Area type="monotone" dataKey="scans" stroke="#60A5FA" fillOpacity={1} fill="url(#colorScans)" name="Scans" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
}
