export type UserRole = 'admin' | 'analyst' | 'viewer';
export type Role = UserRole;

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  firstLoginCompleted?: boolean;
  isEmailVerified?: boolean;
  createdAt?: string;
}

export interface LoginResponse {
  token?: string;
  user?: User;
  otpRequired?: boolean;
  message?: string;
  email?: string;
  devOtpHint?: string;
}

export type AssetType =
  | 'Database'
  | 'Server'
  | 'Application'
  | 'Cloud Storage'
  | 'Endpoint'
  | 'Network Device'
  | 'Document'
  | (string & {});

export type DataClassification =
  | 'Restricted'
  | 'Confidential'
  | 'Internal'
  | 'Public'
  | 'Unclassified';

export interface Asset {
  _id: string;
  name: string;
  assetType: AssetType;
  owner: string;
  department?: string;
  classification: DataClassification;
  sensitivityScore: number;
  assetValue: number;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type RiskPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type RiskStatus = 'Open' | 'Mitigating' | 'Accepted' | 'Closed';

export type ThreatCategory =
  | 'Data Breach'
  | 'Ransomware'
  | 'Unauthorized Access'
  | 'Service Outage'
  | 'Compliance Violation'
  | 'Insider Threat'
  | (string & {});

export interface RiskAssetRef {
  _id?: string;
  name?: string;
  owner?: string;
  classification?: DataClassification;
  assetValue?: number;
}

export interface Risk {
  _id: string;
  title: string;
  asset?: RiskAssetRef | null;
  threatCategory: ThreatCategory;
  assetValue: number;
  exposureFactor: number;
  sle: number;
  aro: number;
  ale: number;
  priority: RiskPriority;
  status: RiskStatus;
  mitigationPlan?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassificationDistributionItem {
  name: DataClassification | string;
  value: number;
}

export interface DashboardKpis {
  totalAssets: number;
  criticalRisks: number;
  highRisks: number;
  unclassifiedAssets: number;
  totalALE: number;
}

export interface DashboardSummary {
  kpis: DashboardKpis;
  classificationDistribution: ClassificationDistributionItem[];
  topElevatedRisks: Risk[];
}

export interface ApiFieldError {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success?: boolean;
  code?: string;
  message?: string;
  errors?: ApiFieldError[];
}

export interface AuthResponse {
  token: string;
  user: User;
}
