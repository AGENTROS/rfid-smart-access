import { NextResponse } from 'next/server';
import { dbService } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { deviceId, wifiSignal, ip } = body;

    if (!deviceId) {
      return NextResponse.json({ error: 'Missing deviceId' }, { status: 400 });
    }

    const devices = await dbService.getDevices();
    const device = devices.find(d => d.deviceId === deviceId);

    if (!device) {
      return NextResponse.json({ error: 'Device not registered' }, { status: 404 });
    }

    const updatedDevice = {
      ...device,
      status: 'online' as const,
      wifiSignal: wifiSignal !== undefined ? wifiSignal : device.wifiSignal,
      ip: ip || device.ip,
      lastSeen: new Date().toISOString(),
    };

    await dbService.saveDevice(updatedDevice);

    return NextResponse.json({ success: true, message: 'Heartbeat recorded' });
  } catch (err: any) {
    return NextResponse.json({ error: 'Invalid payload', details: err.message }, { status: 400 });
  }
}
