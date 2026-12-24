import { useEffect, useState } from 'react';
import { CheckCircle2, Moon, Sun } from 'lucide-react';
import {
  ActiveView,
  AdminTab,
  AuthUser,
  CleaningStaffMember,
  CleanupDrive,
  EmployeeTab,
  FeedbackMessage,
  KarachiDistrict,
  PortalType,
  RegisteredAccountSummary,
  ReportCategory,
  ReportPreset,
  ReportStatus,
  SanitationReport,
  Severity,
  ThemeMode,
  UserRole,
  Volunteer,
  VolunteerRole,
  VolunteerStatus,
} from './types';
import {
  DISTRICT_COORDS,
  DISTRICT_LAT_LNG,
  INITIAL_CLEANING_STAFF,
  INITIAL_DRIVES,
  INITIAL_REPORTS,
  INITIAL_VOLUNTEERS,
} from './data/seedData';
import { onAuthStateChanged } from 'firebase/auth';
import {
  clearSession,
  deleteAccount,
  getActiveSession,
  getRegisteredAccounts,
  setAccountRole,
} from './utils/auth';
import { auth, signOutFirebase, testConnection } from './lib/firebase';
import {
  addCommentInFirestore,
  createDriveInFirestore,
  createFeedbackInFirestore,
  createReportInFirestore,
  createVolunteerInFirestore,
  deleteDriveInFirestore,
  deleteFeedbackInFirestore,
  deleteReportInFirestore,
  deleteVolunteerInFirestore,
  ensureUserProfile,
  fetchDrivesFromFirestore,
  fetchFeedbackFromFirestore,
  fetchReportsFromFirestore,
  fetchVolunteersFromFirestore,
  listUserAccountsAdmin,
  seedSampleDataToFirestore,
  toggleFeedbackResolvedInFirestore,
  toggleUpvoteInFirestore,
  updateDriveCountInFirestore,
  updateDriveTargetInFirestore,
  updateReportCrewInFirestore,
  updateReportSeverityInFirestore,
  updateReportStatusInFirestore,
  updateUserRoleInFirestore,
  updateVolunteerInFirestore,
} from './lib/firestoreService';
import { validateReportWithApi } from './lib/apiClient';
import { AuthPage } from './components/AuthPage';
import { SidebarNav } from './components/SidebarNav';
import { OverviewPage } from './components/OverviewPage';
import { CitizenPortalPage } from './components/CitizenPortalPage';
import { ReportsPage } from './components/ReportsPage';
import { TrackReportPage } from './components/TrackReportPage';
import { KarachiDistrictMap } from './components/KarachiDistrictMap';
import { CleanupDrivesPage } from './components/CleanupDrivesPage';
import { ImpactPage } from './components/ImpactPage';
import { EmployeePortalPage } from './components/EmployeePortalPage';
import { AdminPortalPage } from './components/AdminPortalPage';
import { AboutPage } from './components/AboutPage';
import { ReportDetailModal } from './components/ReportDetailModal';
import { ReportIssueModal } from './components/ReportIssueModal';
import { Footer } from './components/Footer';

const STORAGE_REPORTS_KEY = 'saaf_karachi_reports_v1';
const STORAGE_DRIVES_KEY = 'saaf_karachi_drives_v1';
const STORAGE_VOLUNTEERS_KEY = 'saaf_karachi_volunteers_v1';
const STORAGE_STAFF_KEY = 'saaf_karachi_cleaning_staff_v1';
const STORAGE_FEEDBACK_KEY = 'saaf_karachi_feedback_v1';
const STORAGE_THEME_KEY = 'saaf_karachi_theme_v3';
const STORAGE_TRACKED_KEY = 'saaf_karachi_recent_tracks_v1';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function loadReportsWithImages(): SanitationReport[] {
  const stored = loadStored<SanitationReport[]>(
    STORAGE_REPORTS_KEY,
    INITIAL_REPORTS
  );
  const seedById = new Map(INITIAL_REPORTS.map((r) => [r.id, r]));
  return stored.map((r) => {
    const seed = seedById.get(r.id);
    if (!seed) return r;
    return {
      ...r,
      imageUrl: r.imageUrl || seed.imageUrl,
      imageAlt: r.imageAlt || seed.imageAlt,
      lat: typeof r.lat === 'number' ? r.lat : seed.lat,
      lng: typeof r.lng === 'number' ? r.lng : seed.lng,
    };
  });
}

function loadDrivesWithImages(): CleanupDrive[] {
  const stored = loadStored<CleanupDrive[]>(STORAGE_DRIVES_KEY, INITIAL_DRIVES);
  const seedById = new Map(INITIAL_DRIVES.map((d) => [d.id, d]));
  return stored.map((d) => {
    const seed = seedById.get(d.id);
    if (!seed) return d;
    return {
      ...d,
      imageUrl: d.imageUrl || seed.imageUrl,
      imageAlt: d.imageAlt || seed.imageAlt,
      lat: typeof d.lat === 'number' ? d.lat : seed.lat,
      lng: typeof d.lng === 'number' ? d.lng : seed.lng,
    };
  });
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    getActiveSession()
  );
  const [activePortal, setActivePortal] = useState<PortalType>(() => {
    const sess = getActiveSession();
    if (sess?.role === 'admin') return 'admin';
    if (sess?.role === 'employee') return 'employee';
    return 'citizen';
  });
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    const sess = getActiveSession();
    if (sess?.role === 'admin') return ActiveView.Admin;
    if (sess?.role === 'employee') return ActiveView.Employee;
    return ActiveView.Overview;
  });
  const [reportPreset, setReportPreset] = useState<ReportPreset>('all');
  const [drivesTab, setDrivesTab] = useState<'drives' | 'volunteers'>('drives');
  const [employeeTab, setEmployeeTab] = useState<EmployeeTab>('dashboard');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [reports, setReports] = useState<SanitationReport[]>(loadReportsWithImages);
  const [drives, setDrives] = useState<CleanupDrive[]>(loadDrivesWithImages);
  const [volunteers, setVolunteers] = useState<Volunteer[]>(() =>
    loadStored<Volunteer[]>(STORAGE_VOLUNTEERS_KEY, INITIAL_VOLUNTEERS)
  );
  const [cleaningStaff, setCleaningStaff] = useState<CleaningStaffMember[]>(() =>
    loadStored<CleaningStaffMember[]>(STORAGE_STAFF_KEY, INITIAL_CLEANING_STAFF)
  );
  const [feedbackList, setFeedbackList] = useState<FeedbackMessage[]>(() =>
    loadStored<FeedbackMessage[]>(STORAGE_FEEDBACK_KEY, [])
  );
  const [accounts, setAccounts] = useState<RegisteredAccountSummary[]>(() =>
    getRegisteredAccounts()
  );
  const [selectedDistrict, setSelectedDistrict] = useState<KarachiDistrict | 'All'>('All');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [trackedReportId, setTrackedReportId] = useState<string | null>(null);
  const [recentTrackedIds, setRecentTrackedIds] = useState<string[]>(() =>
    loadStored<string[]>(STORAGE_TRACKED_KEY, [])
  );
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalDistrict, setReportModalDistrict] = useState<KarachiDistrict>(
    KarachiDistrict.South
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [isFirebaseSession, setIsFirebaseSession] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const loadCloudData = async (isAdminUser: boolean) => {
    try {
      const [cloudReports, cloudDrives, cloudVols, cloudFeedback] =
        await Promise.all([
          fetchReportsFromFirestore(),
          fetchDrivesFromFirestore(),
          fetchVolunteersFromFirestore(),
          fetchFeedbackFromFirestore(isAdminUser),
        ]);
      if (cloudReports.length > 0) setReports(cloudReports);
      if (cloudDrives.length > 0) setDrives(cloudDrives);
      if (cloudVols.length > 0) setVolunteers(cloudVols);
      if (cloudFeedback.length > 0) setFeedbackList(cloudFeedback);
      if (isAdminUser) {
        try {
          const cloudUsers = await listUserAccountsAdmin();
          if (cloudUsers.length > 0) setAccounts(cloudUsers);
        } catch {
          // Keep current accounts if unavailable
        }
      }
    } catch {
      // Non-fatal fallback to local cache if cloud read fails
    }
  };

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const profile = await ensureUserProfile({
            uid: fbUser.uid,
            displayName: fbUser.displayName || 'Karachi Resident',
            email: fbUser.email || '',
            emailVerified: fbUser.emailVerified,
          });
          setIsFirebaseSession(true);
          setCurrentUser(profile);
          setReportModalDistrict(profile.district);
          if (profile.role === 'admin') {
            setActivePortal('admin');
            setActiveView(ActiveView.Admin);
          } else if (profile.role === 'employee') {
            setActivePortal('employee');
            setActiveView(ActiveView.Employee);
          }
          void loadCloudData(profile.role === 'admin');
        } catch {
          // Keep existing local session if profile sync fails
        }
      } else {
        setIsFirebaseSession(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_TRACKED_KEY,
        JSON.stringify(recentTrackedIds.slice(0, 8))
      );
    } catch {
      // ignore storage errors
    }
  }, [recentTrackedIds]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
    } catch {
      // Ignore storage quota errors for large uploaded photos
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRIVES_KEY, JSON.stringify(drives));
    } catch {
      // Ignore storage quota errors
    }
  }, [drives]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_VOLUNTEERS_KEY, JSON.stringify(volunteers));
    } catch {
      // Ignore storage quota errors
    }
  }, [volunteers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STAFF_KEY, JSON.stringify(cleaningStaff));
    } catch {
      // Ignore storage quota errors
    }
  }, [cleaningStaff]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAuthenticated = (
    user: AuthUser,
    isNewAccount: boolean,
    firebaseSession = false
  ) => {
    setCurrentUser(user);
    setIsFirebaseSession(firebaseSession);
    if (!firebaseSession) {
      setAccounts(getRegisteredAccounts());
    } else {
      void loadCloudData(user.role === 'admin');
    }
    setReportModalDistrict(user.district);
    if (user.role === 'admin') {
      setActivePortal('admin');
      setActiveView(ActiveView.Admin);
      setAdminTab('overview');
    } else if (user.role === 'employee') {
      setActivePortal('employee');
      setActiveView(ActiveView.Employee);
      setEmployeeTab('dashboard');
    } else {
      setActivePortal('citizen');
      setActiveView(ActiveView.Overview);
    }
    showToast(
      firebaseSession
        ? `Signed in with Google as ${user.name}`
        : isNewAccount
        ? `Welcome to Saaf Karachi, ${user.name}`
        : `Signed in as ${user.name}`
    );
  };

  const handleSignOut = () => {
    clearSession();
    if (isFirebaseSession) {
      void signOutFirebase();
    }
    setIsFirebaseSession(false);
    setCurrentUser(null);
    setSelectedReportId(null);
    setReportModalOpen(false);
    setActivePortal('citizen');
    setActiveView(ActiveView.Overview);
  };

  const handleSwitchPortal = (portal: PortalType) => {
    setActivePortal(portal);
    if (portal === 'admin') {
      setFeedbackList(loadStored<FeedbackMessage[]>(STORAGE_FEEDBACK_KEY, []));
      setAccounts(getRegisteredAccounts());
      setAdminTab('overview');
      setActiveView(ActiveView.Admin);
    } else if (portal === 'employee') {
      setEmployeeTab('dashboard');
      setActiveView(ActiveView.Employee);
    } else {
      setActiveView(ActiveView.Overview);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: ActiveView) => {
    if (view === ActiveView.Drives) {
      setDrivesTab('drives');
      setActivePortal('citizen');
    }
    if (view === ActiveView.Reports) {
      setReportPreset('all');
      setActivePortal('citizen');
    }
    if (
      view === ActiveView.Overview ||
      view === ActiveView.Citizen ||
      view === ActiveView.Track ||
      view === ActiveView.Impact
    ) {
      setActivePortal('citizen');
    }
    if (view === ActiveView.Employee) {
      setActivePortal('employee');
    }
    if (view === ActiveView.Admin) {
      setActivePortal('admin');
      setFeedbackList(loadStored<FeedbackMessage[]>(STORAGE_FEEDBACK_KEY, []));
      setAccounts(getRegisteredAccounts());
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectReportPreset = (preset: ReportPreset) => {
    setActivePortal('citizen');
    setReportPreset(preset);
    setActiveView(ActiveView.Reports);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDrivesTab = (tab: 'drives' | 'volunteers') => {
    setActivePortal('citizen');
    setDrivesTab(tab);
    setActiveView(ActiveView.Drives);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectEmployeeTab = (tab: EmployeeTab) => {
    setActivePortal('employee');
    setEmployeeTab(tab);
    setActiveView(ActiveView.Employee);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectAdminTab = (tab: AdminTab) => {
    setActivePortal('admin');
    setAdminTab(tab);
    setFeedbackList(loadStored<FeedbackMessage[]>(STORAGE_FEEDBACK_KEY, []));
    setAccounts(getRegisteredAccounts());
    setActiveView(ActiveView.Admin);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewVolunteers = () => {
    handleSelectDrivesTab('volunteers');
  };

  const handleJumpToDistrict = (district: KarachiDistrict) => {
    setSelectedDistrict(district);
    setActiveView(ActiveView.Map);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReportModal = (district?: KarachiDistrict) => {
    setReportModalDistrict(
      district ||
        (selectedDistrict !== 'All'
          ? selectedDistrict
          : currentUser?.district || KarachiDistrict.South)
    );
    setReportModalOpen(true);
  };

  const handleToggleUpvote = (reportId: string) => {
    let nextCount = 0;
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        const nextUpvoted = !r.hasUpvoted;
        nextCount = Math.max(0, r.upvotes + (nextUpvoted ? 1 : -1));
        return {
          ...r,
          hasUpvoted: nextUpvoted,
          upvotes: nextCount,
        };
      })
    );
    if (isFirebaseSession) {
      void toggleUpvoteInFirestore(reportId, nextCount).catch(() => {});
    }
  };

  const handleToggleBookmark = (reportId: string) => {
    let nextSaved = false;
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        nextSaved = !r.bookmarked;
        return { ...r, bookmarked: nextSaved };
      })
    );
    showToast(nextSaved ? 'Saved to watchlist' : 'Removed from watchlist');
  };

  const handleUpdateStatus = (reportId: string, newStatus: ReportStatus) => {
    const nowIso = new Date().toISOString();
    const note = `Status updated to ${newStatus} by ${currentUser?.name || 'resident'}.`;
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId || r.status === newStatus) return r;
        return {
          ...r,
          status: newStatus,
          updatedAt: nowIso,
          history: [
            ...r.history,
            {
              status: newStatus,
              timestamp: nowIso,
              note,
            },
          ],
        };
      })
    );
    if (isFirebaseSession) {
      void updateReportStatusInFirestore(reportId, newStatus, note).catch(
        () => showToast('Cloud status update requires cleaning staff or admin role')
      );
    }
    showToast(`Ticket ${reportId} updated to ${newStatus}`);
  };

  const handleAddComment = (reportId: string, author: string, text: string) => {
    const nowIso = new Date().toISOString();
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        return {
          ...r,
          updatedAt: nowIso,
          comments: [
            ...r.comments,
            {
              id: `c-${Date.now()}`,
              author,
              text,
              createdAt: nowIso,
            },
          ],
        };
      })
    );
    if (isFirebaseSession) {
      void addCommentInFirestore(
        reportId,
        author,
        text,
        currentUser?.role
      ).catch(() => {});
    }
    showToast('Update posted to community thread');
  };

  const recordTrackedId = (reportId: string) => {
    setTrackedReportId(reportId);
    setRecentTrackedIds((prev) => [
      reportId,
      ...prev.filter((item) => item !== reportId),
    ].slice(0, 8));
  };

  const handleOpenTrackerForReport = (report: SanitationReport) => {
    recordTrackedId(report.id);
    setActivePortal('citizen');
    setActiveView(ActiveView.Track);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateReport = (payload: {
    title: string;
    description: string;
    category: ReportCategory;
    severity: Severity;
    district: KarachiDistrict;
    neighborhood: string;
    landmark: string;
    reporterName: string;
    imageUrl?: string;
  }): SanitationReport => {
    const nextNum = 4825 + reports.length;
    const id = `SK-${nextNum}`;
    const base = DISTRICT_COORDS[payload.district];
    const geoBase = DISTRICT_LAT_LNG[payload.district];
    const jitterX = ((nextNum * 37) % 60) - 30;
    const jitterY = ((nextNum * 53) % 50) - 25;
    const jitterLat = (((nextNum * 37) % 40) - 20) * 0.0005;
    const jitterLng = (((nextNum * 53) % 40) - 20) * 0.0006;
    const nowIso = new Date().toISOString();

    const newReport: SanitationReport = {
      id,
      title: payload.title,
      description: payload.description,
      category: payload.category,
      status: ReportStatus.Reported,
      severity: payload.severity,
      district: payload.district,
      neighborhood: payload.neighborhood,
      landmark: payload.landmark,
      reporterName: payload.reporterName,
      createdAt: nowIso,
      updatedAt: nowIso,
      upvotes: 1,
      hasUpvoted: true,
      imageUrl: payload.imageUrl,
      imageAlt: payload.title,
      mapX: Math.max(80, Math.min(720, base.x + jitterX)),
      mapY: Math.max(115, Math.min(445, base.y + jitterY)),
      lat: geoBase.lat + jitterLat,
      lng: geoBase.lng + jitterLng,
      comments: [],
      history: [
        {
          status: ReportStatus.Reported,
          timestamp: nowIso,
          note: `Submitted by ${payload.reporterName}. Tracking ID ${id} issued.`,
        },
      ],
    };

    setReports((prev) => [newReport, ...prev]);
    setSelectedDistrict(payload.district);
    recordTrackedId(id);

    // Server-side validation & cloud sync (non-blocking UX)
    void validateReportWithApi({
      title: payload.title,
      description: payload.description,
      category: payload.category,
      severity: payload.severity,
      district: payload.district,
      neighborhood: payload.neighborhood,
      landmark: payload.landmark,
      reporterName: payload.reporterName,
      lat: newReport.lat,
      lng: newReport.lng,
    }).catch(() => {});

    if (isFirebaseSession) {
      void createReportInFirestore(
        newReport,
        currentUser?.role === 'admin'
      )
        .then(() => showToast(`Report ${id} saved to cloud — ready to track`))
        .catch(() => showToast(`Report ${id} saved locally — ready to track`));
    } else {
      showToast(`Report ${id} submitted — ready to track`);
    }
    return newReport;
  };

  const handleToggleJoinDrive = (driveId: string) => {
    const targetDrive = drives.find((d) => d.id === driveId);
    if (!targetDrive) return;
    const nextJoined = !targetDrive.hasJoined;

    const nextCount = Math.max(
      0,
      targetDrive.volunteersCount + (nextJoined ? 1 : -1)
    );
    setDrives((prev) =>
      prev.map((d) =>
        d.id === driveId
          ? {
              ...d,
              hasJoined: nextJoined,
              volunteersCount: nextCount,
            }
          : d
      )
    );
    if (isFirebaseSession) {
      void updateDriveCountInFirestore(driveId, nextCount).catch(() => {});
    }

    if (currentUser && nextJoined) {
      setVolunteers((prev) => {
        const existing = prev.find(
          (v) => v.email.toLowerCase() === currentUser.email.toLowerCase()
        );
        if (existing) {
          return prev.map((v) =>
            v.id === existing.id
              ? {
                  ...v,
                  drivesJoined: v.drivesJoined + 1,
                  assignedDrive: targetDrive.title,
                  status: VolunteerStatus.Scheduled,
                }
              : v
          );
        }
        const nextId = `VOL-${101 + prev.length}`;
        return [
          {
            id: nextId,
            name: currentUser.name,
            email: currentUser.email,
            phone: 'Not provided',
            district: currentUser.district,
            neighborhood: currentUser.district,
            role: VolunteerRole.FieldVolunteer,
            status: VolunteerStatus.Scheduled,
            drivesJoined: 1,
            hoursContributed: 0,
            bagsCollected: 0,
            joinedDate: new Date().toISOString().slice(0, 10),
            assignedDrive: targetDrive.title,
          },
          ...prev,
        ];
      });
    }

    showToast(
      nextJoined
        ? `You joined ${targetDrive.title} (added to Volunteers directory)`
        : `Registration removed for ${targetDrive.title}`
    );
  };

  const handleAddVolunteer = (
    payload: Omit<
      Volunteer,
      'id' | 'joinedDate' | 'drivesJoined' | 'hoursContributed' | 'bagsCollected'
    >
  ) => {
    const newVol: Volunteer = {
      ...payload,
      id: `VOL-${101 + volunteers.length}`,
      drivesJoined: 1,
      hoursContributed: 0,
      bagsCollected: 0,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setVolunteers((prev) => [newVol, ...prev]);
    if (isFirebaseSession) {
      void createVolunteerInFirestore(newVol).catch(() => {});
    }
    showToast(`Volunteer ${newVol.name} registered (${newVol.id})`);
  };

  const handleUpdateVolunteerStatus = (
    volunteerId: string,
    status: VolunteerStatus
  ) => {
    setVolunteers((prev) =>
      prev.map((v) => (v.id === volunteerId ? { ...v, status } : v))
    );
    if (isFirebaseSession) {
      void updateVolunteerInFirestore(volunteerId, { status }).catch(() => {});
    }
    showToast(`Volunteer status updated to ${status}`);
  };

  const handleCreateDrive = (
    payload: Omit<CleanupDrive, 'id' | 'volunteersCount' | 'hasJoined'>
  ) => {
    const newDrive: CleanupDrive = {
      ...payload,
      id: `drive-${Date.now()}`,
      volunteersCount: 1,
      hasJoined: true,
    };
    setDrives((prev) => [newDrive, ...prev]);
    if (isFirebaseSession) {
      void createDriveInFirestore(newDrive, currentUser?.role === 'admin').catch(
        () => {}
      );
    }
    showToast(`Cleanup drive "${payload.title}" published`);
  };

  const handleUpdateReportSeverity = (reportId: string, severity: Severity) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, severity } : r))
    );
    if (isFirebaseSession) {
      void updateReportSeverityInFirestore(reportId, severity).catch(() => {});
    }
    showToast(`Severity updated to ${severity} for ${reportId}`);
  };

  const handleBulkUpdateReportStatus = (
    reportIds: string[],
    newStatus: ReportStatus
  ) => {
    const nowIso = new Date().toISOString();
    const idSet = new Set(reportIds);
    const note = `Bulk status update to ${newStatus} by Admin.`;
    setReports((prev) =>
      prev.map((r) => {
        if (!idSet.has(r.id) || r.status === newStatus) return r;
        return {
          ...r,
          status: newStatus,
          updatedAt: nowIso,
          history: [
            ...r.history,
            {
              status: newStatus,
              timestamp: nowIso,
              note,
            },
          ],
        };
      })
    );
    if (isFirebaseSession) {
      for (const id of reportIds) {
        void updateReportStatusInFirestore(id, newStatus, note).catch(() => {});
      }
    }
    showToast(`${reportIds.length} reports updated to ${newStatus}`);
  };

  const handleDeleteReport = (reportId: string) => {
    setReports((prev) => prev.filter((r) => r.id !== reportId));
    if (selectedReportId === reportId) setSelectedReportId(null);
    if (isFirebaseSession) {
      void deleteReportInFirestore(reportId).catch(() => {});
    }
    showToast(`Report ${reportId} deleted`);
  };

  const handleBulkDeleteReports = (reportIds: string[]) => {
    const idSet = new Set(reportIds);
    setReports((prev) => prev.filter((r) => !idSet.has(r.id)));
    if (selectedReportId && idSet.has(selectedReportId)) {
      setSelectedReportId(null);
    }
    if (isFirebaseSession) {
      for (const id of reportIds) {
        void deleteReportInFirestore(id).catch(() => {});
      }
    }
    showToast(`${reportIds.length} reports removed`);
  };

  const handleUpdateVolunteer = (
    volunteerId: string,
    patch: Partial<Volunteer>
  ) => {
    setVolunteers((prev) =>
      prev.map((v) => (v.id === volunteerId ? { ...v, ...patch } : v))
    );
    if (isFirebaseSession) {
      void updateVolunteerInFirestore(volunteerId, patch).catch(() => {});
    }
    showToast('Volunteer record updated');
  };

  const handleDeleteVolunteer = (volunteerId: string) => {
    setVolunteers((prev) => prev.filter((v) => v.id !== volunteerId));
    if (isFirebaseSession) {
      void deleteVolunteerInFirestore(volunteerId).catch(() => {});
    }
    showToast(`Volunteer ${volunteerId} removed`);
  };

  const handleUpdateDriveTarget = (driveId: string, targetVolunteers: number) => {
    setDrives((prev) =>
      prev.map((d) => (d.id === driveId ? { ...d, targetVolunteers } : d))
    );
    if (isFirebaseSession) {
      void updateDriveTargetInFirestore(driveId, targetVolunteers).catch(
        () => {}
      );
    }
  };

  const handleDeleteDrive = (driveId: string) => {
    setDrives((prev) => prev.filter((d) => d.id !== driveId));
    if (isFirebaseSession) {
      void deleteDriveInFirestore(driveId).catch(() => {});
    }
    showToast('Cleanup drive removed');
  };

  const refreshFeedback = () => {
    if (isFirebaseSession) {
      void fetchFeedbackFromFirestore(currentUser?.role === 'admin')
        .then(setFeedbackList)
        .catch(() => {});
      return;
    }
    setFeedbackList(loadStored<FeedbackMessage[]>(STORAGE_FEEDBACK_KEY, []));
  };

  const handleSubmitFeedback = (subject: string, message: string) => {
    if (!currentUser) return;
    const entry: FeedbackMessage = {
      id: `fb-${Date.now()}`,
      from: currentUser.email,
      name: currentUser.name,
      subject,
      message,
      createdAt: new Date().toISOString(),
      resolved: false,
    };
    setFeedbackList((prev) => {
      const next = [entry, ...prev];
      try {
        localStorage.setItem(STORAGE_FEEDBACK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (isFirebaseSession) {
      void createFeedbackInFirestore({
        id: entry.id,
        name: entry.name,
        subject: entry.subject,
        message: entry.message,
      })
        .then(() => showToast('Thank you — feedback synced securely'))
        .catch(() => showToast('Feedback saved on this device'));
    } else {
      showToast('Thank you — your message has been saved');
    }
  };

  const handleToggleFeedbackResolved = (feedbackId: string) => {
    let nextResolved = false;
    setFeedbackList((prev) => {
      const next = prev.map((f) => {
        if (f.id !== feedbackId) return f;
        nextResolved = !f.resolved;
        return { ...f, resolved: nextResolved };
      });
      try {
        localStorage.setItem(STORAGE_FEEDBACK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (isFirebaseSession) {
      void toggleFeedbackResolvedInFirestore(feedbackId, nextResolved).catch(
        () => {}
      );
    }
  };

  const handleDeleteFeedback = (feedbackId: string) => {
    setFeedbackList((prev) => {
      const next = prev.filter((f) => f.id !== feedbackId);
      try {
        localStorage.setItem(STORAGE_FEEDBACK_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    if (isFirebaseSession) {
      void deleteFeedbackInFirestore(feedbackId).catch(() => {});
    }
    showToast('Feedback message deleted');
  };

  const handleAssignCrew = (
    reportId: string,
    crew: string,
    vehicle?: string
  ) => {
    const nowIso = new Date().toISOString();
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? {
              ...r,
              assignedCrew: crew || undefined,
              assignedVehicle: vehicle || undefined,
              updatedAt: nowIso,
            }
          : r
      )
    );
    if (isFirebaseSession) {
      void updateReportCrewInFirestore(reportId, crew, vehicle).catch(() => {});
    }
    showToast(
      crew ? `Assigned ${reportId} to ${crew}` : `Crew cleared for ${reportId}`
    );
  };

  const handleSetAccountRole = (accountId: string, role: UserRole) => {
    if (isFirebaseSession) {
      setAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, role } : a))
      );
      void updateUserRoleInFirestore(accountId, role).catch(() =>
        showToast('Role update requires Admin permission')
      );
    } else {
      const next = setAccountRole(accountId, role);
      setAccounts(next);
    }
    if (currentUser && currentUser.id === accountId) {
      setCurrentUser({ ...currentUser, role });
    }
    showToast(`Account role updated to ${role}`);
  };

  const handleDeleteAccount = (accountId: string) => {
    const next = deleteAccount(accountId);
    setAccounts(next);
    showToast('User account deleted');
  };

  const handleSeedCloudData = async () => {
    try {
      const result = await seedSampleDataToFirestore();
      await loadCloudData(currentUser?.role === 'admin');
      showToast(
        `Synced ${result.reportsSeeded} reports, ${result.drivesSeeded} drives, and ${result.volunteersSeeded} volunteers to Firestore`
      );
    } catch {
      showToast('Cloud seed requires an authenticated Admin account');
    }
  };

  const handleAddStaff = (
    payload: Omit<CleaningStaffMember, 'id' | 'joinedDate'>
  ) => {
    const nextNum = 201 + cleaningStaff.length;
    const newMember: CleaningStaffMember = {
      ...payload,
      id: `STF-${nextNum}`,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    setCleaningStaff((prev) => [newMember, ...prev]);
    showToast(`Cleaning staff ${newMember.name} added (${newMember.id})`);
  };

  const handleUpdateStaff = (
    staffId: string,
    patch: Partial<CleaningStaffMember>
  ) => {
    setCleaningStaff((prev) =>
      prev.map((s) => (s.id === staffId ? { ...s, ...patch } : s))
    );
    showToast('Cleaning staff details updated');
  };

  const handleDeleteStaff = (staffId: string) => {
    setCleaningStaff((prev) => prev.filter((s) => s.id !== staffId));
    showToast(`Cleaning staff ${staffId} removed`);
  };

  const handleResetDemoData = () => {
    setReports(INITIAL_REPORTS);
    setDrives(INITIAL_DRIVES);
    setVolunteers(INITIAL_VOLUNTEERS);
    setCleaningStaff(INITIAL_CLEANING_STAFF);
    showToast('Demo reports, drives, staff, and volunteers restored');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <p className="text-sm text-ink-muted">Loading Saaf Karachi…</p>
      </div>
    );
  }

  // Gate the app behind dedicated Login / Signup pages
  if (!currentUser) {
    return (
      <AuthPage
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const selectedReport =
    reports.find((r) => r.id === selectedReportId) || null;
  const resolvedCount = reports.filter(
    (r) => r.status === ReportStatus.Resolved
  ).length;
  const openReportsCount = reports.length - resolvedCount;
  const openFeedbackCount = feedbackList.filter((f) => !f.resolved).length;
  const hazardsCount = reports.filter(
    (r) =>
      r.status !== ReportStatus.Resolved &&
      (r.severity === Severity.Critical ||
        r.severity === Severity.High ||
        r.category === ReportCategory.OpenManhole ||
        r.category === ReportCategory.BlockedDrain)
  ).length;
  const bookmarkedCount = reports.filter((r) => r.bookmarked).length;

  const breadcrumbLabel = (() => {
    switch (activeView) {
      case ActiveView.Overview:
        return 'Citizen Portal / Home';
      case ActiveView.Citizen:
        return 'Citizen Portal / My Citizen Hub';
      case ActiveView.Reports:
        if (reportPreset === 'hazards') return 'Citizen Portal / Priority Hazards';
        if (reportPreset === 'bookmarked') return 'Citizen Portal / Saved Watchlist';
        return 'Citizen Portal / All Reports';
      case ActiveView.Track:
        return trackedReportId
          ? `Citizen Portal / Track Report / ${trackedReportId}`
          : 'Citizen Portal / Track Report';
      case ActiveView.Map:
        return selectedDistrict === 'All'
          ? 'District Map'
          : `District Map / ${selectedDistrict}`;
      case ActiveView.Drives:
        return drivesTab === 'volunteers'
          ? 'Community / Volunteers'
          : 'Community / Cleanup Drives';
      case ActiveView.Impact:
        return 'Impact & Drain Watch';
      case ActiveView.Employee: {
        const labels: Record<EmployeeTab, string> = {
          dashboard: 'Shift Dashboard',
          tasks: 'Assigned Tasks',
          checklist: 'Safety Checklist',
          shift: 'Shift Summary',
        };
        return `Cleaning Staff Portal / ${labels[employeeTab]}`;
      }
      case ActiveView.Admin: {
        const labels: Record<AdminTab, string> = {
          overview: 'Dashboard',
          reports: 'Reports Queue',
          staff: 'Cleaning Staff',
          volunteers: 'Volunteers',
          drives: 'Cleanup Drives',
          feedback: 'Feedback Inbox',
          users: 'Registered Users',
        };
        return `Admin Portal / ${labels[adminTab]}`;
      }
      case ActiveView.About:
        return 'About & Helplines';
      default:
        return 'Home';
    }
  })();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-canvas text-ink">
      <SidebarNav
        activePortal={activePortal}
        activeView={activeView}
        reportPreset={reportPreset}
        drivesTab={drivesTab}
        employeeTab={employeeTab}
        adminTab={adminTab}
        currentUser={currentUser}
        theme={theme}
        reportsCount={reports.length}
        openReportsCount={openReportsCount}
        hazardsCount={hazardsCount}
        bookmarkedCount={bookmarkedCount}
        volunteersCount={volunteers.length}
        cleaningStaffCount={cleaningStaff.length}
        openFeedbackCount={openFeedbackCount}
        onSwitchPortal={handleSwitchPortal}
        onNavigate={handleNavigate}
        onSelectReportPreset={handleSelectReportPreset}
        onSelectDrivesTab={handleSelectDrivesTab}
        onSelectEmployeeTab={handleSelectEmployeeTab}
        onSelectAdminTab={handleSelectAdminTab}
        onOpenReportModal={() => handleOpenReportModal()}
        onToggleTheme={handleToggleTheme}
        onSignOut={handleSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {mapsQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <div className="hidden lg:flex h-14 px-8 items-center justify-between border-b border-border-hairline bg-canvas/90 backdrop-blur-sm sticky top-0 z-20 shrink-0">
          <div className="flex items-center gap-2 text-xs text-ink-subtle">
            <span className="font-medium text-ink-muted">Saaf Karachi</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-ink">{breadcrumbLabel}</span>
          </div>
          <div className="flex items-center gap-4">
            <div
              role="group"
              aria-label="Switch portal"
              className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-md border border-border-hairline"
            >
              {(
                [
                  { id: 'citizen', label: 'Citizen' },
                  { id: 'employee', label: 'Cleaning Staff' },
                  { id: 'admin', label: 'Admin' },
                ] as { id: PortalType; label: string }[]
              ).map((p) => {
                const active = activePortal === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSwitchPortal(p.id)}
                    className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-surface text-civic shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {hazardsCount > 0 && (
              <button
                type="button"
                onClick={() => handleSelectReportPreset('hazards')}
                className="text-xs font-medium text-civic hover:underline cursor-pointer tabular-nums whitespace-nowrap"
              >
                {hazardsCount} active hazards
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={
                theme === 'dark'
                  ? 'Switch to Sandstone Light'
                  : 'Switch to Obsidian Dark'
              }
              title={
                theme === 'dark'
                  ? 'Switch to Sandstone Light'
                  : 'Switch to Obsidian Dark'
              }
              className="w-8 h-8 inline-flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-surface-muted border border-border-hairline cursor-pointer transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <main className="flex-1">
          {activeView === ActiveView.Overview && (
            <OverviewPage
              reports={reports}
              drives={drives}
              volunteers={volunteers}
              onNavigate={handleNavigate}
              onViewVolunteers={handleViewVolunteers}
              onOpenReportModal={() => handleOpenReportModal()}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onToggleUpvote={handleToggleUpvote}
              onJumpToDistrict={handleJumpToDistrict}
            />
          )}

          {activeView === ActiveView.Citizen && (
            <CitizenPortalPage
              currentUser={currentUser}
              reports={reports}
              drives={drives}
              onNavigate={handleNavigate}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onToggleBookmark={handleToggleBookmark}
              onOpenReportModal={() => handleOpenReportModal()}
              onToggleJoinDrive={handleToggleJoinDrive}
            />
          )}

          {activeView === ActiveView.Reports && (
            <ReportsPage
              reports={reports}
              initialDistrict={selectedDistrict}
              preset={reportPreset}
              onChangePreset={setReportPreset}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onToggleUpvote={handleToggleUpvote}
              onToggleBookmark={handleToggleBookmark}
              onOpenReportModal={() => handleOpenReportModal()}
            />
          )}

          {activeView === ActiveView.Track && (
            <TrackReportPage
              reports={reports}
              initialReportId={trackedReportId}
              recentTrackedIds={recentTrackedIds}
              currentUserName={currentUser.name}
              onTrackIdChange={recordTrackedId}
              onSelectReportDetails={(r) => setSelectedReportId(r.id)}
              onToggleBookmark={handleToggleBookmark}
              onJumpToMap={(r) => handleJumpToDistrict(r.district)}
              onOpenReportModal={() => handleOpenReportModal()}
            />
          )}

          {activeView === ActiveView.Map && (
            <KarachiDistrictMap
              reports={reports}
              drives={drives}
              theme={theme}
              selectedDistrict={selectedDistrict}
              onSelectDistrict={setSelectedDistrict}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onReportInDistrict={(district) => handleOpenReportModal(district)}
            />
          )}

          {activeView === ActiveView.Drives && (
            <CleanupDrivesPage
              drives={drives}
              volunteers={volunteers}
              initialTab={drivesTab}
              defaultOrganizer={currentUser.name}
              onToggleJoin={handleToggleJoinDrive}
              onCreateDrive={handleCreateDrive}
              onAddVolunteer={handleAddVolunteer}
              onUpdateVolunteerStatus={handleUpdateVolunteerStatus}
            />
          )}

          {activeView === ActiveView.Impact && (
            <ImpactPage
              reports={reports}
              volunteers={volunteers}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onJumpToDistrict={handleJumpToDistrict}
            />
          )}

          {activeView === ActiveView.Employee && (
            <EmployeePortalPage
              activeTab={employeeTab}
              onChangeTab={setEmployeeTab}
              currentUser={currentUser}
              reports={reports}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onUpdateReportStatus={handleUpdateStatus}
              onAssignCrew={handleAssignCrew}
              onLogFieldNote={handleAddComment}
              onNotify={showToast}
            />
          )}

          {activeView === ActiveView.Admin && (
            <AdminPortalPage
              activeTab={adminTab}
              onChangeTab={setAdminTab}
              currentUser={currentUser}
              reports={reports}
              volunteers={volunteers}
              drives={drives}
              feedbackList={feedbackList}
              accounts={accounts}
              onSelectReport={(r) => setSelectedReportId(r.id)}
              onUpdateReportStatus={handleUpdateStatus}
              onUpdateReportSeverity={handleUpdateReportSeverity}
              onAssignCrew={handleAssignCrew}
              onBulkUpdateReportStatus={handleBulkUpdateReportStatus}
              onDeleteReport={handleDeleteReport}
              onBulkDeleteReports={handleBulkDeleteReports}
              onUpdateVolunteer={handleUpdateVolunteer}
              onDeleteVolunteer={handleDeleteVolunteer}
              onUpdateDriveTarget={handleUpdateDriveTarget}
              onDeleteDrive={handleDeleteDrive}
              onToggleFeedbackResolved={handleToggleFeedbackResolved}
              onDeleteFeedback={handleDeleteFeedback}
              onSetAccountRole={handleSetAccountRole}
              onDeleteAccount={handleDeleteAccount}
              cleaningStaff={cleaningStaff}
              onAddStaff={handleAddStaff}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onResetDemoData={handleResetDemoData}
              onSeedCloud={handleSeedCloudData}
              isFirebaseSession={isFirebaseSession}
              onNotify={showToast}
            />
          )}

          {activeView === ActiveView.About && (
            <AboutPage
              currentUser={currentUser}
              totalReports={reports.length}
              resolvedReports={resolvedCount}
              drivesCount={drives.length}
              onNavigate={handleNavigate}
              onOpenReportModal={() => handleOpenReportModal()}
              onNotify={showToast}
              onFeedbackAdded={refreshFeedback}
              onSubmitFeedback={handleSubmitFeedback}
            />
          )}
        </main>

        <Footer
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onNavigate={handleNavigate}
          onOpenReportModal={() => handleOpenReportModal()}
        />
      </div>

      <ReportDetailModal
        report={selectedReport}
        defaultAuthor={currentUser.name}
        onClose={() => setSelectedReportId(null)}
        onToggleUpvote={handleToggleUpvote}
        onToggleBookmark={handleToggleBookmark}
        onUpdateStatus={handleUpdateStatus}
        onAddComment={handleAddComment}
        onTrackReport={handleOpenTrackerForReport}
      />

      <ReportIssueModal
        isOpen={reportModalOpen}
        defaultDistrict={reportModalDistrict}
        defaultReporterName={currentUser.name}
        onClose={() => setReportModalOpen(false)}
        onSubmit={handleCreateReport}
        onTrackReport={handleOpenTrackerForReport}
        onViewOnMap={(r) => handleJumpToDistrict(r.district)}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-4 py-3 text-sm font-medium bg-ink text-canvas rounded-md shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-civic shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
