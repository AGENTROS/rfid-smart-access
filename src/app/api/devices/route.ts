import { NextResponse } from 'next/server';
import { dbService, Device } from '@/lib/db';

export async function GET() {
  try {
    const devices = await dbService.getDevices();
    return NextResponse.json(devices);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { deviceId, name, location, firmwareVersion, status } = body;

    if (!deviceId || !name) {
      return NextResponse.json({ error: 'Missing deviceId or name' }, { status: 400 });
    }

    const devices = await dbService.getDevices();
    const existing = devices.find(d => d.deviceId === deviceId);

    const device: Device = {
      deviceId,
      name,
      location: location || 'Building Entrance',
      ip: body.ip || (existing ? existing.ip : '0.0.0.0'),
      mac: body.mac || (existing ? existing.mac : '00:00:00:00:00:00'),
      wifiSignal: body.wifiSignal || (existing ? existing.wifiSignal : -50),
      status: status || (existing ? existing.status : 'online'),
      lastSeen: existing ? existing.lastSeen : new Date().toISOString(),
      firmwareVersion: firmwareVersion || (existing ? existing.firmwareVersion : 'v1.0.0'),
    };

    await dbService.saveDevice(device);

    return NextResponse.json({ success: true, device });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const deviceId = searchParams.get('deviceId');

    if (!deviceId) {
      return NextResponse.json({ error: 'Missing deviceId parameter' }, { status: 400 });
    }

    await dbService.deleteDevice(deviceId);

    return NextResponse.json({ success: true, message: 'Device deleted successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
