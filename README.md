# 🔐 Cloud-Connected IoT RFID Smart Access & Attendance Dashboard

A production-ready, enterprise-grade Web Application & IoT Firmware solution for RFID Access Control and Attendance Management. Inspired by premium dashboard designs (Apple, Linear, Stripe, Notion), this system runs in **Simulation Mode** out-of-the-box using a local JSON database and transitions into **Live Production Mode** (Firebase Firestore, Google Sheets, and Google Drive) with a simple environment configuration change.

---

## 🚀 Key Features

### 1. 📊 Real-Time Analytics Dashboard
- Interactive charts built with **Recharts** displaying hourly traffic densities, weekly access distributions, and success/denial rates.
- Live Timeline Activity Feed showing scans as they happen with smooth micro-animations powered by **Framer Motion**.
- Pulse status indicators for device connection states.

### 2. 🚨 Security Alerts Hub (Real-Time Siren & WebSockets)
- Logs unauthorized, expired, deactivated, or unregistered card swipes.
- **Consecutive Attempt Escalation**: If the same invalid card is swiped 3 times in 2 minutes, it raises a **Critical Alarm**, returns a lockout payload to the ESP32 (LED ON & continuous buzzer for 5 seconds), and highlights the log in pulsing red.
- **Audio Siren Synthesis**: Uses the browser's native **Web Audio API** to generate warning beeps and alert sounds directly in the dashboard (no audio assets required).
- WebSocket-driven instant popup alerts on all connected admin terminals.

### 3. ⚙️ ESP32 Connection Manager
- Configure WiFi SSID, password, Backend API Base URL, Heartbeat intervals, and LCD type (16x2 vs 20x4 I2C) directly from the Settings Panel.
- **Dynamic Config Generator**: Automatically creates a `config.h` header file from settings inputs for plug-and-play compile.
- Live Telemetry Card displaying device IP address, MAC, RSSI signal strength, pending offline queues, and request latency.

### 4. 👥 Personnel & Card CRUD Management
- Full personnel profiles list with search, pagination, and multi-filters.
- Card binder: easily assign unassigned card UIDs to users or report lost credentials to block them immediately.
- Bulk import system: import entire departments of employees via copy-pasting CSV strings.

### 5. 📅 Attendance Sheets & Shifts
- Attendance logs with entry/exit stamps, total duration calculations, late arrival grace-threshold checks, and early departure flags.
- CSV, Excel, and PDF reporting exports.

---

## 🛠️ Technology Stack

- **Frontend**: Next.js 15+ (App Router), TypeScript, Tailwind CSS, Zustand, Recharts, Framer Motion, Lucide Icons.
- **Backend & APIs**: Next.js Route Handlers, Node.js WebSocket (`ws` library), Google Sheets API, Google Drive API.
- **Database**: Dual-mode engine supporting:
  - **Demo Mode**: Memory & local file-system (`mock-db.json`)
  - **Live Mode**: Google Firebase Admin SDK (Firestore & Auth)
- **IoT Firmware**: C++ Arduino sketch for ESP32 utilizing SPI MFRC522 RFID readers, I2C LiquidCrystal (16x2 / 20x4) displays, and HTTP REST Clients.

---

## 📁 Repository Structure

- `/src/app/` - Next.js App Router views, components, and backend API routes.
- `/src/components/` - Sidebar, Header, Analytics charts, and RealTime WebSocket listener.
- `/src/lib/` - Zustand State Store, Firestore database manager, Google Sheets synchronization, and Google Drive upload services.
- `esp32_rfid_lcd_firmware.ino` - C++ Arduino firmware source code for ESP32.
- `src/scratch/test-api.js` - Mock API verification script to emulate client transactions.

---

## 🏁 Quick Start (Local Run)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Next.js Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

### 3. Emulate Transactions
1. Go to **Dashboard** or **Live Monitoring**.
2. Click **Launch Simulator** in the sidebar operation footer to begin emulating real-time scans.
3. Observe live counter grids incrementing and charts shifting instantly.

---

## 🔌 Hardware Setup & Flashing

1. Connect your **MFRC522** (SPI) and **I2C LCD** to your ESP32 board.
2. Open the Settings panel inside the dashboard and configure your Wi-Fi credentials and API parameters in the **ESP32 Connection Manager**.
3. Click **Generate ESP32 Config** or **Download Arduino Code** to obtain the `config.h` configuration header.
4. Place `config.h` in the same directory as [esp32_rfid_lcd_firmware.ino](./esp32_rfid_lcd_firmware.ino).
5. Compile and flash the sketch to your ESP32 using the Arduino IDE.
