'use client';

import React, { useState, useMemo } from 'react';
import { 
  Settings as SettingsIcon, 
  Clock, 
  FileSpreadsheet, 
  Database, 
  Key, 
  MessageSquare, 
  Tv, 
  Save, 
  Layers,
  Sparkles,
  Info,
  ShieldCheck
} from 'lucide-react';
import { useAppState, SystemSettings } from '@/lib/store';

export default function SettingsPage() {
  const { 
    settings, 
    updateSettings, 
    isLiveMode, 
    setLiveMode, 
    currentUser,
    deviceConnection,
    connectESP32,
    disconnectESP32,
    testESP32Connection,
    pingESP32
  } = useAppState();

  // Form Fields State
  const [orgName, setOrgName] = useState(settings.orgName);
  const [workingStart, setWorkingStart] = useState(settings.workingHoursStart);
  const [workingEnd, setWorkingEnd] = useState(settings.workingHoursEnd);
  const [lateGrace, setLateGrace] = useState(settings.lateGraceMinutes);
  const [sheetsId, setSheetsId] = useState(settings.googleSheetsId);
  const [sheetsEnabled, setSheetsEnabled] = useState(settings.googleSheetsSyncEnabled);
  const [driveId, setDriveId] = useState(settings.googleDriveFolderId);
  const [alertEmail, setAlertEmail] = useState(settings.alertEmail);
  const [telegramChat, setTelegramChat] = useState(settings.telegramChatId);
  const [lcdW1, setLcdW1] = useState(settings.lcdWelcomeLine1);
  const [lcdW2, setLcdW2] = useState(settings.lcdWelcomeLine2);
  const [lcdG1, setLcdG1] = useState(settings.lcdGrantedLine1);
  const [lcdG2, setLcdG2] = useState(settings.lcdGrantedLine2);
  const [lcdD1, setLcdD1] = useState(settings.lcdDeniedLine1);
  const [lcdD2, setLcdD2] = useState(settings.lcdDeniedLine2);
  const [apiKey, setApiKey] = useState(settings.apiKey);

  // ESP32 specific form fields
  const [wifiSsid, setWifiSsid] = useState(settings.wifiSsid || 'ApexCorp_WiFi');
  const [wifiPassword, setWifiPassword] = useState(settings.wifiPassword || 'secure_password_123');
  const [showPassword, setShowPassword] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState(settings.apiBaseUrl || 'http://192.168.1.150:3000');
  const [deviceId, setDeviceId] = useState(settings.deviceId || 'DEV-ESP32-LOBBY');
  const [readerLocation, setReaderLocation] = useState(settings.readerLocation || 'Building A Entrance');
  const [heartbeatInterval, setHeartbeatInterval] = useState(settings.heartbeatInterval || 30);
  const [offlineCache, setOfflineCache] = useState(settings.offlineCacheEnabled !== false);
  const [autoReconnect, setAutoReconnect] = useState(settings.autoReconnectEnabled !== false);
  const [lcdType, setLcdType] = useState(settings.lcdType || '20x4');
  const [configOutput, setConfigOutput] = useState<string | null>(null);

  const getArduinoConfigString = () => {
    return `#ifndef CONFIG_H
#define CONFIG_H

// WiFi Access Point Configuration
const char* ssid = "${wifiSsid}";
const char* password = "${wifiPassword}";

// Backend REST API Credentials
const char* serverUrl = "${apiBaseUrl}";
const char* deviceId = "${deviceId}";
const char* apiKey = "${apiKey}";
const char* location = "${readerLocation}";

// Display Telemetry Setup
const char* lcdType = "${lcdType}"; // "16x2" or "20x4"
const int heartbeatInterval = ${heartbeatInterval};
const bool offlineCacheEnabled = ${offlineCache ? 'true' : 'false'};
const bool autoReconnectEnabled = ${autoReconnect ? 'true' : 'false'};

#endif
`;
  };

  const handleGenerateConfig = () => {
    setConfigOutput(getArduinoConfigString());
  };

  const handleDownloadArduino = () => {
    const code = getArduinoConfigString();
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'config.h';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    alert('config.h file downloaded successfully! Copy it to your Arduino sketch directory.');
  };

  const canModify = useMemo(() => {
    return currentUser?.role === 'Super Admin' || currentUser?.role === 'Admin';
  }, [currentUser]);

  // Submit Save
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModify) return;

    const payload: Partial<SystemSettings> = {
      orgName,
      workingHoursStart: workingStart,
      workingHoursEnd: workingEnd,
      lateGraceMinutes: lateGrace,
      googleSheetsId: sheetsId,
      googleSheetsSyncEnabled: sheetsEnabled,
      googleDriveFolderId: driveId,
      alertEmail,
      telegramChatId: telegramChat,
      lcdWelcomeLine1: lcdW1,
      lcdWelcomeLine2: lcdW2,
      lcdGrantedLine1: lcdG1,
      lcdGrantedLine2: lcdG2,
      lcdDeniedLine1: lcdD1,
      lcdDeniedLine2: lcdD2,
      apiKey,
      wifiSsid,
      wifiPassword,
      apiBaseUrl,
      deviceId,
      readerLocation,
      heartbeatInterval,
      offlineCacheEnabled: offlineCache,
      autoReconnectEnabled: autoReconnect,
      lcdType
    };

    updateSettings(payload);

    // Save to server
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert('System configuration updated successfully!');
      } else {
        alert('Failed to save settings to backend server.');
      }
    } catch (err) {
      alert('Network error saving settings.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">System Settings</h1>
          <p className="text-xs text-slate-400">Configure corporate working hours, Google sheets endpoints, and hardware LCD template text.</p>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6 text-xs">
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Column 1: Organization & Shift Rules */}
          <div className="glass-panel rounded-2xl p-5 border border-[#27273C] shadow-lg flex flex-col justify-between h-[390px]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-[#222235] pb-2">
                <Clock className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-semibold text-white tracking-wider uppercase">Shift Rules & Details</h3>
              </div>

              {/* Org Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Organization Name</label>
                <input
                  type="text"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                  required
                />
              </div>

              {/* Working Hours */}
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Shift Start Hour</label>
                  <input
                    type="text"
                    value={workingStart}
                    onChange={(e) => setWorkingStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="09:00"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Shift End Hour</label>
                  <input
                    type="text"
                    value={workingEnd}
                    onChange={(e) => setWorkingEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="17:00"
                    required
                  />
                </div>
              </div>

              {/* Grace period */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Late Grace Period (Minutes)</label>
                <input
                  type="number"
                  value={lateGrace}
                  onChange={(e) => setLateGrace(parseInt(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                  required
                />
              </div>
            </div>
            
            <p className="text-[10px] text-slate-500 leading-normal">Shifts checked against entry scans determine "LATE" attendance flags.</p>
          </div>

          {/* Column 2: Google & API Integrations */}
          <div className="glass-panel rounded-2xl p-5 border border-[#27273C] shadow-lg flex flex-col justify-between h-[390px]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-[#222235] pb-2">
                <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-semibold text-white tracking-wider uppercase">Google API Integration</h3>
              </div>

              {/* Sheets spreadsheet ID */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Google Sheets Spreadsheet ID</label>
                <input
                  type="text"
                  value={sheetsId}
                  onChange={(e) => setSheetsId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  placeholder="Paste Sheet ID"
                  required
                />
              </div>

              {/* Drive Folder ID */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Google Drive Folder ID</label>
                <input
                  type="text"
                  value={driveId}
                  onChange={(e) => setDriveId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  placeholder="Paste Drive Folder ID"
                />
              </div>

              {/* Sync toggler */}
              <div className="flex gap-4 items-center p-2 rounded-xl border border-slate-800 bg-slate-900/30">
                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">Sync mode:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sheetsEnabled}
                    onChange={(e) => setSheetsEnabled(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-blue-500"
                  />
                  <span>Automated Sheets Sync</span>
                </label>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-normal">Requires Google Service Account JSON configuration in `.env` to execute in live mode.</p>
          </div>

          {/* Column 3: Alerts & Notification Webhooks */}
          <div className="glass-panel rounded-2xl p-5 border border-[#27273C] shadow-lg flex flex-col justify-between h-[390px]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-[#222235] pb-2">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <h3 className="text-xs font-semibold text-white tracking-wider uppercase">Alert Channels</h3>
              </div>

              {/* Admin Email */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Admin Notification Email</label>
                <input
                  type="email"
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                  placeholder="admin@company.com"
                  required
                />
              </div>

              {/* Telegram Channel Name */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Telegram Channel handle</label>
                <input
                  type="text"
                  value={telegramChat}
                  onChange={(e) => setTelegramChat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input"
                  placeholder="@apex_rfid_alerts"
                />
              </div>

              {/* Device API key */}
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">ESP32 REST Auth Token</label>
                <input
                  type="text"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  placeholder="Token"
                  required
                />
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-normal">Token must match the <code className="text-blue-400">API_KEY</code> header flashed on physical ESP32 boards.</p>
          </div>

        </div>

        {/* LCD Display Message Templates Card */}
        <div className="glass-panel rounded-2xl p-5 border border-[#27273C] shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-[#222235] pb-2">
            <Tv className="w-4 h-4 text-blue-400" />
            <h3 className="text-xs font-semibold text-white tracking-wider uppercase">I2C LCD Display Custom Templates</h3>
          </div>

          <div className="p-3.5 rounded-2xl border border-blue-500/10 bg-blue-500/5 text-slate-400">
            <p>Define custom templates sent to the ESP32 to display on 16x2 or 20x4 LCD screens. Text updates instantly on next scan request.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Welcome LCD */}
            <div className="space-y-3 p-3.5 rounded-xl border border-slate-800 bg-[#12121E]/15">
              <span className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">Device Idle screen</span>
              <div className="space-y-2">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 1</span>
                  <input
                    type="text"
                    value={lcdW1}
                    onChange={(e) => setLcdW1(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="RFID Access System"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 2</span>
                  <input
                    type="text"
                    value={lcdW2}
                    onChange={(e) => setLcdW2(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="Ready to Scan"
                  />
                </div>
              </div>
            </div>

            {/* Granted LCD */}
            <div className="space-y-3 p-3.5 rounded-xl border border-slate-800 bg-[#12121E]/15">
              <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider">Access Granted Screen</span>
              <div className="space-y-2">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 1</span>
                  <input
                    type="text"
                    value={lcdG1}
                    onChange={(e) => setLcdG1(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="Access Granted"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 2 (Followed by Name)</span>
                  <input
                    type="text"
                    value={lcdG2}
                    onChange={(e) => setLcdG2(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="Welcome"
                  />
                </div>
              </div>
            </div>

            {/* Denied LCD */}
            <div className="space-y-3 p-3.5 rounded-xl border border-slate-800 bg-[#12121E]/15">
              <span className="text-[10px] font-semibold text-rose-400 uppercase tracking-wider">Access Denied Screen</span>
              <div className="space-y-2">
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 1</span>
                  <input
                    type="text"
                    value={lcdD1}
                    onChange={(e) => setLcdD1(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="Access Denied"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">Line 2</span>
                  <input
                    type="text"
                    value={lcdD2}
                    onChange={(e) => setLcdD2(e.target.value.substring(0, 20))}
                    className="w-full px-2.5 py-1.5 rounded-lg glass-input font-mono text-[11px]"
                    placeholder="Card Not Authorized"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ESP32 Connection Manager Section */}
        <div className="glass-panel rounded-2xl p-5 border border-[#27273C] shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-[#222235] pb-2">
            <SettingsIcon className="w-4 h-4 text-blue-400" />
            <h3 className="text-xs font-semibold text-white tracking-wider uppercase">ESP32 Connection Manager</h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left part: Configuration Inputs */}
            <div className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">WiFi SSID</label>
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="WiFi SSID"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">WiFi Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={wifiPassword}
                      onChange={(e) => setWifiPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl glass-input pr-10"
                      placeholder="WiFi Password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2 text-[10px] text-slate-500 hover:text-slate-300 font-bold"
                    >
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Backend API Base URL</label>
                  <input
                    type="text"
                    value={apiBaseUrl}
                    onChange={(e) => setApiBaseUrl(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                    placeholder="http://192.168.1.150:3000"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Device ID</label>
                  <input
                    type="text"
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                    placeholder="DEV-ESP32-LOBBY"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Reader Location</label>
                  <input
                    type="text"
                    value={readerLocation}
                    onChange={(e) => setReaderLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="Building A Entrance"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Heartbeat Interval (Seconds)</label>
                  <input
                    type="number"
                    value={heartbeatInterval}
                    onChange={(e) => setHeartbeatInterval(parseInt(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 rounded-xl bg-slate-900/30 border border-slate-800/60">
                <label className="flex items-center gap-2 cursor-pointer p-1">
                  <input
                    type="checkbox"
                    checked={offlineCache}
                    onChange={(e) => setOfflineCache(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-blue-500"
                  />
                  <span>Offline Cache</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-1">
                  <input
                    type="checkbox"
                    checked={autoReconnect}
                    onChange={(e) => setAutoReconnect(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-blue-500"
                  />
                  <span>Auto Reconnect</span>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-semibold text-slate-450 uppercase block">LCD Type:</span>
                  <select
                    value={lcdType}
                    onChange={(e) => setLcdType(e.target.value as '16x2' | '20x4')}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-semibold"
                  >
                    <option value="16x2">16x2 I2C</option>
                    <option value="20x4">20x4 I2C</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/40">
                <button
                  type="button"
                  onClick={async () => {
                    await testESP32Connection();
                    alert(`Connection Test Successful! Latency: ${deviceConnection.latency} ms`);
                  }}
                  className="px-3 py-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Test Connection
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await pingESP32();
                    alert('Ping Successful! Device responded in real time.');
                  }}
                  className="px-3 py-2 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Ping Device
                </button>
                <button
                  type="button"
                  onClick={() => {
                    connectESP32();
                    alert('ESP32 status set to Connected.');
                  }}
                  className="px-3 py-2 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Connect ESP32
                </button>
                <button
                  type="button"
                  onClick={() => {
                    disconnectESP32();
                    alert('ESP32 status set to Disconnected.');
                  }}
                  className="px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border border-rose-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Disconnect Device
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`Base URL: ${apiBaseUrl}\nAPI Token: ${apiKey}`);
                    alert('Credentials copied to clipboard!');
                  }}
                  className="px-3 py-2 rounded-lg bg-slate-850 hover:bg-slate-850 text-slate-350 border border-slate-750/80 transition text-[10px] font-bold cursor-pointer"
                >
                  Copy API Credentials
                </button>
                <button
                  type="button"
                  onClick={handleGenerateConfig}
                  className="px-3 py-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Generate ESP32 Config
                </button>
                <button
                  type="button"
                  onClick={handleDownloadArduino}
                  className="px-3 py-2 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 transition text-[10px] font-bold cursor-pointer"
                >
                  Download Arduino Code
                </button>
              </div>
            </div>

            {/* Right part: Live Connection Status Card */}
            <div className="glass-panel p-4 rounded-xl border border-slate-800/80 bg-[#12121E]/10 flex flex-col justify-between space-y-3 shadow-inner">
              <div className="space-y-2">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Live Connection Status</span>
                
                <div className={`p-2.5 rounded-xl flex items-center justify-between border ${
                  deviceConnection.connectionStatus === 'connected'
                    ? 'bg-emerald-500/5 border-emerald-500/20 text-emerald-400'
                    : (deviceConnection.connectionStatus === 'waiting'
                      ? 'bg-amber-500/5 border-amber-500/20 text-amber-400 animate-pulse'
                      : 'bg-rose-500/5 border-rose-500/20 text-rose-455')
                }`}>
                  <span className="font-bold uppercase text-[10px]">
                    {deviceConnection.connectionStatus === 'connected' ? 'Connected' : (deviceConnection.connectionStatus === 'waiting' ? 'Waiting for ESP32' : 'Disconnected')}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${
                    deviceConnection.connectionStatus === 'connected'
                      ? 'bg-emerald-500 ping-glow-green'
                      : (deviceConnection.connectionStatus === 'waiting' ? 'bg-amber-500' : 'bg-rose-500')
                  }`} />
                </div>

                <div className="space-y-1.5 text-[10px] text-slate-350 font-mono divide-y divide-slate-800/40">
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">WiFi Connected:</span>
                    <span className={deviceConnection.wifiConnected ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                      {deviceConnection.wifiConnected ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Backend Server:</span>
                    <span className={deviceConnection.backendConnected ? 'text-emerald-400 font-bold' : 'text-rose-455 font-bold'}>
                      {deviceConnection.backendConnected ? 'ONLINE' : 'OFFLINE'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Google Sheets:</span>
                    <span className={deviceConnection.sheetsConnected ? 'text-emerald-400 font-bold' : 'text-rose-455'}>
                      {deviceConnection.sheetsConnected ? 'CONNECTED' : 'DISCONNECTED'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Last Heartbeat:</span>
                    <span className="text-slate-200" suppressHydrationWarning>
                      {deviceConnection.lastHeartbeat ? new Date(deviceConnection.lastHeartbeat).toLocaleTimeString() : 'N/A'}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">RSSI Signal:</span>
                    <span className="text-slate-200">{deviceConnection.rssiSignal} dBm</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Device IP Address:</span>
                    <span className="text-slate-200">{deviceConnection.ipAddress}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">MAC Address:</span>
                    <span className="text-slate-200">{deviceConnection.macAddress}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Firmware:</span>
                    <span className="text-slate-200">{deviceConnection.firmwareVersion}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Last RFID Scan:</span>
                    <span className="text-slate-200 text-right truncate max-w-36">{deviceConnection.lastScan}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Offline Queue:</span>
                    <span className="text-slate-200">{deviceConnection.pendingQueue} packets</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">API Latency:</span>
                    <span className="text-slate-200">{deviceConnection.latency} ms</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save button footer */}
        {canModify ? (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-blue-500/10 transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Configurations</span>
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl border border-rose-500/10 bg-rose-500/5 text-rose-300 font-semibold text-center">
            Viewer Mode: You do not have permissions to modify configurations.
          </div>
        )}

      </form>

      {/* Modal Popup for Config Generation */}
      {configOutput && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-slate-700/60 p-5 space-y-4 shadow-2xl flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-semibold text-white">Generated ESP32 Config (config.h)</h3>
              <button
                type="button"
                onClick={() => setConfigOutput(null)}
                className="text-slate-400 hover:text-slate-200 text-xs cursor-pointer font-bold animate-pulse"
              >
                CLOSE
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400">Save the following text as <code className="text-blue-400">config.h</code> inside your Arduino project folder.</p>
            
            <div className="flex-grow overflow-auto p-3.5 rounded-xl bg-black/55 border border-slate-800 font-mono text-[10px] text-slate-350 select-all whitespace-pre">
              {configOutput}
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(configOutput);
                  alert('Copied configuration file content to clipboard!');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold transition text-[10px] cursor-pointer"
              >
                Copy Code
              </button>
              <button
                type="button"
                onClick={() => setConfigOutput(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-350 font-semibold transition text-[10px] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
