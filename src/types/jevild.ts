export type RiskLevel = 'low' | 'medium' | 'high' | 'unverified';

export type InputType = 'text' | 'url' | 'extension';

export type FindingSeverity = 'low' | 'medium' | 'high';

export type FindingCategory =
  | 'payment_request'
  | 'unrealistic_promise'
  | 'urgency_pressure'
  | 'sensitive_data_request'
  | 'impersonation'
  | 'suspicious_contact'
  | 'suspicious_url'
  | 'inconsistent_info'
  | 'missing_info';

export interface ExtractedDetails {
  role: string;
  company: string;
  recruiterName: string;
  compensation: string;
  contactInfo: string;
  urlsFound: string[];
  deadline: string;
  paymentRequested: boolean;
  sensitiveDataRequested: boolean;
}

export interface FraudFinding {
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  description: string;
  evidence: string;
}

export interface VerificationCheck {
  checkName: string;
  source: string;
  status: 'verified' | 'contradictory' | 'unavailable' | 'unknown';
  details: string;
  checkedAt: string;
  limitations: string;
}

export interface PipelineStageResult {
  stage: string;
  status: 'completed' | 'limited';
  note: string;
}

export interface AnalysisReport {
  title: string;
  company: string;
  riskLevel: RiskLevel;
  summary: string;
  extractedDetails: ExtractedDetails;
  findings: FraudFinding[];
  verificationResults: VerificationCheck[];
  unknowns: string[];
  recommendedActions: string[];
  pipelineStages: PipelineStageResult[];
}

export interface AnalyzeApiResponse {
  report: AnalysisReport;
  submittedContent: string;
  sourceUrl: string;
  inputType: InputType;
}

export interface FraudScanRecord extends AnalysisReport {
  id: string;
  userId: string;
  inputType: InputType;
  submittedContent: string;
  sourceUrl: string;
  status: 'completed' | 'failed';
  createdAt: Date | null;
}

export type RoleType = 'internship' | 'full_time' | 'contract' | 'other';
export type WorkMode = 'remote' | 'onsite' | 'hybrid' | 'unspecified';

export interface SavedOpportunityRecord {
  id: string;
  userId: string;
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
  scanId: string;
  source: 'safety_centre' | 'extension' | 'discover' | 'manual';
  createdAt: Date | null;
  updatedAt: Date | null;
}

export type ApplicationStatus =
  | 'discovered'
  | 'interested'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'selected'
  | 'rejected';

export interface ApplicationRecord {
  id: string;
  userId: string;
  opportunityId: string;
  roleTitle: string;
  company: string;
  status: ApplicationStatus;
  notes: string;
  deadline: string;
  appliedAt: string;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  education: string;
  skills: string[];
  experience: string;
  preferredRoles: string[];
  preferredIndustries: string[];
  locationPreference: string;
  workModePreference: 'remote' | 'onsite' | 'hybrid' | 'any';
  opportunityTypePreference: 'internship' | 'full_time' | 'both';
  notificationsEnabled: boolean;
  strictVerificationMode: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface UserNotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'risk_alert' | 'deadline' | 'system';
  read: boolean;
  relatedId: string;
  createdAt: Date | null;
}

export interface DiscoverOpportunityTemplate {
  id: string;
  title: string;
  company: string;
  roleType: RoleType;
  workMode: WorkMode;
  location: string;
  stipendOrSalary: string;
  industry: string;
  skills: string[];
  portalUrl: string;
  description: string;
  verificationNote: string;
}
