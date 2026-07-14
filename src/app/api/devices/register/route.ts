import { NextResponse } from 'next/server';
import { dbService, Device } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { deviceId, name, location, ip, mac, firmwareVersion } = body;

    if (!deviceId || !name || !mac) {
      return NextResponse.json(
        { error: 'Missing required fields: deviceId, name, mac' },
        { status: 400 }
      );
    }

    const device: Device = {
      deviceId,
      name,
      location: location || 'Building Entrance',
      ip: ip || '0.0.0.0',
      mac,
      wifiSignal: body.wifiSignal || -50,
      status: 'online',
      lastSeen: new Date().toISOString(),
      firmwareVersion: firmwareVersion || 'v1.0.0',
    };

    await dbService.saveDevice(device);

    return NextResponse.json({ success: true, message: 'Device registered successfully', device });
  } catch (err: any) {
    return NextResponse.json({ error: 'Invalid payload', details: err.message }, { status: 400 });
  }
}
