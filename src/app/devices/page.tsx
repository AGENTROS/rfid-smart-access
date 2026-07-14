'use client';

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Cpu, 
  Wifi, 
  Radio, 
  RotateCw, 
  Power, 
  ArrowUpCircle,
  X,
  CheckCircle,
  Sparkles,
  Info,
  Signal
} from 'lucide-react';
import { useAppState, Device } from '@/lib/store';

export default function DevicesPage() {
  const { devices, addDevice, updateDevice, deleteDevice, triggerDeviceAction, currentUser } = useAppState();
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Device Fields
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formLoc, setFormLoc] = useState('');
  const [formMac, setFormMac] = useState('');
  const [formIp, setFormIp] = useState('');

  // Command Action States (rebooting/flashing)
  const [actingDeviceId, setActingDeviceId] = useState<string | null>(null);
  const [actionType, setActionType] = useState<'reboot' | 'flash' | null>(null);
  const [flashProgress, setFlashProgress] = useState(0);

  const canModify = useMemo(() => {
    return currentUser?.role === 'Super Admin' || currentUser?.role === 'Admin';
  }, [currentUser]);

  // Helper to draw RSSI WiFi Signal
  const getWifiSignalStrength = (dBm: number) => {
    if (dBm === -99) return { label: 'Disconnected', color: 'text-slate-650', bars: 0 };
    if (dBm >= -60) return { label: 'Excellent', color: 'text-emerald-400', bars: 4 };
    if (dBm >= -75) return { label: 'Good', color: 'text-blue-400', bars: 3 };
    if (dBm >= -88) return { label: 'Fair', color: 'text-amber-400', bars: 2 };
    return { label: 'Weak', color: 'text-rose-400', bars: 1 };
  };

  // Submit Add Device
  const handleAddDeviceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formId.trim() || !formName.trim() || !formMac.trim()) {
      alert('Fill out Device ID, Name, and MAC Address');
      return;
    }

    const payload: Device = {
      deviceId: formId.trim().toUpperCase(),
      name: formName.trim(),
      location: formLoc.trim() || 'Main Gate',
      ip: formIp.trim() || '192.168.1.100',
      mac: formMac.trim().toUpperCase(),
      wifiSignal: -60,
      status: 'online',
      lastSeen: new Date().toISOString(),
      firmwareVersion: 'v1.4.2'
    };

    addDevice(payload);

    // Sync to API
    fetch('/api/devices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    setShowAddModal(false);
    
    // Clear forms
    setFormId('');
    setFormName('');
    setFormLoc('');
    setFormMac('');
    setFormIp('');
  };

  // Delete Device
  const handleDeleteDevice = (deviceId: string) => {
    if (!canModify) return;
    if (confirm(`Are you sure you want to delete reader ${deviceId}?`)) {
      deleteDevice(deviceId);
      fetch(`/api/devices?deviceId=${deviceId}`, { method: 'DELETE' });
    }
  };

  // Toggle Device Disable/Enable
  const toggleDeviceState = (device: Device) => {
    if (!canModify) return;
    
    const action = device.status === 'online' ? 'disable' : 'enable';
    triggerDeviceAction(device.deviceId, action);

    // Sync to API
    const updated = {
      ...device,
      status: action === 'disable' ? ('offline' as const) : ('online' as const),
      lastSeen: new Date().toISOString()
    };
    fetch('/api/devices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
  };

  // Trigger simulated Reboot
  const triggerReboot = (deviceId: string) => {
    if (!canModify) return;
    setActingDeviceId(deviceId);
    setActionType('reboot');
    triggerDeviceAction(deviceId, 'disable'); // sets offline first

    setTimeout(() => {
      triggerDeviceAction(deviceId, 'enable'); // sets back online
      setActingDeviceId(null);
      setActionType(null);
      alert(`ESP32 Device ${deviceId} restarted successfully and re-established API handshake.`);
    }, 4000); // 4 seconds boot cycle simulation
  };

  // Trigger simulated Firmware Flash
  const triggerFirmwareFlash = (device: Device) => {
    if (!canModify) return;
    setActingDeviceId(device.deviceId);
    setActionType('flash');
    setFlashProgress(0);

    const interval = setInterval(() => {
      setFlashProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            // Flash complete
            const updated = {
              ...device,
              firmwareVersion: 'v1.5.0',
              lastSeen: new Date().toISOString()
            };
            updateDevice(updated);
            fetch('/api/devices', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(updated)
            });

            setActingDeviceId(null);
            setActionType(null);
            alert(`ESP32 Reader firmware upgraded to v1.5.0 successfully.`);
          }, 500);
          return 100;
        }
        return prev + 10;
      });
    }, 300); // simulation tick
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">ESP32 Device Config</h1>
          <p className="text-xs text-slate-400">Register microcontroller nodes, check WiFi RSSI signal strength, and trigger OTA commands.</p>
        </div>

        {canModify && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs text-white transition cursor-pointer font-semibold shadow-md shadow-blue-500/10"
          >
            <Plus className="w-4 h-4" />
            <span>Install Reader</span>
          </button>
        )}
      </div>

      {/* Warning banner */}
      <div className="p-3.5 rounded-2xl border border-blue-500/10 bg-blue-500/5 text-xs text-slate-400 flex gap-2.5 items-start">
        <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-300">ESP32 Hardware Connection Details:</p>
          <p>Mikrocontrollers connect dynamically by pinging the REST API endpoint <code className="text-blue-400 font-mono">/api/devices/scan</code>. All firmware pings automatically registers unregistered devices here.</p>
        </div>
      </div>

      {/* Devices Layout Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {devices.map((dev) => {
          const isOnline = dev.status === 'online';
          const wifi = getWifiSignalStrength(dev.wifiSignal);
          const isActing = actingDeviceId === dev.deviceId;

          return (
            <div 
              key={dev.deviceId}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between h-64 border border-[#27273C] shadow-lg relative overflow-hidden group hover:border-[#35354F] transition-all duration-300"
            >
              {/* Card top details */}
              <div className="space-y-3.5">
                <div className="flex justify-between items-start">
                  
                  {/* Status lights */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center justify-center text-slate-300">
                      <Cpu className={`w-5 h-5 ${isOnline ? 'text-blue-400' : 'text-slate-500'}`} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white tracking-wide">{dev.name}</h3>
                      <span className="text-[10px] text-slate-500 font-mono">{dev.deviceId}</span>
                    </div>
                  </div>

                  {/* Pulsing indicator */}
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                    <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 ping-glow-green' : 'bg-rose-500 ping-glow-red'}`} />
                    <span className={isOnline ? 'text-emerald-400' : 'text-rose-400'}>
                      {isOnline ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>

                </div>

                {/* Sub info grid */}
                <div className="grid grid-cols-2 gap-3 text-[11px] text-slate-400 font-medium">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Physical Location</span>
                    <span className="text-slate-200">{dev.location}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block">IP Address</span>
                    <span className="text-slate-200 font-mono">{dev.ip}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block">MAC Address</span>
                    <span className="text-slate-200 font-mono">{dev.mac}</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Firmware version</span>
                    <span className="text-slate-200">{dev.firmwareVersion}</span>
                  </div>
                </div>
              </div>

              {/* Bottom control items & Wifi Strength */}
              <div className="border-t border-[#222235] pt-3.5 flex justify-between items-center mt-4">
                
                {/* Wifi RSSI bar */}
                <div className="flex items-center gap-2">
                  <div className="flex items-end gap-0.5 h-3">
                    {[1, 2, 3, 4].map((bar) => (
                      <span 
                        key={bar} 
                        className={`w-1 rounded-sm ${
                          isOnline && bar <= wifi.bars 
                            ? 'bg-blue-400' 
                            : 'bg-slate-700/60'
                        }`}
                        style={{ height: `${bar * 25}%` }}
                      />
                    ))}
                  </div>
                  <span className={`text-[10px] font-semibold ${isOnline ? wifi.color : 'text-slate-500'}`}>
                    {isOnline ? `${wifi.label} (${dev.wifiSignal} dBm)` : 'Offline'}
                  </span>
                </div>

                {/* Simulated command buttons */}
                {canModify && (
                  <div className="flex gap-2">
                    
                    {/* Disable/Enable */}
                    <button
                      onClick={() => toggleDeviceState(dev)}
                      disabled={isActing}
                      className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        isOnline 
                          ? 'bg-rose-500/10 border-rose-500/15 hover:bg-rose-500/20 text-rose-400' 
                          : 'bg-emerald-500/10 border-emerald-500/15 hover:bg-emerald-500/20 text-emerald-400'
                      }`}
                      title={isOnline ? 'Disable device validations' : 'Re-enable device validations'}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>

                    {/* Reboot */}
                    {isOnline && (
                      <button
                        onClick={() => triggerReboot(dev.deviceId)}
                        disabled={isActing}
                        className="p-1.5 rounded-lg border border-[#27273C] bg-white/3 hover:bg-white/5 text-slate-300 hover:text-white transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                        title="Reboot ESP32 reader"
                      >
                        <RotateCw className={`w-3.5 h-3.5 ${isActing && actionType === 'reboot' ? 'animate-spin' : ''}`} />
                      </button>
                    )}

                    {/* Flash OTA */}
                    {isOnline && dev.firmwareVersion !== 'v1.5.0' && (
                      <button
                        onClick={() => triggerFirmwareFlash(dev)}
                        disabled={isActing}
                        className="p-1.5 rounded-lg border border-[#27273C] bg-blue-600/10 hover:bg-blue-600/20 border-blue-500/20 text-blue-400 hover:text-blue-300 transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                        title="Flash OTA Firmware v1.5.0"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Delete reader */}
                    {!isOnline && (
                      <button
                        onClick={() => handleDeleteDevice(dev.deviceId)}
                        className="p-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/25 text-rose-450 transition cursor-pointer"
                        title="Delete Reader config"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Progress overlay for OTA updates */}
              {isActing && actionType === 'flash' && (
                <div className="absolute inset-0 bg-[#0C0C14]/90 flex flex-col justify-center items-center p-4 z-10">
                  <div className="w-full max-w-[200px] space-y-2 text-center">
                    <p className="text-xs text-white font-semibold flex items-center gap-1.5 justify-center">
                      <RotateCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                      <span>Flashing OTA Firmware...</span>
                    </p>
                    
                    <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-blue-500 transition-all duration-300" style={{ width: `${flashProgress}%` }} />
                    </div>
                    
                    <span className="text-[10px] font-mono text-slate-400">{flashProgress}% Complete</span>
                  </div>
                </div>
              )}

              {/* Rebooting overlay */}
              {isActing && actionType === 'reboot' && (
                <div className="absolute inset-0 bg-[#0C0C14]/85 flex flex-col justify-center items-center p-4 z-10">
                  <div className="text-center space-y-1.5">
                    <RotateCw className="w-6 h-6 animate-spin text-blue-400 mx-auto" />
                    <p className="text-xs text-white font-semibold">Simulating Reboot Cycle</p>
                    <span className="text-[9px] text-slate-500">Establishing Wi-Fi Connection...</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Install Reader Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-400" />
                <span>Register ESP32 Reader</span>
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDeviceSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Device ID (Hardware Key)</label>
                <input
                  type="text"
                  placeholder="e.g. DEV-ESP32-FRONT"
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Friendly Name</label>
                <input
                  type="text"
                  placeholder="e.g. Front Gate Access"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Location (Physical)</label>
                <input
                  type="text"
                  placeholder="e.g. Building C North Lobby"
                  value={formLoc}
                  onChange={(e) => setFormLoc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">MAC Address</label>
                  <input
                    type="text"
                    placeholder="24:0A:C4:..."
                    value={formMac}
                    onChange={(e) => setFormMac(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                    required
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Local IP Address</label>
                  <input
                    type="text"
                    placeholder="192.168.1.100"
                    value={formIp}
                    onChange={(e) => setFormIp(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#222235] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Install Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
