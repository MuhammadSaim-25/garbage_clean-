import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AuthUser,
  CleanupDrive,
  FeedbackMessage,
  KarachiDistrict,
  RegisteredAccountSummary,
  ReportCategory,
  ReportComment,
  ReportStatus,
  SanitationReport,
  Severity,
  StatusHistoryEntry,
  UserRole,
  Volunteer,
  VolunteerRole,
  VolunteerStatus,
} from '../types';
import {
  DISTRICT_COORDS,
  DISTRICT_LAT_LNG,
  INITIAL_DRIVES,
  INITIAL_REPORTS,
  INITIAL_VOLUNTEERS,
} from '../data/seedData';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';

const MAX_LIST_LIMIT = 100;
const SEED_BATCH_LIMIT = 10;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned.length >= 2 ? cleaned : `id-${Date.now()}`;
}

function clampStr(val: string | undefined, max: number, minFallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (trimmed.length === 0) return minFallback;
  return trimmed.slice(0, max);
}

function clampCoord(
  val: number | undefined,
  min: number,
  max: number
): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  if (val < min || val > max) return undefined;
  return Number(val.toFixed(6));
}

function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

export function isVerifiedAdminEmail(email: string | null | undefined, verified: boolean | undefined): boolean {
  return Boolean(
    email &&
      verified &&
      email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

// --- User Profile & Private Info ---

export async function ensureUserProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  defaultDistrict?: KarachiDistrict;
}): Promise<AuthUser> {
  const userRef = doc(db, 'users', params.uid);
  const privateRef = doc(db, 'users', params.uid, 'private', 'info');
  const isRootAdmin = isVerifiedAdminEmail(params.email, params.emailVerified);
  const cleanName = clampStr(params.displayName, 80, 'Karachi Resident');
  const cleanEmail = clampStr(params.email, 160, 'resident@saafkarachi.local');
  const district = params.defaultDistrict || KarachiDistrict.South;

  try {
    const snap = await getDoc(userRef);
    let role: UserRole = isRootAdmin ? 'admin' : 'citizen';
    let userDistrict = district;
    let userName = cleanName;
    let createdAt = new Date().toISOString();

    if (snap.exists()) {
      const data = snap.data();
      const storedRole = data.role as UserRole | undefined;
      if (isRootAdmin) {
        role = 'admin';
      } else if (
        storedRole === 'citizen' ||
        storedRole === 'employee' ||
        storedRole === 'admin'
      ) {
        role = storedRole;
      }
      userDistrict = (data.district as KarachiDistrict) || district;
      userName = clampStr(data.displayName as string, 80, cleanName);
      createdAt = toIsoString(data.createdAt);

      if (isRootAdmin && storedRole !== 'admin') {
        await updateDoc(userRef, {
          role: 'admin',
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      await setDoc(userRef, {
        uid: sanitizeId(params.uid),
        displayName: userName,
        district: userDistrict,
        role: isRootAdmin ? 'admin' : 'citizen',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await setDoc(
      privateRef,
      {
        email: cleanEmail,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return {
      id: params.uid,
      name: userName,
      email: cleanEmail,
      district: userDistrict,
      role,
      createdAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function listUserAccountsAdmin(): Promise<RegisteredAccountSummary[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(MAX_LIST_LIMIT)));
    const accounts: RegisteredAccountSummary[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      let email = 'hidden@saafkarachi.local';
      try {
        const privSnap = await getDoc(doc(db, 'users', d.id, 'private', 'info'));
        if (privSnap.exists() && typeof privSnap.data().email === 'string') {
          email = privSnap.data().email as string;
        }
      } catch {
        // Ignore private read failure if non-admin
      }
      accounts.push({
        id: d.id,
        name: clampStr(data.displayName as string, 80, 'Resident'),
        email,
        district: (data.district as KarachiDistrict) || KarachiDistrict.South,
        role: (data.role as UserRole) || 'citizen',
        createdAt: toIsoString(data.createdAt),
      });
    }
    return accounts;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRoleInFirestore(uid: string, role: UserRole): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// --- Reports (+ Comments & History Subcollections) ---

export async function fetchReportsFromFirestore(): Promise<SanitationReport[]> {
  try {
    const q = query(
      collection(db, 'reports'),
      orderBy('createdAt', 'desc'),
      limit(MAX_LIST_LIMIT)
    );
    const snap = await getDocs(q);
    const seedById = new Map(INITIAL_REPORTS.map((r) => [r.id, r]));

    const reports = await Promise.all(
      snap.docs.map(async (docSnap) => {
        const d = docSnap.data();
        const district = (d.district as KarachiDistrict) || KarachiDistrict.South;
        const seed = seedById.get(docSnap.id);
        const svgBase = DISTRICT_COORDS[district];
        const geoBase = DISTRICT_LAT_LNG[district];

        let comments: ReportComment[] = [];
        let history: StatusHistoryEntry[] = [];
        try {
          const [cSnap, hSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, 'reports', docSnap.id, 'comments'),
                orderBy('createdAt', 'asc'),
                limit(25)
              )
            ),
            getDocs(
              query(
                collection(db, 'reports', docSnap.id, 'history'),
                orderBy('timestamp', 'asc'),
                limit(25)
              )
            ),
          ]);
          comments = cSnap.docs.map((c) => {
            const cd = c.data();
            return {
              id: c.id,
              author: clampStr(cd.author as string, 80, 'Resident'),
              role: typeof cd.role === 'string' ? cd.role : undefined,
              text: clampStr(cd.text as string, 600, ''),
              createdAt: toIsoString(cd.createdAt),
            };
          });
          history = hSnap.docs.map((h) => {
            const hd = h.data();
            return {
              status: (hd.status as ReportStatus) || ReportStatus.Reported,
              note: clampStr(hd.note as string, 300, 'Updated'),
              timestamp: toIsoString(hd.timestamp),
            };
          });
        } catch {
          // Non-fatal if subcollections empty or inaccessible
        }

        const report: SanitationReport = {
          id: docSnap.id,
          title: clampStr(d.title as string, 140, 'Sanitation Report'),
          description: clampStr(d.description as string, 1500, ''),
          category: (d.category as ReportCategory) || ReportCategory.SolidWaste,
          status: (d.status as ReportStatus) || ReportStatus.Reported,
          severity: (d.severity as Severity) || Severity.Medium,
          district,
          neighborhood: clampStr(d.neighborhood as string, 100, district),
          landmark: clampStr(d.landmark as string, 160, 'Karachi'),
          reporterName: clampStr(d.reporterName as string, 80, 'Citizen'),
          createdAt: toIsoString(d.createdAt),
          updatedAt: toIsoString(d.updatedAt),
          upvotes: typeof d.upvotes === 'number' ? d.upvotes : 0,
          assignedCrew:
            typeof d.assignedCrew === 'string' ? d.assignedCrew : undefined,
          assignedVehicle:
            typeof d.assignedVehicle === 'string'
              ? d.assignedVehicle
              : undefined,
          imageUrl: seed?.imageUrl,
          imageAlt: seed?.imageAlt || clampStr(d.title as string, 140, 'Report'),
          mapX: seed?.mapX ?? svgBase.x,
          mapY: seed?.mapY ?? svgBase.y,
          lat:
            typeof d.lat === 'number'
              ? d.lat
              : (seed?.lat ?? geoBase.lat),
          lng:
            typeof d.lng === 'number'
              ? d.lng
              : (seed?.lng ?? geoBase.lng),
          comments,
          history:
            history.length > 0
              ? history
              : [
                  {
                    status: (d.status as ReportStatus) || ReportStatus.Reported,
                    timestamp: toIsoString(d.createdAt),
                    note: `Submitted by ${clampStr(d.reporterName as string, 80, 'Citizen')}.`,
                  },
                ],
        };
        return report;
      })
    );
    return reports;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function createReportInFirestore(
  report: SanitationReport,
  isAdminUser: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Must be signed in to save reports to cloud.');
  const reportId = sanitizeId(report.id);
  const lat = clampCoord(report.lat, 24.5, 25.6);
  const lng = clampCoord(report.lng, 66.5, 67.6);

  const payload: Record<string, unknown> = {
    id: reportId,
    ownerUid: uid,
    title: clampStr(report.title, 140, 'Sanitation Issue'),
    description: clampStr(report.description, 1500, 'Details pending.'),
    category: report.category,
    status: isAdminUser ? report.status : ReportStatus.Reported,
    severity: report.severity,
    district: report.district,
    neighborhood: clampStr(report.neighborhood, 100, report.district),
    landmark: clampStr(report.landmark, 160, 'Karachi'),
    reporterName: clampStr(report.reporterName, 80, 'Karachi Resident'),
    upvotes: isAdminUser ? Math.max(0, report.upvotes) : 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (lat !== undefined) payload.lat = lat;
  if (lng !== undefined) payload.lng = lng;
  if (report.assignedCrew) {
    payload.assignedCrew = clampStr(report.assignedCrew, 80);
  }
  if (report.assignedVehicle) {
    payload.assignedVehicle = clampStr(report.assignedVehicle, 80);
  }

  try {
    await setDoc(doc(db, 'reports', reportId), payload);
    const entryId = sanitizeId(`h-${Date.now()}`);
    await setDoc(doc(db, 'reports', reportId, 'history', entryId), {
      actorUid: uid,
      status: isAdminUser ? report.status : ReportStatus.Reported,
      note: clampStr(
        `Submitted by ${report.reporterName}. Tracking ID ${reportId} issued.`,
        300
      ),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${reportId}`);
  }
}

export async function toggleUpvoteInFirestore(
  reportId: string,
  nextUpvotes: number
): Promise<void> {
  const safeId = sanitizeId(reportId);
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      upvotes: Math.max(0, nextUpvotes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${safeId}`);
  }
}

export async function updateReportStatusInFirestore(
  reportId: string,
  status: ReportStatus,
  note: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeId(reportId);
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
    const entryId = sanitizeId(`h-${Date.now()}`);
    await setDoc(doc(db, 'reports', safeId, 'history', entryId), {
      actorUid: uid,
      status,
      note: clampStr(note, 300, `Updated to ${status}`),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${safeId}`);
  }
}

export async function updateReportCrewInFirestore(
  reportId: string,
  crew: string,
  vehicle?: string
): Promise<void> {
  const safeId = sanitizeId(reportId);
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      assignedCrew: crew ? clampStr(crew, 80) : null,
      assignedVehicle: vehicle ? clampStr(vehicle, 80) : null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${safeId}`);
  }
}

export async function updateReportSeverityInFirestore(
  reportId: string,
  severity: Severity
): Promise<void> {
  const safeId = sanitizeId(reportId);
  try {
    await updateDoc(doc(db, 'reports', safeId), {
      severity,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${safeId}`);
  }
}

export async function deleteReportInFirestore(reportId: string): Promise<void> {
  const safeId = sanitizeId(reportId);
  try {
    await deleteDoc(doc(db, 'reports', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reports/${safeId}`);
  }
}

export async function addCommentInFirestore(
  reportId: string,
  author: string,
  text: string,
  role?: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeId(reportId);
  const commentId = sanitizeId(`c-${Date.now()}`);
  try {
    const payload: Record<string, unknown> = {
      authorUid: uid,
      author: clampStr(author, 80, 'Resident'),
      text: clampStr(text, 600, 'Update logged.'),
      createdAt: serverTimestamp(),
    };
    if (role) payload.role = clampStr(role, 60);
    await setDoc(doc(db, 'reports', safeId, 'comments', commentId), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `reports/${safeId}/comments/${commentId}`
    );
  }
}

// --- Cleanup Drives ---

export async function fetchDrivesFromFirestore(): Promise<CleanupDrive[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'drives'), limit(MAX_LIST_LIMIT))
    );
    const seedById = new Map(INITIAL_DRIVES.map((d) => [d.id, d]));
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const seed = seedById.get(docSnap.id);
      const district = (d.district as KarachiDistrict) || KarachiDistrict.South;
      const geoBase = DISTRICT_LAT_LNG[district];
      return {
        id: docSnap.id,
        title: clampStr(d.title as string, 120, 'Cleanup Drive'),
        district,
        location: clampStr(d.location as string, 160, district),
        lat: seed?.lat ?? geoBase.lat,
        lng: seed?.lng ?? geoBase.lng,
        date: clampStr(d.date as string, 20, ''),
        time: clampStr(d.time as string, 40, ''),
        organizer: clampStr(d.organizer as string, 80, 'Community Team'),
        description: clampStr(d.description as string, 800, ''),
        targetVolunteers:
          typeof d.targetVolunteers === 'number' ? d.targetVolunteers : 30,
        volunteersCount:
          typeof d.volunteersCount === 'number' ? d.volunteersCount : 0,
        imageUrl: seed?.imageUrl,
        imageAlt: seed?.imageAlt || clampStr(d.title as string, 120),
        suppliesProvided: seed?.suppliesProvided || [
          'Heavy-duty bags',
          'Safety gloves',
          'Drinking water',
        ],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'drives');
  }
}

export async function createDriveInFirestore(
  drive: CleanupDrive,
  isAdminUser: boolean
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeId(drive.id);
  try {
    await setDoc(doc(db, 'drives', safeId), {
      id: safeId,
      ownerUid: uid,
      title: clampStr(drive.title, 120, 'Community Cleanup'),
      district: drive.district,
      location: clampStr(drive.location, 160, drive.district),
      date: clampStr(drive.date, 20, new Date().toISOString().slice(0, 10)),
      time: clampStr(drive.time, 40, '08:00 AM'),
      organizer: clampStr(drive.organizer, 80, 'Saaf Karachi'),
      description: clampStr(drive.description, 800, 'Neighborhood cleanup event.'),
      targetVolunteers: Math.max(1, Math.min(5000, drive.targetVolunteers)),
      volunteersCount: isAdminUser
        ? Math.max(0, Math.min(5000, drive.volunteersCount))
        : 1,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `drives/${safeId}`);
  }
}

export async function updateDriveCountInFirestore(
  driveId: string,
  nextCount: number
): Promise<void> {
  const safeId = sanitizeId(driveId);
  try {
    await updateDoc(doc(db, 'drives', safeId), {
      volunteersCount: Math.max(0, nextCount),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `drives/${safeId}`);
  }
}

export async function updateDriveTargetInFirestore(
  driveId: string,
  targetVolunteers: number
): Promise<void> {
  const safeId = sanitizeId(driveId);
  try {
    await updateDoc(doc(db, 'drives', safeId), {
      targetVolunteers: Math.max(1, Math.min(5000, targetVolunteers)),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `drives/${safeId}`);
  }
}

export async function deleteDriveInFirestore(driveId: string): Promise<void> {
  const safeId = sanitizeId(driveId);
  try {
    await deleteDoc(doc(db, 'drives', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `drives/${safeId}`);
  }
}

// --- Volunteers (PII omitted from public Firestore docs) ---

export async function fetchVolunteersFromFirestore(): Promise<Volunteer[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'volunteers'), limit(MAX_LIST_LIMIT))
    );
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: clampStr(d.name as string, 80, 'Volunteer'),
        email: 'Protected in cloud',
        phone: 'Protected in cloud',
        district: (d.district as KarachiDistrict) || KarachiDistrict.South,
        neighborhood: clampStr(d.neighborhood as string, 100, 'Karachi'),
        role: (d.role as VolunteerRole) || VolunteerRole.FieldVolunteer,
        status: (d.status as VolunteerStatus) || VolunteerStatus.Active,
        drivesJoined: typeof d.drivesJoined === 'number' ? d.drivesJoined : 0,
        hoursContributed:
          typeof d.hoursContributed === 'number' ? d.hoursContributed : 0,
        bagsCollected:
          typeof d.bagsCollected === 'number' ? d.bagsCollected : 0,
        joinedDate: toIsoString(d.createdAt).slice(0, 10),
        assignedDrive: clampStr(d.assignedDrive as string, 120, 'Unassigned'),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'volunteers');
  }
}

export async function createVolunteerInFirestore(
  vol: Volunteer
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeId(vol.id);
  try {
    await setDoc(doc(db, 'volunteers', safeId), {
      ownerUid: uid,
      name: clampStr(vol.name, 80, 'Volunteer'),
      district: vol.district,
      neighborhood: clampStr(vol.neighborhood, 100, vol.district),
      role: vol.role,
      status: vol.status,
      drivesJoined: Math.max(0, vol.drivesJoined),
      hoursContributed: Math.max(0, vol.hoursContributed),
      bagsCollected: Math.max(0, vol.bagsCollected),
      assignedDrive: clampStr(vol.assignedDrive, 120, 'General Relief'),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `volunteers/${safeId}`);
  }
}

export async function updateVolunteerInFirestore(
  volunteerId: string,
  patch: Partial<Volunteer>
): Promise<void> {
  const safeId = sanitizeId(volunteerId);
  const updateData: Record<string, unknown> = {};
  if (patch.role) updateData.role = patch.role;
  if (patch.status) updateData.status = patch.status;
  if (typeof patch.hoursContributed === 'number') {
    updateData.hoursContributed = Math.max(0, patch.hoursContributed);
  }
  if (typeof patch.bagsCollected === 'number') {
    updateData.bagsCollected = Math.max(0, patch.bagsCollected);
  }
  if (typeof patch.drivesJoined === 'number') {
    updateData.drivesJoined = Math.max(0, patch.drivesJoined);
  }
  if (patch.assignedDrive !== undefined) {
    updateData.assignedDrive = clampStr(patch.assignedDrive, 120);
  }
  if (Object.keys(updateData).length === 0) return;

  try {
    await updateDoc(doc(db, 'volunteers', safeId), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `volunteers/${safeId}`);
  }
}

export async function deleteVolunteerInFirestore(
  volunteerId: string
): Promise<void> {
  const safeId = sanitizeId(volunteerId);
  try {
    await deleteDoc(doc(db, 'volunteers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `volunteers/${safeId}`);
  }
}

// --- Feedback (Private to owner / admin) ---

export async function fetchFeedbackFromFirestore(
  isAdminUser: boolean
): Promise<FeedbackMessage[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];
  try {
    const q = isAdminUser
      ? query(
          collection(db, 'feedback'),
          orderBy('createdAt', 'desc'),
          limit(MAX_LIST_LIMIT)
        )
      : query(
          collection(db, 'feedback'),
          where('ownerUid', '==', uid),
          limit(50)
        );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        from: (d.ownerUid as string) || uid,
        name: clampStr(d.name as string, 80, 'Resident'),
        subject: clampStr(d.subject as string, 120, 'Feedback'),
        message: clampStr(d.message as string, 1500, ''),
        resolved: Boolean(d.resolved),
        createdAt: toIsoString(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'feedback');
  }
}

export async function createFeedbackInFirestore(params: {
  id: string;
  name: string;
  subject: string;
  message: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const safeId = sanitizeId(params.id);
  try {
    await setDoc(doc(db, 'feedback', safeId), {
      ownerUid: uid,
      name: clampStr(params.name, 80, 'Resident'),
      subject: clampStr(params.subject, 120, 'Feedback'),
      message: clampStr(params.message, 1500, 'Resident message'),
      resolved: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `feedback/${safeId}`);
  }
}

export async function toggleFeedbackResolvedInFirestore(
  feedbackId: string,
  resolved: boolean
): Promise<void> {
  const safeId = sanitizeId(feedbackId);
  try {
    await updateDoc(doc(db, 'feedback', safeId), { resolved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `feedback/${safeId}`);
  }
}

export async function deleteFeedbackInFirestore(
  feedbackId: string
): Promise<void> {
  const safeId = sanitizeId(feedbackId);
  try {
    await deleteDoc(doc(db, 'feedback', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `feedback/${safeId}`);
  }
}

// --- Explicit Admin Seeding (Never auto-run on mount; strips base64 images) ---

export async function seedSampleDataToFirestore(): Promise<{
  reportsSeeded: number;
  drivesSeeded: number;
  volunteersSeeded: number;
}> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in with Google as Admin before seeding.');

  let reportsSeeded = 0;
  let drivesSeeded = 0;
  let volunteersSeeded = 0;

  try {
    // Batch reports (max 10 docs per batch)
    const reportChunks = INITIAL_REPORTS.slice(0, SEED_BATCH_LIMIT);
    const reportBatch = writeBatch(db);
    for (const r of reportChunks) {
      const safeId = sanitizeId(r.id);
      const lat = clampCoord(r.lat, 24.5, 25.6);
      const lng = clampCoord(r.lng, 66.5, 67.6);
      const payload: Record<string, unknown> = {
        id: safeId,
        ownerUid: uid,
        title: clampStr(r.title, 140, 'Sanitation Issue'),
        description: clampStr(r.description, 1500, 'Details pending.'),
        category: r.category,
        status: r.status,
        severity: r.severity,
        district: r.district,
        neighborhood: clampStr(r.neighborhood, 100, r.district),
        landmark: clampStr(r.landmark, 160, 'Karachi'),
        reporterName: clampStr(r.reporterName, 80, 'Karachi Resident'),
        upvotes: Math.max(0, r.upvotes),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (lat !== undefined) payload.lat = lat;
      if (lng !== undefined) payload.lng = lng;
      if (r.assignedCrew) payload.assignedCrew = clampStr(r.assignedCrew, 80);
      if (r.assignedVehicle) payload.assignedVehicle = clampStr(r.assignedVehicle, 80);
      reportBatch.set(doc(db, 'reports', safeId), payload);
      reportsSeeded += 1;
    }
    await reportBatch.commit();

    // Batch drives (max 10 docs)
    const driveBatch = writeBatch(db);
    for (const d of INITIAL_DRIVES.slice(0, SEED_BATCH_LIMIT)) {
      const safeId = sanitizeId(d.id);
      driveBatch.set(doc(db, 'drives', safeId), {
        id: safeId,
        ownerUid: uid,
        title: clampStr(d.title, 120, 'Cleanup Drive'),
        district: d.district,
        location: clampStr(d.location, 160, d.district),
        date: clampStr(d.date, 20, '2026-12-28'),
        time: clampStr(d.time, 40, '08:00 AM'),
        organizer: clampStr(d.organizer, 80, 'Saaf Karachi'),
        description: clampStr(d.description, 800, 'Community cleanup event.'),
        targetVolunteers: Math.max(1, Math.min(5000, d.targetVolunteers)),
        volunteersCount: Math.max(0, Math.min(5000, d.volunteersCount)),
        createdAt: serverTimestamp(),
      });
      drivesSeeded += 1;
    }
    await driveBatch.commit();

    // Batch volunteers (max 10 docs, PII stripped)
    const volBatch = writeBatch(db);
    for (const v of INITIAL_VOLUNTEERS.slice(0, SEED_BATCH_LIMIT)) {
      const safeId = sanitizeId(v.id);
      volBatch.set(doc(db, 'volunteers', safeId), {
        ownerUid: uid,
        name: clampStr(v.name, 80, 'Volunteer'),
        district: v.district,
        neighborhood: clampStr(v.neighborhood, 100, v.district),
        role: v.role,
        status: v.status,
        drivesJoined: Math.max(0, v.drivesJoined),
        hoursContributed: Math.max(0, v.hoursContributed),
        bagsCollected: Math.max(0, v.bagsCollected),
        assignedDrive: clampStr(v.assignedDrive, 120, 'Unassigned'),
        createdAt: serverTimestamp(),
      });
      volunteersSeeded += 1;
    }
    await volBatch.commit();

    return { reportsSeeded, drivesSeeded, volunteersSeeded };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
