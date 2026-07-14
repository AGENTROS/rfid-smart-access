import { NextResponse } from 'next/server';
import { dbService } from '@/lib/db';
import { broadcastWebSocket } from '@/lib/wsService';

export async function GET() {
  try {
    const alerts = await dbService.getSecurityAlerts();
    return NextResponse.json(alerts);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, user } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing alert ID' }, { status: 400 });
    }

    const userName = user || 'Admin';
    await dbService.acknowledgeAlert(id, userName);
    
    // Broadcast the update to all clients
    const alerts = await dbService.getSecurityAlerts();
    broadcastWebSocket('SECURITY_ALERTS_UPDATED', alerts);

    return NextResponse.json({ success: true, message: 'Alert acknowledged successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    await dbService.clearSecurityAlerts();
    
    // Broadcast empty list to all dashboards
    broadcastWebSocket('SECURITY_ALERTS_UPDATED', []);

    return NextResponse.json({ success: true, message: 'All alerts cleared successfully' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
