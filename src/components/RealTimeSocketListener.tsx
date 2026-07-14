'use client';

import React, { useEffect, useState } from 'react';
import { useAppState, SecurityAlert } from '@/lib/store';
import { ShieldAlert, X, AlertTriangle, CheckCheck, Clock, Radio, Cpu, Fingerprint } from 'lucide-react';

function playAlertSound() {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const playBeep = (delay: number, duration: number, frequency: number, type: OscillatorType = 'sawtooth') => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      
      gainNode.gain.setValueAtTime(0, audioCtx.currentTime + delay);
      gainNode.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + delay + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + delay + duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start(audioCtx.currentTime + delay);
      oscillator.stop(audioCtx.currentTime + delay + duration);
    };

    // Piercing warning siren
    playBeep(0, 0.35, 950, 'sawtooth');
    playBeep(0.2, 0.35, 750, 'sawtooth');
    playBeep(0.4, 0.5, 950, 'sawtooth');
  } catch (err) {
    console.error('Failed to play alert sound:', err);
  }
}

export default function RealTimeSocketListener() {
  const { 
    systemMode, 
    setLogs, 
    setDevices, 
    setAttendance,
    addSecurityAlert,
    setSecurityAlerts,
    acknowledgeAlert,
    setUsers,
    setCards
  } = useAppState();

  const [activeAlert, setActiveAlert] = useState<SecurityAlert | null>(null);

  // Load initial data from REST APIs on boot to sync client state with database
  useEffect(() => {
    async function loadInitialData() {
      try {
        const [alertsRes, usersRes, cardsRes, devicesRes, logsRes, attendanceRes] = await Promise.all([
          fetch('/api/security-alerts'),
          fetch('/api/users'),
          fetch('/api/cards'),
          fetch('/api/devices'),
          fetch('/api/logs'),
          fetch('/api/attendance')
        ]);

        if (alertsRes.ok) setSecurityAlerts(await alertsRes.json());
        if (usersRes.ok) setUsers(await usersRes.json());
        if (cardsRes.ok) setCards(await cardsRes.json());
        if (devicesRes.ok) setDevices(await devicesRes.json());
        if (logsRes.ok) setLogs(await logsRes.json());
        if (attendanceRes.ok) setAttendance(await attendanceRes.json());
      } catch (err) {
        console.error('Failed to load initial database state:', err);
      }
    }
    loadInitialData();
  }, [setSecurityAlerts, setUsers, setCards, setDevices, setLogs, setAttendance]);

  // Establish WebSocket Connection
  useEffect(() => {
    // Determine the host URL dynamically
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:3001`;

    let socket: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    function connect() {
      console.log(`[WebSocket] Connecting to backend at ${wsUrl}...`);
      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        console.log('[WebSocket] Connection established successfully.');
      };

      socket.onmessage = async (event) => {
        try {
          const payload = JSON.parse(event.data);
          const { event: wsEvent, data } = payload;

          console.log(`[WebSocket] Received Event: ${wsEvent}`, data);

          if (wsEvent === 'NEW_SCAN_LOG') {
            // Fetch updated system status to keep all counters, logs, devices and attendance in sync without manual coding
            const [logsRes, devsRes, attRes] = await Promise.all([
              fetch('/api/logs'),
              fetch('/api/devices'),
              fetch('/api/attendance')
            ]);
            if (logsRes.ok) setLogs(await logsRes.json());
            if (devsRes.ok) setDevices(await devsRes.json());
            if (attRes.ok) setAttendance(await attRes.json());
          } 
          
          else if (wsEvent === 'SECURITY_ALERT') {
            const alert = data as SecurityAlert;
            // Prepend new alert to local state list
            addSecurityAlert(alert);
            // Open critical/denied security alert popup modal
            setActiveAlert(alert);
            // Trigger synthesized sound alarm
            playAlertSound();
          } 
          
          else if (wsEvent === 'SECURITY_ALERTS_UPDATED') {
            // Triggered when an alert is acknowledged or cleared on another browser tab
            setSecurityAlerts(data);
          }
        } catch (err) {
          console.error('[WebSocket] Failed to process message:', err);
        }
      };

      socket.onclose = () => {
        console.warn('[WebSocket] Disconnected from server. Reconnecting in 3 seconds...');
        reconnectTimeout = setTimeout(connect, 3000);
      };

      socket.onerror = (err) => {
        console.warn('[WebSocket] Connection failed (retrying in 3 seconds):', err);
        socket?.close();
      };
    }

    connect();

    return () => {
      if (socket) {
        socket.onclose = null; // Prevent reconnection trigger
        socket.close();
      }
      clearTimeout(reconnectTimeout);
    };
  }, [setLogs, setDevices, setAttendance, addSecurityAlert, setSecurityAlerts]);

  const handleAcknowledge = async () => {
    if (!activeAlert) return;
    await acknowledgeAlert(activeAlert.id);
    setActiveAlert(null);
  };

  if (!activeAlert) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <div 
        className={`w-full max-w-md rounded-2xl border-2 bg-[#0C0C12] text-white shadow-2xl p-6 relative overflow-hidden transition-all duration-300 ${
          activeAlert.isCritical 
            ? 'border-rose-500 shadow-rose-500/10' 
            : 'border-amber-500 shadow-amber-500/10'
        }`}
      >
        {/* Glow pulsing effect */}
        <div className={`absolute -top-12 -left-12 w-32 h-32 rounded-full filter blur-3xl opacity-20 animate-pulse ${
          activeAlert.isCritical ? 'bg-rose-500' : 'bg-amber-500'
        }`} />

        {/* Close Button */}
        <button 
          onClick={() => setActiveAlert(null)}
          className="absolute top-4 right-4 p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Warning Header */}
        <div className="flex items-center gap-3 mb-5 border-b border-[#222235] pb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg ${
            activeAlert.isCritical 
              ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20' 
              : 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
          }`}>
            {activeAlert.isCritical ? <AlertTriangle className="w-5 h-5 animate-bounce" /> : <ShieldAlert className="w-5 h-5" />}
          </div>
          <div>
            <h2 className={`text-xs font-bold uppercase tracking-wider ${activeAlert.isCritical ? 'text-rose-400' : 'text-amber-400'}`}>
              {activeAlert.isCritical ? '🚨 CRITICAL SECURITY ALERT' : '🚨 SECURITY ALERT'}
            </h2>
            <p className="text-xs font-bold text-white mt-0.5">Unauthorized RFID Card Detected</p>
          </div>
        </div>

        {/* Details Sheet */}
        <div className="space-y-3.5 text-xs">
          
          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Time:</span>
            <span className="font-semibold text-slate-200">
              {new Date(activeAlert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450 flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5" /> Reader:</span>
            <span className="font-semibold text-slate-200">{activeAlert.location}</span>
          </div>

          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450 flex items-center gap-1.5"><Radio className="w-3.5 h-3.5" /> Device ID:</span>
            <span className="font-mono font-semibold text-slate-200">{activeAlert.deviceId}</span>
          </div>

          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450 flex items-center gap-1.5"><Fingerprint className="w-3.5 h-3.5" /> UID:</span>
            <span className="font-mono font-bold text-rose-400">{activeAlert.rfidUid}</span>
          </div>

          <div className="flex justify-between items-center bg-rose-500/5 border border-rose-500/10 p-2.5 rounded-xl">
            <span className="text-rose-400 font-semibold uppercase tracking-wider text-[10px]">Access Status:</span>
            <span className="font-bold text-rose-500 text-xs uppercase">ACCESS DENIED</span>
          </div>

          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450">Reason:</span>
            <span className="font-semibold text-slate-200">{activeAlert.reason}</span>
          </div>

          <div className="flex justify-between items-center bg-[#141421]/50 border border-slate-800/40 p-2.5 rounded-xl">
            <span className="text-slate-450">Failed Attempts:</span>
            <span className="font-bold text-rose-450">{activeAlert.failedAttempts} Scans</span>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setActiveAlert(null)}
            className="flex-1 py-2 rounded-xl border border-slate-800 text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            Close
          </button>
          
          <button
            onClick={handleAcknowledge}
            className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 border border-blue-500/30 transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Acknowledge</span>
          </button>
        </div>

      </div>
    </div>
  );
}
