import { NextResponse } from 'next/server';
import { dbService } from '@/lib/db';
import { appendScanLogToSheet } from '@/lib/sheetsService';

export async function POST() {
  try {
    const [logs, settings] = await Promise.all([
      dbService.getLogs(),
      dbService.getSettings()
    ]);

    // Find all failed or pending sheets sync logs
    const pendingLogs = logs.filter(l => l.sheetsSyncStatus === 'pending' || l.sheetsSyncStatus === 'failed');
    
    if (pendingLogs.length === 0) {
      return NextResponse.json({ success: true, syncedCount: 0, message: 'All logs are already synchronized.' });
    }

    let syncedCount = 0;
    
    // Attempt sequential syncs
    for (const log of pendingLogs) {
      try {
        const success = await appendScanLogToSheet(settings.googleSheetsId, log);
        if (success) {
          await dbService.updateLog(log.id, { sheetsSyncStatus: 'synced' });
          syncedCount++;
        } else {
          await dbService.updateLog(log.id, { sheetsSyncStatus: 'failed' });
        }
      } catch (err) {
        console.error(`Failed to manually sync log ${log.id}:`, err);
        await dbService.updateLog(log.id, { sheetsSyncStatus: 'failed' });
      }
    }

    return NextResponse.json({ 
      success: true, 
      syncedCount, 
      message: `Successfully synchronized ${syncedCount} of ${pendingLogs.length} logs to Google Sheets.` 
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
