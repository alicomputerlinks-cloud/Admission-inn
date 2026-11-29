import { BookingRecord, SiteConfig } from '../data/admissionData';

export const DRIVE_BACKUP_FILENAME = 'admission-inn-site-data.json';

export interface DriveBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  siteConfig: SiteConfig;
  bookings: BookingRecord[];
}

export interface DriveFileSummary {
  id: string;
  name: string;
  modifiedTime?: string;
}

export async function findBackupFile(
  accessToken: string
): Promise<DriveFileSummary | null> {
  const query = encodeURIComponent(
    `name='${DRIVE_BACKUP_FILENAME}' and trashed=false`
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&spaces=drive&fields=files(id,name,modifiedTime)`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive search failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function saveBackupToDrive(
  accessToken: string,
  payload: DriveBackupPayload
): Promise<DriveFileSummary> {
  const existing = await findBackupFile(accessToken);
  const boundary = 'admission_inn_drive_boundary_2026';
  const metadata = {
    name: DRIVE_BACKUP_FILENAME,
    mimeType: 'application/json',
  };
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(payload, null, 2)}\r\n` +
    `--${boundary}--`;

  const url = existing
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existing.id)}?uploadType=multipart&fields=id,name,modifiedTime`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime`;

  const res = await fetch(url, {
    method: existing ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive save failed (${res.status}): ${errText}`);
  }
  return (await res.json()) as DriveFileSummary;
}

export async function loadBackupFromDrive(
  accessToken: string,
  fileId?: string
): Promise<{ file: DriveFileSummary; payload: DriveBackupPayload } | null> {
  let targetFile: DriveFileSummary | null = fileId
    ? { id: fileId, name: DRIVE_BACKUP_FILENAME }
    : await findBackupFile(accessToken);

  if (!targetFile) return null;

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(targetFile.id)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive download failed (${res.status}): ${errText}`);
  }
  const payload = (await res.json()) as DriveBackupPayload;
  return { file: targetFile, payload };
}
