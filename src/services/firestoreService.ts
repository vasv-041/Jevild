import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AnalysisReport,
  ApplicationRecord,
  ApplicationStatus,
  FraudScanRecord,
  InputType,
  RiskLevel,
  RoleType,
  SavedOpportunityRecord,
  UserNotificationRecord,
  UserProfileRecord,
  WorkMode,
} from '../types/jevild';

function makeDocId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 64);
}

function toDateOrNull(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function clampString(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function clampStringList(arr: string[], maxItems: number, maxLen = 120): string[] {
  return arr
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export async function ensureUserProfile(user: User): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const normalized = {
        uid: data.uid || user.uid,
        displayName: data.displayName || user.displayName || 'Jevild User',
        email: data.email || user.email || '',
        education: data.education || '',
        skills: Array.isArray(data.skills) ? data.skills : [],
        experience: data.experience || '',
        preferredRoles: Array.isArray(data.preferredRoles) ? data.preferredRoles : [],
        preferredIndustries: Array.isArray(data.preferredIndustries) ? data.preferredIndustries : [],
        locationPreference: data.locationPreference || '',
        workModePreference: data.workModePreference || 'any',
        opportunityTypePreference: data.opportunityTypePreference || 'both',
        notificationsEnabled: Boolean(data.notificationsEnabled ?? true),
        strictVerificationMode: Boolean(data.strictVerificationMode ?? true),
        createdAt: toDateOrNull(data.createdAt),
        updatedAt: toDateOrNull(data.updatedAt),
      };
      return normalized;
    }

    const newProfilePayload = {
      uid: user.uid,
      displayName: clampString(user.displayName || user.email?.split('@')[0] || 'Jevild Member', 120),
      email: clampString(user.email || 'user@example.com', 200),
      education: '',
      skills: [] as string[],
      experience: '',
      preferredRoles: [] as string[],
      preferredIndustries: [] as string[],
      locationPreference: '',
      workModePreference: 'any' as const,
      opportunityTypePreference: 'both' as const,
      notificationsEnabled: true,
      strictVerificationMode: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, newProfilePayload);
    return {
      ...newProfilePayload,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfileRecord,
      | 'displayName'
      | 'education'
      | 'skills'
      | 'experience'
      | 'preferredRoles'
      | 'preferredIndustries'
      | 'locationPreference'
      | 'workModePreference'
      | 'opportunityTypePreference'
      | 'notificationsEnabled'
      | 'strictVerificationMode'
    >
  >,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.displayName !== undefined) {
    payload.displayName = clampString(updates.displayName, 120) || 'Jevild User';
  }
  if (updates.education !== undefined) payload.education = clampString(updates.education, 200);
  if (updates.skills !== undefined) payload.skills = clampStringList(updates.skills, 25, 80);
  if (updates.experience !== undefined) payload.experience = clampString(updates.experience, 500);
  if (updates.preferredRoles !== undefined) {
    payload.preferredRoles = clampStringList(updates.preferredRoles, 15, 80);
  }
  if (updates.preferredIndustries !== undefined) {
    payload.preferredIndustries = clampStringList(updates.preferredIndustries, 15, 80);
  }
  if (updates.locationPreference !== undefined) {
    payload.locationPreference = clampString(updates.locationPreference, 120);
  }
  if (updates.workModePreference !== undefined) payload.workModePreference = updates.workModePreference;
  if (updates.opportunityTypePreference !== undefined) {
    payload.opportunityTypePreference = updates.opportunityTypePreference;
  }
  if (updates.notificationsEnabled !== undefined) {
    payload.notificationsEnabled = updates.notificationsEnabled;
  }
  if (updates.strictVerificationMode !== undefined) {
    payload.strictVerificationMode = updates.strictVerificationMode;
  }

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveScanReport(params: {
  uid: string;
  inputType: InputType;
  submittedContent: string;
  sourceUrl: string;
  report: AnalysisReport;
  createNotification?: boolean;
}): Promise<string> {
  const scanId = makeDocId('scan');
  const path = `scans/${scanId}`;
  const payload = {
    userId: params.uid,
    inputType: params.inputType,
    title: clampString(params.report.title, 180) || 'Untitled Recruitment Listing',
    company: clampString(params.report.company, 160) || 'Unspecified Organisation',
    submittedContent: clampString(params.submittedContent, 15000),
    sourceUrl: clampString(params.sourceUrl, 1000),
    status: 'completed' as const,
    riskLevel: params.report.riskLevel,
    summary: clampString(params.report.summary, 1200) || 'Analysis completed.',
    extractedDetails: params.report.extractedDetails,
    findings: params.report.findings.slice(0, 20),
    verificationResults: params.report.verificationResults.slice(0, 15),
    unknowns: clampStringList(params.report.unknowns, 20, 300),
    recommendedActions: clampStringList(params.report.recommendedActions, 15, 300),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'scans', scanId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  if (params.createNotification && params.report.riskLevel === 'high') {
    const notifId = makeDocId('notif');
    try {
      await setDoc(doc(db, 'notifications', notifId), {
        userId: params.uid,
        title: `High-Risk Alert: ${clampString(params.report.title, 120)}`,
        message: clampString(params.report.summary, 480),
        type: 'risk_alert',
        read: false,
        relatedId: scanId,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
    }
  }

  return scanId;
}

export async function deleteScanReport(scanId: string): Promise<void> {
  const path = `scans/${scanId}`;
  try {
    await deleteDoc(doc(db, 'scans', scanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserScans(
  uid: string,
  onData: (scans: FraudScanRecord[]) => void,
): () => void {
  const path = 'scans';
  const q = query(collection(db, path), where('userId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: FraudScanRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            inputType: data.inputType,
            title: data.title,
            company: data.company,
            submittedContent: data.submittedContent,
            sourceUrl: data.sourceUrl || '',
            status: data.status,
            riskLevel: data.riskLevel,
            summary: data.summary,
            extractedDetails: data.extractedDetails,
            findings: Array.isArray(data.findings) ? data.findings : [],
            verificationResults: Array.isArray(data.verificationResults)
              ? data.verificationResults
              : [],
            unknowns: Array.isArray(data.unknowns) ? data.unknowns : [],
            recommendedActions: Array.isArray(data.recommendedActions)
              ? data.recommendedActions
              : [],
            pipelineStages: [],
            createdAt: toDateOrNull(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function saveOpportunity(params: {
  uid: string;
  title: string;
  company: string;
  roleType: RoleType;
  description: string;
  sourceUrl: string;
  location: string;
  workMode: WorkMode;
  stipendOrSalary: string;
  deadline: string;
  riskLevel: RiskLevel;
  scanId?: string;
  source: 'safety_centre' | 'extension' | 'discover' | 'manual';
}): Promise<string> {
  const opportunityId = makeDocId('opp');
  const path = `opportunities/${opportunityId}`;
  const payload = {
    userId: params.uid,
    title: clampString(params.title, 180) || 'Untitled Opportunity',
    company: clampString(params.company, 160) || 'Unspecified Organisation',
    roleType: params.roleType,
    description: clampString(params.description, 5000),
    sourceUrl: clampString(params.sourceUrl, 1000),
    location: clampString(params.location, 160),
    workMode: params.workMode,
    stipendOrSalary: clampString(params.stipendOrSalary, 120),
    deadline: clampString(params.deadline, 40),
    riskLevel: params.riskLevel,
    scanId: clampString(params.scanId || '', 128),
    source: params.source,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'opportunities', opportunityId), payload);
    return opportunityId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOpportunity(
  opportunityId: string,
  updates: Partial<
    Pick<
      SavedOpportunityRecord,
      'deadline' | 'description' | 'sourceUrl' | 'location' | 'workMode' | 'stipendOrSalary'
    >
  >,
): Promise<void> {
  const path = `opportunities/${opportunityId}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.deadline !== undefined) payload.deadline = clampString(updates.deadline, 40);
  if (updates.description !== undefined) payload.description = clampString(updates.description, 5000);
  if (updates.sourceUrl !== undefined) payload.sourceUrl = clampString(updates.sourceUrl, 1000);
  if (updates.location !== undefined) payload.location = clampString(updates.location, 160);
  if (updates.workMode !== undefined) payload.workMode = updates.workMode;
  if (updates.stipendOrSalary !== undefined) {
    payload.stipendOrSalary = clampString(updates.stipendOrSalary, 120);
  }

  try {
    await updateDoc(doc(db, 'opportunities', opportunityId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOpportunity(opportunityId: string): Promise<void> {
  const path = `opportunities/${opportunityId}`;
  try {
    await deleteDoc(doc(db, 'opportunities', opportunityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserOpportunities(
  uid: string,
  onData: (opps: SavedOpportunityRecord[]) => void,
): () => void {
  const path = 'opportunities';
  const q = query(collection(db, path), where('userId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: SavedOpportunityRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            title: data.title,
            company: data.company,
            roleType: data.roleType,
            description: data.description || '',
            sourceUrl: data.sourceUrl || '',
            location: data.location || '',
            workMode: data.workMode || 'unspecified',
            stipendOrSalary: data.stipendOrSalary || '',
            deadline: data.deadline || '',
            riskLevel: data.riskLevel || 'unverified',
            scanId: data.scanId || '',
            source: data.source || 'manual',
            createdAt: toDateOrNull(data.createdAt),
            updatedAt: toDateOrNull(data.updatedAt),
          };
        })
        .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function createApplicationRecord(params: {
  uid: string;
  opportunityId: string;
  roleTitle: string;
  company: string;
  status: ApplicationStatus;
  notes: string;
  deadline: string;
}): Promise<string> {
  const applicationId = makeDocId('app');
  const path = `applications/${applicationId}`;
  const appliedAt =
    params.status === 'applied' ? new Date().toISOString().slice(0, 10) : '';

  const payload = {
    userId: params.uid,
    opportunityId: params.opportunityId,
    roleTitle: clampString(params.roleTitle, 180),
    company: clampString(params.company, 160),
    status: params.status,
    notes: clampString(params.notes, 2000),
    deadline: clampString(params.deadline, 40),
    appliedAt,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'applications', applicationId), payload);
    return applicationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateApplicationRecord(params: {
  applicationId: string;
  existingStatus: ApplicationStatus;
  updates: {
    status?: ApplicationStatus;
    notes?: string;
    deadline?: string;
    appliedAt?: string;
  };
}): Promise<void> {
  const path = `applications/${params.applicationId}`;
  const isTerminal =
    params.existingStatus === 'selected' || params.existingStatus === 'rejected';

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (!isTerminal && params.updates.status !== undefined) {
    payload.status = params.updates.status;
    if (params.updates.status === 'applied' && params.updates.appliedAt === undefined) {
      payload.appliedAt = new Date().toISOString().slice(0, 10);
    }
  }
  if (!isTerminal && params.updates.appliedAt !== undefined) {
    payload.appliedAt = clampString(params.updates.appliedAt, 40);
  }
  if (params.updates.notes !== undefined) {
    payload.notes = clampString(params.updates.notes, 2000);
  }
  if (params.updates.deadline !== undefined) {
    payload.deadline = clampString(params.updates.deadline, 40);
  }

  try {
    await updateDoc(doc(db, 'applications', params.applicationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplicationRecord(applicationId: string): Promise<void> {
  const path = `applications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'applications', applicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserApplications(
  uid: string,
  onData: (apps: ApplicationRecord[]) => void,
): () => void {
  const path = 'applications';
  const q = query(collection(db, path), where('userId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: ApplicationRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            opportunityId: data.opportunityId,
            roleTitle: data.roleTitle,
            company: data.company,
            status: data.status,
            notes: data.notes || '',
            deadline: data.deadline || '',
            appliedAt: data.appliedAt || '',
            createdAt: toDateOrNull(data.createdAt),
            updatedAt: toDateOrNull(data.updatedAt),
          };
        })
        .sort((a, b) => (b.updatedAt?.getTime() || 0) - (a.updatedAt?.getTime() || 0));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export function subscribeUserNotifications(
  uid: string,
  onData: (items: UserNotificationRecord[]) => void,
): () => void {
  const path = 'notifications';
  const q = query(collection(db, path), where('userId', '==', uid), limit(30));
  return onSnapshot(
    q,
    (snap) => {
      const items: UserNotificationRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            userId: data.userId,
            title: data.title,
            message: data.message,
            type: data.type,
            read: Boolean(data.read),
            relatedId: data.relatedId || '',
            createdAt: toDateOrNull(data.createdAt),
          };
        })
        .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path),
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
