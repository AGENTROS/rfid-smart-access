import { google } from 'googleapis';
import { Readable } from 'stream';

// Verify Google Credentials exist in env
const isGoogleConfigured = (): boolean => {
  return !!(
    process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
    process.env.GOOGLE_PRIVATE_KEY
  );
};

// Initialize JWT client if credentials exist
const getAuthClient = () => {
  if (!isGoogleConfigured()) return null;

  try {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const key = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

    return new google.auth.JWT({
      email,
      key,
      scopes: ['https://www.googleapis.com/auth/drive']
    });
  } catch (err) {
    console.error('Error creating Google auth client:', err);
    return null;
  }
};

/**
 * Creates or retrieves a subfolder in Google Drive.
 */
async function getOrCreateSubfolder(drive: any, parentFolderId: string, folderName: string): Promise<string> {
  try {
    // Search for existing subfolder
    const response = await drive.files.list({
      q: `'${parentFolderId}' in parents and name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    if (response.data.files && response.data.files.length > 0) {
      return response.data.files[0].id;
    }

    // Create new subfolder
    const fileMetadata = {
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      parents: [parentFolderId],
    };

    const folder = await drive.files.create({
      resource: fileMetadata,
      fields: 'id',
    });

    return folder.data.id;
  } catch (err) {
    console.error(`Error creating subfolder ${folderName}:`, err);
    throw err;
  }
}

/**
 * Uploads a text/buffer report file to Google Drive.
 * Automatically organizes by current /Year/Month/ folders.
 */
export async function uploadReportToDrive(
  parentFolderId: string,
  fileName: string,
  content: string | Buffer,
  mimeType: string = 'text/csv'
): Promise<string | null> {
  const auth = getAuthClient();

  if (!auth || !parentFolderId || parentFolderId.includes('DemoDriveFolder')) {
    console.log(`[Google Drive Service - Demo Mode] Simulated report upload for ${fileName}`);
    await new Promise(resolve => setTimeout(resolve, 500));
    return `mock-drive-file-id-${Date.now()}`;
  }

  try {
    const drive = google.drive({ version: 'v3', auth });

    // 1. Get current Year and Month
    const now = new Date();
    const yearStr = now.getFullYear().toString();
    const monthStr = now.toLocaleString('default', { month: '2-digit' }) + '-' + now.toLocaleString('default', { month: 'short' });

    // 2. Resolve Year Folder
    console.log(`[Google Drive Service] Resolving Year folder: ${yearStr}`);
    const yearFolderId = await getOrCreateSubfolder(drive, parentFolderId, yearStr);

    // 3. Resolve Month Folder inside Year Folder
    console.log(`[Google Drive Service] Resolving Month folder: ${monthStr}`);
    const monthFolderId = await getOrCreateSubfolder(drive, yearFolderId, monthStr);

    // 4. Convert content to Readable Stream
    const bufferStream = new Readable();
    bufferStream.push(content);
    bufferStream.push(null);

    // 5. Upload File
    const fileMetadata = {
      name: fileName,
      parents: [monthFolderId],
    };

    const media = {
      mimeType: mimeType,
      body: bufferStream,
    };

    const response = await drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: 'id, webViewLink',
    });

    if (response.status === 200) {
      console.log(`[Google Drive Service] File uploaded successfully to Drive: ${response.data.id}`);
      return response.data.id || null;
    }
  } catch (err) {
    console.error('Google Drive Upload Error:', err);
  }

  return null;
}
