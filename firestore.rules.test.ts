/**
 * Security Rule Verification Specification (Dirty Dozen Test Cases)
 * Designed to verify firestore.rules against adversarial payloads.
 */
export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-User Profile Read',
    collection: 'users/other_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { actorUid: 'user_a', targetUid: 'user_b' },
  },
  {
    id: 'DD-02',
    name: 'User Directory Scraping',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { actorUid: 'user_a' },
  },
  {
    id: 'DD-03',
    name: 'Shadow Field Injection on User Profile',
    collection: 'users/user_a',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { isAdmin: true, displayName: 'Attacker' },
  },
  {
    id: 'DD-04',
    name: 'Unverified Email Token Write',
    collection: 'scans/scan_01',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { authTokenEmailVerified: false, userId: 'user_a' },
  },
  {
    id: 'DD-05',
    name: 'Identity Spoofing on Scan Creation',
    collection: 'scans/scan_02',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { actorUid: 'user_a', userId: 'user_b', riskLevel: 'high' },
  },
  {
    id: 'DD-06',
    name: 'Immutable Audit Tampering on Scan',
    collection: 'scans/scan_01',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { riskLevel: 'low' },
  },
  {
    id: 'DD-07',
    name: 'Unscoped Blanket Query on Scans',
    collection: 'scans',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { queryWithoutOwnerFilter: true },
  },
  {
    id: 'DD-08',
    name: 'ID Poisoning via Oversized/Invalid Document ID',
    collection: 'opportunities/' + 'x'.repeat(200),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a' },
  },
  {
    id: 'DD-09',
    name: 'Orphaned Application Linked to Foreign Opportunity',
    collection: 'applications/app_01',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a', opportunityId: 'opp_owned_by_user_b' },
  },
  {
    id: 'DD-10',
    name: 'Terminal Status Bypass on Application',
    collection: 'applications/app_01',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { existingStatus: 'rejected', status: 'selected' },
  },
  {
    id: 'DD-11',
    name: 'Client Timestamp Forgery',
    collection: 'opportunities/opp_01',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-12',
    name: 'Payload Exhaustion Exceeding Max String/Array Bounds',
    collection: 'scans/scan_03',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'user_a', submittedContentLength: 25000 },
  },
];
