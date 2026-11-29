import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  HardDrive,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  ArtworkVariant,
  BookingRecord,
  BookingStatus,
  DEFAULT_SITE_CONFIG,
  DestinationInfo,
  PortfolioItem,
  sanitizeSiteConfig,
  ServiceItem,
  SiteConfig,
} from '../data/admissionData';
import {
  ADMIN_EMAIL,
  db,
  googleSignInWithDrive,
  handleFirestoreError,
  isAuthorizedAdmin,
  logoutAdmin,
  OperationType,
} from '../lib/firebase';
import {
  DRIVE_BACKUP_FILENAME,
  DriveBackupPayload,
  findBackupFile,
  loadBackupFromDrive,
  saveBackupToDrive,
} from '../lib/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';

type AdminTab =
  | 'general'
  | 'services'
  | 'destinations'
  | 'portfolio'
  | 'bookings'
  | 'backup';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

interface HiddenAdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  driveAccessToken: string | null;
  onDriveTokenUpdated: (token: string | null) => void;
  liveSiteConfig: SiteConfig;
}

async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 1000,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export const HiddenAdminPanel: React.FC<HiddenAdminPanelProps> = ({
  isOpen,
  onClose,
  user,
  driveAccessToken,
  onDriveTokenUpdated,
  liveSiteConfig,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('general');
  const [draft, setDraft] = useState<SiteConfig>(liveSiteConfig);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<
    'All' | BookingStatus
  >('All');

  const [authLoading, setAuthLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [lastDriveSync, setLastDriveSync] = useState<string | null>(null);
  const [driveFileId, setDriveFileId] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null
  );

  const isAdmin = isAuthorizedAdmin(user);

  useEffect(() => {
    if (!hasUnsavedChanges) {
      setDraft(liveSiteConfig);
    }
  }, [liveSiteConfig, hasUnsavedChanges]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !confirmDialog) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose, confirmDialog]);

  // Listen to bookings only when authenticated as verified admin
  useEffect(() => {
    if (!isOpen || !isAdmin) {
      setBookings([]);
      return;
    }

    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: BookingRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          let createdAtStr = 'Just now';
          if (data.createdAt && typeof data.createdAt.toDate === 'function') {
            createdAtStr = data.createdAt
              .toDate()
              .toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              });
          }
          return {
            id: d.id,
            reference: String(data.reference || d.id),
            service: String(data.service || ''),
            destination: String(data.destination || ''),
            mode: (data.mode || 'In-Office Visit') as BookingRecord['mode'],
            dateLabel: String(data.dateLabel || ''),
            timeSlot: String(data.timeSlot || ''),
            fullName: String(data.fullName || ''),
            phone: String(data.phone || ''),
            email: String(data.email || ''),
            notes: String(data.notes || ''),
            status: (data.status || 'Pending') as BookingStatus,
            createdAt: createdAtStr,
          };
        });
        setBookings(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'bookings');
      }
    );

    return () => unsubscribe();
  }, [isOpen, isAdmin]);

  // Check Drive backup status when Drive access token is available
  useEffect(() => {
    if (!isOpen || !isAdmin || !driveAccessToken) return;
    let cancelled = false;
    findBackupFile(driveAccessToken)
      .then((file) => {
        if (!cancelled && file) {
          setDriveFileId(file.id);
          if (file.modifiedTime) {
            setLastDriveSync(
              new Date(file.modifiedTime).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            );
          }
        }
      })
      .catch(() => {
        // Token may have expired; user can reconnect in Backup tab
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAdmin, driveAccessToken]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      const matchesStatus =
        bookingStatusFilter === 'All' || b.status === bookingStatusFilter;
      const matchesQuery =
        !q ||
        b.fullName.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.reference.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [bookings, bookingSearch, bookingStatusFilter]);

  if (!isOpen) return null;

  const updateDraft = (updater: (prev: SiteConfig) => SiteConfig) => {
    setDraft((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const handleGoogleLogin = async () => {
    setAuthLoading(true);
    setStatusBanner(null);
    try {
      const { user: signedUser, accessToken } = await googleSignInWithDrive();
      onDriveTokenUpdated(accessToken);
      if (!isAuthorizedAdmin(signedUser)) {
        setStatusBanner({
          type: 'error',
          text: `Access denied for ${signedUser.email || 'this account'}. Only ${ADMIN_EMAIL} is authorized.`,
        });
      } else {
        setStatusBanner({
          type: 'success',
          text: accessToken
            ? 'Signed in as Admin with Google Drive sync active.'
            : 'Signed in as Admin. Click "Connect Google Drive" in the Backup tab if Drive sync is needed.',
        });
      }
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Google Sign-In could not be completed.',
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const buildBackupPayload = (configToSave: SiteConfig): DriveBackupPayload => ({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    siteConfig: configToSave,
    bookings,
  });

  const performDriveBackup = async (configToSave: SiteConfig) => {
    if (!driveAccessToken) {
      throw new Error(
        'Google Drive token not active in this session. Reconnect Google Drive first.'
      );
    }
    setDriveSyncing(true);
    try {
      const savedFile = await saveBackupToDrive(
        driveAccessToken,
        buildBackupPayload(configToSave)
      );
      setDriveFileId(savedFile.id);
      setLastDriveSync(
        new Date().toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      );
      return savedFile;
    } finally {
      setDriveSyncing(false);
    }
  };

  const persistSiteConfigToFirestore = async (configToSave: SiteConfig) => {
    if (!user) throw new Error('Not signed in');
    const clean = sanitizeSiteConfig(configToSave);
    const configPath = 'siteConfig/main';
    try {
      await setDoc(doc(db, 'siteConfig', 'main'), {
        ...clean,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      setDraft(clean);
      setHasUnsavedChanges(false);
      return clean;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, configPath);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setStatusBanner(null);
    try {
      const clean = await persistSiteConfigToFirestore(draft);
      if (clean.autoDriveSync && driveAccessToken) {
        await performDriveBackup(clean);
        setStatusBanner({
          type: 'success',
          text: `Live site updated and auto-saved to Google Drive (${DRIVE_BACKUP_FILENAME}).`,
        });
      } else {
        setStatusBanner({
          type: 'success',
          text: 'All A-to-Z site changes saved to live database.',
        });
      }
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save changes.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleManualDriveSave = () => {
    if (!driveAccessToken) {
      setStatusBanner({
        type: 'error',
        text: 'Reconnect Google Drive first using the Sign in with Google button.',
      });
      return;
    }
    setConfirmDialog({
      title: driveFileId
        ? `Update '${DRIVE_BACKUP_FILENAME}' on Google Drive?`
        : `Create '${DRIVE_BACKUP_FILENAME}' on Google Drive?`,
      description: `This will save your complete website configuration, ${draft.services.length} services, ${draft.destinations.length} destinations, ${draft.portfolioItems.length} portfolio items, and ${bookings.length} client booking records to Google Drive.`,
      confirmLabel: 'Save to Google Drive',
      onConfirm: async () => {
        try {
          const clean = sanitizeSiteConfig(draft);
          await performDriveBackup(clean);
          setStatusBanner({
            type: 'success',
            text: `Complete site data saved to Google Drive (${DRIVE_BACKUP_FILENAME}).`,
          });
        } catch (err) {
          setStatusBanner({
            type: 'error',
            text:
              err instanceof Error
                ? err.message
                : 'Google Drive backup failed.',
          });
        }
      },
    });
  };

  const handleRestoreFromDrive = async () => {
    if (!driveAccessToken) {
      setStatusBanner({
        type: 'error',
        text: 'Reconnect Google Drive first to load your backup.',
      });
      return;
    }
    setDriveSyncing(true);
    setStatusBanner(null);
    try {
      const loaded = await loadBackupFromDrive(
        driveAccessToken,
        driveFileId || undefined
      );
      if (!loaded || !loaded.payload?.siteConfig) {
        setStatusBanner({
          type: 'info',
          text: `No '${DRIVE_BACKUP_FILENAME}' backup file found in your Google Drive yet.`,
        });
        return;
      }
      setConfirmDialog({
        title: `Restore website data from '${loaded.file.name}'?`,
        description: `Backup exported on ${new Date(
          loaded.payload.exportedAt
        ).toLocaleString()}. Confirming will replace your current live website settings, services, destinations, and portfolio gallery with the Google Drive backup.`,
        confirmLabel: 'Restore & Publish Live',
        danger: true,
        onConfirm: async () => {
          const restored = sanitizeSiteConfig(loaded.payload.siteConfig);
          await persistSiteConfigToFirestore(restored);
          setStatusBanner({
            type: 'success',
            text: 'Website restored from Google Drive and published live.',
          });
        },
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not read backup from Google Drive.',
      });
    } finally {
      setDriveSyncing(false);
    }
  };

  const handleDownloadJsonBackup = () => {
    const payload = buildBackupPayload(sanitizeSiteConfig(draft));
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = DRIVE_BACKUP_FILENAME;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<DriveBackupPayload> &
          Partial<SiteConfig>;
        const importedConfig = sanitizeSiteConfig(
          parsed.siteConfig ? parsed.siteConfig : parsed
        );
        setConfirmDialog({
          title: `Import configuration from '${file.name}'?`,
          description:
            'This will overwrite your current live website settings, services, destinations, and portfolio items.',
          confirmLabel: 'Import & Publish',
          danger: true,
          onConfirm: async () => {
            await persistSiteConfigToFirestore(importedConfig);
            setStatusBanner({
              type: 'success',
              text: 'JSON backup imported and published live.',
            });
          },
        });
      } catch {
        setStatusBanner({
          type: 'error',
          text: 'The selected file is not a valid Admission Inn JSON backup.',
        });
      }
    };
    reader.readAsText(file);
  };

  const handleResetToDefaults = () => {
    setConfirmDialog({
      title: 'Reset all site content to original defaults?',
      description:
        'This restores the default Admission Inn brand copy, WhatsApp settings, 4 services, 5 destinations, and 7 portfolio items. Client bookings in the database will not be deleted.',
      confirmLabel: 'Reset Site Content',
      danger: true,
      onConfirm: async () => {
        await persistSiteConfigToFirestore(DEFAULT_SITE_CONFIG);
        setStatusBanner({
          type: 'success',
          text: 'Site content reset to original defaults.',
        });
      },
    });
  };

  const handleUpdateBookingStatus = async (
    bookingId: string,
    status: BookingStatus
  ) => {
    const path = `bookings/${bookingId}`;
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { status });
      setStatusBanner({
        type: 'success',
        text: `Booking status updated to ${status}.`,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleDeleteBooking = (booking: BookingRecord) => {
    setConfirmDialog({
      title: `Delete booking ${booking.reference}?`,
      description: `This permanently deletes the consultation request from ${booking.fullName} (${booking.phone}).`,
      confirmLabel: 'Delete Booking',
      danger: true,
      onConfirm: async () => {
        const path = `bookings/${booking.id}`;
        try {
          await deleteDoc(doc(db, 'bookings', booking.id));
          setStatusBanner({
            type: 'success',
            text: `Deleted booking ${booking.reference}.`,
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      },
    });
  };

  const handleExportBookingsCsv = () => {
    const headers = [
      'Reference',
      'Status',
      'Full Name',
      'Phone',
      'Email',
      'Destination',
      'Service',
      'Mode',
      'Date',
      'Time',
      'Notes',
      'Created At',
    ];
    const escapeCell = (val: string) =>
      `"${String(val || '').replace(/"/g, '""')}"`;
    const rows = bookings.map((b) =>
      [
        b.reference,
        b.status,
        b.fullName,
        b.phone,
        b.email,
        b.destination,
        b.service,
        b.mode,
        b.dateLabel,
        b.timeSlot,
        b.notes,
        b.createdAt,
      ]
        .map(escapeCell)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'admission-inn-bookings.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hidden Admin Control Center"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-stretch justify-end"
    >
      <div className="w-full max-w-6xl bg-[#F8FAFC] text-[#081730] flex flex-col h-full shadow-2xl border-l border-slate-200">
        {/* Admin Top Header */}
        <div className="bg-[#081730] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#F5C808] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold truncate">
                Admin Control Center
              </h2>
              <p className="text-xs text-slate-300 truncate">
                Complete A-to-Z Site Control · Google Drive Auto-Backup
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={logoutAdmin}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status Feedback Banner */}
        {statusBanner && (
          <div
            className={`px-6 py-3 text-xs font-medium flex items-center justify-between gap-4 border-b ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : statusBanner.type === 'error'
                  ? 'bg-red-50 text-red-900 border-red-200'
                  : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-xs underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Authentication Gate if not verified Admin */}
        {!isAdmin ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
              <div className="w-12 h-12 rounded-xl bg-[#081730] text-[#F5C808] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-2xl font-bold text-[#081730]">
                  Administrator Sign-In Required
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Sign in with your verified Google administrator account (
                  <span className="font-semibold text-[#081730]">
                    {ADMIN_EMAIL}
                  </span>
                  ) to unlock complete A-to-Z site editing, client booking
                  management, and Google Drive auto-backup.
                </p>
              </div>

              {user && !isAdmin && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  Currently signed in as <strong>{user.email}</strong>, which is
                  not authorized as administrator.
                </div>
              )}

              <div className="pt-2 flex flex-col items-center gap-3">
                <GoogleSignInButton
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  label={
                    authLoading ? 'Signing in...' : 'Sign in with Google'
                  }
                />
                {user && (
                  <button
                    type="button"
                    onClick={logoutAdmin}
                    className="text-xs font-medium text-slate-500 hover:text-[#081730] cursor-pointer"
                  >
                    Switch Google Account
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs & Drive Sync Indicator */}
            <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'general', label: 'General & WhatsApp' },
                    { id: 'services', label: `Services (${draft.services.length})` },
                    {
                      id: 'destinations',
                      label: `Destinations (${draft.destinations.length})`,
                    },
                    {
                      id: 'portfolio',
                      label: `Portfolio (${draft.portfolioItems.length})`,
                    },
                    { id: 'bookings', label: `Bookings (${bookings.length})` },
                    { id: 'backup', label: 'Google Drive & Data' },
                  ] as Array<{ id: AdminTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-[#081730] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#081730]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                {driveAccessToken ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <Cloud className="w-4 h-4" />
                    <span>
                      Drive Connected
                      {lastDriveSync ? ` · Synced ${lastDriveSync}` : ''}
                    </span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-900 font-semibold underline cursor-pointer"
                  >
                    <CloudOff className="w-4 h-4" />
                    <span>Connect Google Drive</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Editor Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* TAB 1: GENERAL & WHATSAPP */}
              {activeTab === 'general' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                    <h3 className="font-display text-lg font-bold text-[#081730]">
                      Brand, Hero &amp; Contact Settings
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Company Name
                        </label>
                        <input
                          type="text"
                          value={draft.companyName}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              companyName: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Direct Phone Number
                        </label>
                        <input
                          type="text"
                          value={draft.phone}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              phone: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Hero Kicker
                      </label>
                      <input
                        type="text"
                        value={draft.heroKicker}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            heroKicker: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Hero Headline
                      </label>
                      <input
                        type="text"
                        value={draft.heroHeadline}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            heroHeadline: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Hero Description
                      </label>
                      <textarea
                        rows={3}
                        value={draft.heroDescription}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            heroDescription: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        Hero Showcase Image (URL or Upload)
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={draft.heroImage}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              heroImage: e.target.value,
                            }))
                          }
                          className="flex-1 min-w-[200px] min-h-[42px] px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                        />
                        <label className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (!file) return;
                              try {
                                const dataUrl =
                                  await compressImageFileToDataUrl(file);
                                updateDraft((p) => ({
                                  ...p,
                                  heroImage: dataUrl,
                                }));
                              } catch {
                                setStatusBanner({
                                  type: 'error',
                                  text: 'Could not process selected image.',
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Session Duration Label
                        </label>
                        <input
                          type="text"
                          value={draft.sessionDuration}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              sessionDuration: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Office Hours Label
                        </label>
                        <input
                          type="text"
                          value={draft.officeHours}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              officeHours: e.target.value,
                            }))
                          }
                          className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Footer Subtitle
                      </label>
                      <input
                        type="text"
                        value={draft.footerSubtitle}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            footerSubtitle: e.target.value,
                          }))
                        }
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Floating WhatsApp Settings */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 h-fit">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#081730]">
                          Floating WhatsApp Button
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Control the live WhatsApp chat button shown across the
                          website.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={draft.whatsappEnabled}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              whatsappEnabled: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-[#081730]"
                        />
                        <span className="text-xs font-semibold text-[#081730]">
                          {draft.whatsappEnabled ? 'Enabled' : 'Hidden'}
                        </span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        WhatsApp Number (with country code, e.g. 923001277472)
                      </label>
                      <input
                        type="text"
                        value={draft.whatsappNumber}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            whatsappNumber: e.target.value,
                          }))
                        }
                        placeholder="923001277472"
                        className="w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Floating Button Label
                      </label>
                      <input
                        type="text"
                        value={draft.whatsappLabel}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            whatsappLabel: e.target.value,
                          }))
                        }
                        placeholder="WhatsApp Us"
                        className="w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pre-filled Greeting Message
                      </label>
                      <textarea
                        rows={3}
                        value={draft.whatsappMessage}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            whatsappMessage: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex items-center justify-between gap-4">
                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-[#081730]">
                          Auto-Save to Google Drive:
                        </span>{' '}
                        Automatically update Drive backup on site saves.
                      </div>
                      <input
                        type="checkbox"
                        checked={draft.autoDriveSync}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            autoDriveSync: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-[#081730] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: SERVICES */}
              {activeTab === 'services' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#081730]">
                      Advisory Services Editor
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          services: [
                            ...p.services,
                            {
                              number: `0${p.services.length + 1}.`,
                              title: 'New Advisory Service',
                              description: 'Describe what the client receives.',
                              deliverable: 'Included deliverable',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#081730] text-white rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Service</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {draft.services.map((srv, idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-slate-500">
                            Service #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                updateDraft((p) => {
                                  const next = [...p.services];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  return { ...p, services: next };
                                })
                              }
                              className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              aria-label="Move up"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === draft.services.length - 1}
                              onClick={() =>
                                updateDraft((p) => {
                                  const next = [...p.services];
                                  [next[idx + 1], next[idx]] = [
                                    next[idx],
                                    next[idx + 1],
                                  ];
                                  return { ...p, services: next };
                                })
                              }
                              className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                              aria-label="Move down"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  services: p.services.filter(
                                    (_, i) => i !== idx
                                  ),
                                }))
                              }
                              className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label="Delete service"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={srv.number}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.services];
                                next[idx] = { ...srv, number: e.target.value };
                                return { ...p, services: next };
                              })
                            }
                            placeholder="01."
                            className="col-span-1 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={srv.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.services];
                                next[idx] = { ...srv, title: e.target.value };
                                return { ...p, services: next };
                              })
                            }
                            placeholder="Service Title"
                            className="col-span-3 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>

                        <textarea
                          rows={2}
                          value={srv.description}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.services];
                              next[idx] = {
                                ...srv,
                                description: e.target.value,
                              };
                              return { ...p, services: next };
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />

                        <input
                          type="text"
                          value={srv.deliverable}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.services];
                              next[idx] = {
                                ...srv,
                                deliverable: e.target.value,
                              };
                              return { ...p, services: next };
                            })
                          }
                          placeholder="Key Deliverable"
                          className="w-full min-h-[40px] px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: DESTINATIONS */}
              {activeTab === 'destinations' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#081730]">
                      Study Destinations Editor
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          destinations: [
                            ...p.destinations,
                            {
                              key: `country-${Date.now().toString(36)}`,
                              name: 'New Country',
                              shortName: 'Country',
                              flagCode: 'GL',
                              intake: 'Fall & Spring',
                              focus: 'Degree & Visa Pathways',
                              summary:
                                'Complete university admission and visa guidance.',
                            },
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#081730] text-white rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Destination</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {draft.destinations.map((dest: DestinationInfo, idx) => (
                      <div
                        key={dest.key + idx}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-slate-500">
                            Key: {dest.key}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                destinations: p.destinations.filter(
                                  (_, i) => i !== idx
                                ),
                              }))
                            }
                            className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                            aria-label="Delete destination"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={dest.name}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.destinations];
                                next[idx] = { ...dest, name: e.target.value };
                                return { ...p, destinations: next };
                              })
                            }
                            placeholder="Full Name"
                            className="col-span-2 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={dest.flagCode}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.destinations];
                                next[idx] = {
                                  ...dest,
                                  flagCode: e.target.value,
                                };
                                return { ...p, destinations: next };
                              })
                            }
                            placeholder="Code"
                            className="col-span-1 min-h-[40px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={dest.shortName}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.destinations];
                                next[idx] = {
                                  ...dest,
                                  shortName: e.target.value,
                                };
                                return { ...p, destinations: next };
                              })
                            }
                            placeholder="Short Name"
                            className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={dest.intake}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.destinations];
                                next[idx] = { ...dest, intake: e.target.value };
                                return { ...p, destinations: next };
                              })
                            }
                            placeholder="Intakes"
                            className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>

                        <input
                          type="text"
                          value={dest.focus}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.destinations];
                              next[idx] = { ...dest, focus: e.target.value };
                              return { ...p, destinations: next };
                            })
                          }
                          placeholder="Program Focus"
                          className="w-full min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                        />

                        <textarea
                          rows={2}
                          value={dest.summary}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.destinations];
                              next[idx] = { ...dest, summary: e.target.value };
                              return { ...p, destinations: next };
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: PORTFOLIO GALLERY */}
              {activeTab === 'portfolio' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-bold text-[#081730]">
                      Portfolio &amp; Showcase Gallery Editor
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          portfolioItems: [
                            {
                              id: `showcase-${Date.now().toString(36)}`,
                              title: 'New Student Placement Showcase',
                              destination: p.destinations[0]?.key || 'uk',
                              category: p.destinations[0]?.key || 'uk',
                              destinationLabel:
                                p.destinations[0]?.name || 'United Kingdom',
                              intakeLabel: '2026 Intake',
                              degreeLabel: 'Degree Program',
                              outcomeMetric: 'Verified Offer & Visa',
                              summary:
                                'Summary of the university placement and advisory scope.',
                              highlights: [
                                'Profile evaluation completed',
                                'Offer letter and visa checklist approved',
                              ],
                              featured: false,
                              imageUrl: '',
                              artworkVariant: 'uk',
                            },
                            ...p.portfolioItems,
                          ],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#081730] text-white rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Portfolio Item</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    {draft.portfolioItems.map((item: PortfolioItem, idx) => (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-mono text-slate-500">
                            Item #{idx + 1} · {item.id}
                          </span>
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(item.featured)}
                                onChange={(e) =>
                                  updateDraft((p) => {
                                    const next = [...p.portfolioItems];
                                    next[idx] = {
                                      ...item,
                                      featured: e.target.checked,
                                    };
                                    return { ...p, portfolioItems: next };
                                  })
                                }
                              />
                              <span>Featured</span>
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft((p) => ({
                                  ...p,
                                  portfolioItems: p.portfolioItems.filter(
                                    (_, i) => i !== idx
                                  ),
                                }))
                              }
                              className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label="Delete portfolio item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = { ...item, title: e.target.value };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Portfolio Title"
                            className="md:col-span-2 min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                          />
                          <select
                            value={item.category}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  category: e.target.value,
                                  destination: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            className="min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            {draft.destinations.map((d) => (
                              <option key={d.key} value={d.key}>
                                {d.shortName}
                              </option>
                            ))}
                            <option value="visa">Visa Desk</option>
                          </select>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                          <input
                            type="text"
                            value={item.destinationLabel}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  destinationLabel: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Destination Label"
                            className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={item.degreeLabel}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  degreeLabel: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Degree Label"
                            className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={item.intakeLabel}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  intakeLabel: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Intake Label"
                            className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={item.outcomeMetric}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  outcomeMetric: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Outcome Metric"
                            className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <textarea
                            rows={3}
                            value={item.summary}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  summary: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Summary"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <textarea
                            rows={3}
                            value={item.highlights.join('\n')}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  highlights: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Deliverable highlights (one per line)"
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="text"
                            value={item.imageUrl || ''}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  imageUrl: e.target.value,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            placeholder="Optional Photo URL (leave empty to use vector artwork)"
                            className="flex-1 min-w-[220px] min-h-[40px] px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                          />
                          <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            <span>Upload Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (!file) return;
                                try {
                                  const dataUrl =
                                    await compressImageFileToDataUrl(
                                      file,
                                      800,
                                      0.75
                                    );
                                  updateDraft((p) => {
                                    const next = [...p.portfolioItems];
                                    next[idx] = { ...item, imageUrl: dataUrl };
                                    return { ...p, portfolioItems: next };
                                  });
                                } catch {
                                  setStatusBanner({
                                    type: 'error',
                                    text: 'Could not process image upload.',
                                  });
                                }
                              }}
                            />
                          </label>
                          <select
                            value={item.artworkVariant || 'uk'}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.portfolioItems];
                                next[idx] = {
                                  ...item,
                                  artworkVariant: e.target
                                    .value as ArtworkVariant,
                                };
                                return { ...p, portfolioItems: next };
                              })
                            }
                            className="min-h-[40px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="uk">Artwork: UK</option>
                            <option value="new-zealand">
                              Artwork: New Zealand
                            </option>
                            <option value="cyprus">Artwork: Cyprus</option>
                            <option value="turkey">Artwork: Turkey</option>
                            <option value="kyrgyzstan">
                              Artwork: Kyrgyzstan
                            </option>
                            <option value="visa">Artwork: Visa Desk</option>
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: CLIENT BOOKINGS */}
              {activeTab === 'bookings' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <div className="relative flex-1 min-w-[220px] max-w-sm">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={bookingSearch}
                          onChange={(e) => setBookingSearch(e.target.value)}
                          placeholder="Search name, phone, reference..."
                          className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
                        />
                      </div>

                      <select
                        value={bookingStatusFilter}
                        onChange={(e) =>
                          setBookingStatusFilter(
                            e.target.value as 'All' | BookingStatus
                          )
                        }
                        className="min-h-[40px] px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportBookingsCsv}
                      disabled={bookings.length === 0}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#081730] text-white rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export CSV</span>
                    </button>
                  </div>

                  {filteredBookings.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                      No client bookings match this filter yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredBookings.map((b) => (
                        <div
                          key={b.id}
                          className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono font-semibold text-[#081730] tabular-nums">
                                {b.reference}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{b.dateLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{b.timeSlot}</span>
                              <span aria-hidden="true">·</span>
                              <span>{b.mode}</span>
                            </div>
                            <h4 className="font-display text-base font-bold text-[#081730]">
                              {b.fullName} — {b.destination}
                            </h4>
                            <p className="text-xs text-slate-600 tabular-nums">
                              {b.phone} · {b.email} · {b.service}
                            </p>
                            {b.notes && (
                              <p className="text-xs text-slate-500 pt-1">
                                Notes: {b.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={b.status}
                              onChange={(e) =>
                                handleUpdateBookingStatus(
                                  b.id,
                                  e.target.value as BookingStatus
                                )
                              }
                              aria-label={`Status for ${b.reference}`}
                              className="min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Completed">Completed</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(b)}
                              aria-label={`Delete booking ${b.reference}`}
                              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 6: GOOGLE DRIVE & COMPLETE DATA BACKUP */}
              {activeTab === 'backup' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#081730]">
                          Google Drive Auto-Save &amp; Sync
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          Stores your complete website configuration, services,
                          destinations, portfolio gallery, and client bookings in{' '}
                          <span className="font-mono font-semibold">
                            {DRIVE_BACKUP_FILENAME}
                          </span>
                          .
                        </p>
                      </div>
                      <HardDrive className="w-5 h-5 text-[#081730] shrink-0" />
                    </div>

                    {!driveAccessToken ? (
                      <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                        <p className="text-xs text-amber-900">
                          Connect your Google Drive session to enable instant
                          cloud backups and restores.
                        </p>
                        <GoogleSignInButton
                          onClick={handleGoogleLogin}
                          disabled={authLoading}
                          label="Connect Google Drive"
                        />
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4">
                          <div className="text-xs text-emerald-900">
                            <p className="font-semibold">
                              Google Drive Connected ({user?.email})
                            </p>
                            <p className="mt-0.5 opacity-80">
                              {lastDriveSync
                                ? `Last synced: ${lastDriveSync}`
                                : 'Ready to create or update backup file.'}
                            </p>
                          </div>
                          {driveFileId && (
                            <a
                              href={`https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/view`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 underline shrink-0"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>

                        <label className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 cursor-pointer">
                          <div>
                            <p className="text-xs font-semibold text-[#081730]">
                              Auto-Save on Site Changes
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Automatically update Google Drive whenever you save
                              changes to the live site.
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draft.autoDriveSync}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                autoDriveSync: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 accent-[#081730]"
                          />
                        </label>

                        <div className="flex flex-wrap gap-3">
                          <button
                            type="button"
                            disabled={driveSyncing}
                            onClick={handleManualDriveSave}
                            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#F5C808] hover:bg-[#fad634] text-[#081730] rounded-lg cursor-pointer disabled:opacity-60"
                          >
                            <Cloud className="w-4 h-4" />
                            <span>
                              {driveSyncing
                                ? 'Syncing...'
                                : 'Save Full Backup to Google Drive'}
                            </span>
                          </button>

                          <button
                            type="button"
                            disabled={driveSyncing}
                            onClick={handleRestoreFromDrive}
                            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border border-slate-300 hover:bg-slate-50 text-[#081730] rounded-lg cursor-pointer disabled:opacity-60"
                          >
                            <RefreshCw className="w-4 h-4" />
                            <span>Restore from Google Drive</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Local JSON Export / Import & Factory Reset */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 h-fit">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#081730]">
                        Complete Local Data Export &amp; Reset
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        Download an offline JSON snapshot of your entire website
                        and bookings, import a saved JSON file, or reset content.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleDownloadJsonBackup}
                        className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#081730] hover:bg-[#0e2447] text-white rounded-lg cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download Complete JSON</span>
                      </button>

                      <label className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 text-xs font-semibold border border-slate-300 hover:bg-slate-50 text-[#081730] rounded-lg cursor-pointer">
                        <Upload className="w-4 h-4" />
                        <span>Import JSON Backup</span>
                        <input
                          type="file"
                          accept="application/json"
                          className="hidden"
                          onChange={handleImportJsonBackup}
                        />
                      </label>
                    </div>

                    <div className="pt-4 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={handleResetToDefaults}
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Reset Site Content to Defaults</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Save Action Bar */}
            <div className="bg-white border-t border-slate-200 px-5 sm:px-6 pt-3.5 pb-16 sm:pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAll}
                  className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 text-xs font-bold bg-[#F5C808] hover:bg-[#fad634] text-[#081730] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {saving
                      ? 'Saving...'
                      : draft.autoDriveSync && driveAccessToken
                        ? 'Save Live & Sync Drive'
                        : 'Save Changes to Live Site'}
                  </span>
                </button>
                {hasUnsavedChanges && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(liveSiteConfig);
                      setHasUnsavedChanges(false);
                    }}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-600 hover:text-[#081730] cursor-pointer"
                  >
                    Discard Changes
                  </button>
                )}
              </div>

              <div className="text-xs font-medium text-slate-600">
                {hasUnsavedChanges ? (
                  <span className="text-amber-700 font-semibold">
                    You have unsaved A-to-Z edits ready to publish.
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <Check className="w-4 h-4" />
                    <span>Live site is up to date.</span>
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Explicit Confirmation Modal for Destructive / Overwrite Actions */}
      {confirmDialog && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#081730]">
              {confirmDialog.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {confirmDialog.description}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  await action();
                }}
                className={`min-h-[40px] px-4 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
                  confirmDialog.danger
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-[#081730] hover:bg-[#0e2447] text-white'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
