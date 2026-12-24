export enum ActiveView {
  Overview = 'overview',
  Citizen = 'citizen',
  Reports = 'reports',
  Track = 'track',
  Map = 'map',
  Drives = 'drives',
  Impact = 'impact',
  Employee = 'employee',
  Admin = 'admin',
  About = 'about',
}

export type PortalType = 'citizen' | 'employee' | 'admin';

export type EmployeeTab = 'dashboard' | 'tasks' | 'checklist' | 'shift';

export type AdminTab =
  | 'overview'
  | 'reports'
  | 'staff'
  | 'volunteers'
  | 'drives'
  | 'feedback'
  | 'users';

export type ReportPreset = 'all' | 'hazards' | 'bookmarked';

export type ThemeMode = 'dark' | 'light';

export type UserRole = 'citizen' | 'employee' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  district: KarachiDistrict;
  role?: UserRole;
  createdAt: string;
}

export interface FeedbackMessage {
  id: string;
  from: string;
  name: string;
  subject: string;
  message: string;
  createdAt: string;
  resolved?: boolean;
}

export interface RegisteredAccountSummary {
  id: string;
  name: string;
  email: string;
  district: KarachiDistrict;
  role: UserRole;
  createdAt: string;
}

export enum KarachiDistrict {
  South = 'South',
  East = 'East',
  Central = 'Central',
  West = 'West',
  Korangi = 'Korangi',
  Malir = 'Malir',
  Keamari = 'Keamari',
}

export enum ReportCategory {
  SolidWaste = 'Solid Waste',
  OpenManhole = 'Open Manhole',
  SewerageOverflow = 'Sewerage Overflow',
  BlockedDrain = 'Blocked Storm Drain',
  IllegalDumping = 'Illegal Dumping',
  StreetSweeping = 'Street Sweeping',
}

export enum ReportStatus {
  Reported = 'Reported',
  Verified = 'Verified',
  Dispatched = 'Dispatched',
  Resolved = 'Resolved',
}

export enum Severity {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical',
}

export interface ReportComment {
  id: string;
  author: string;
  role?: string;
  text: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  status: ReportStatus;
  timestamp: string;
  note: string;
}

export interface SanitationReport {
  id: string;
  title: string;
  description: string;
  category: ReportCategory;
  status: ReportStatus;
  severity: Severity;
  district: KarachiDistrict;
  neighborhood: string;
  landmark: string;
  reporterName: string;
  createdAt: string;
  updatedAt: string;
  upvotes: number;
  hasUpvoted?: boolean;
  bookmarked?: boolean;
  assignedCrew?: string;
  assignedVehicle?: string;
  imageUrl?: string;
  imageAlt?: string;
  /** Normalized SVG coordinates kept for backwards compatibility */
  mapX: number;
  mapY: number;
  /** Geographic coordinates for Google Maps */
  lat?: number;
  lng?: number;
  comments: ReportComment[];
  history: StatusHistoryEntry[];
}

export interface CleanupDrive {
  id: string;
  title: string;
  district: KarachiDistrict;
  location: string;
  lat?: number;
  lng?: number;
  date: string;
  time: string;
  organizer: string;
  description: string;
  targetVolunteers: number;
  volunteersCount: number;
  hasJoined?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  suppliesProvided: string[];
}

export enum VolunteerRole {
  TeamLead = 'Team Lead',
  FieldVolunteer = 'Field Volunteer',
  Coordinator = 'Coordinator',
  YouthAmbassador = 'Youth Ambassador',
  EquipmentLead = 'Equipment Lead',
}

export enum VolunteerStatus {
  Active = 'Active',
  Scheduled = 'Scheduled',
  Completed = 'Completed',
}

export interface Volunteer {
  id: string;
  name: string;
  email: string;
  phone: string;
  district: KarachiDistrict;
  neighborhood: string;
  role: VolunteerRole;
  status: VolunteerStatus;
  drivesJoined: number;
  hoursContributed: number;
  bagsCollected: number;
  joinedDate: string;
  assignedDrive: string;
}

export const VOLUNTEER_ROLES: VolunteerRole[] = [
  VolunteerRole.TeamLead,
  VolunteerRole.Coordinator,
  VolunteerRole.FieldVolunteer,
  VolunteerRole.YouthAmbassador,
  VolunteerRole.EquipmentLead,
];

export const DISTRICT_LIST: KarachiDistrict[] = [
  KarachiDistrict.South,
  KarachiDistrict.East,
  KarachiDistrict.Central,
  KarachiDistrict.West,
  KarachiDistrict.Korangi,
  KarachiDistrict.Malir,
  KarachiDistrict.Keamari,
];

export const CATEGORY_LIST: ReportCategory[] = [
  ReportCategory.SolidWaste,
  ReportCategory.OpenManhole,
  ReportCategory.SewerageOverflow,
  ReportCategory.BlockedDrain,
  ReportCategory.IllegalDumping,
  ReportCategory.StreetSweeping,
];

export const STATUS_ORDER: ReportStatus[] = [
  ReportStatus.Reported,
  ReportStatus.Verified,
  ReportStatus.Dispatched,
  ReportStatus.Resolved,
];

export const SEVERITY_LIST: Severity[] = [
  Severity.Low,
  Severity.Medium,
  Severity.High,
  Severity.Critical,
];

export const CREW_TEAMS: string[] = [
  'South Crew A',
  'East Crew B',
  'Central Drain Unit',
  'West Sweep Team',
  'Korangi Ops Unit',
  'Malir Rapid Crew',
  'Keamari Coastal Unit',
];

export const CREW_VEHICLES: string[] = [
  'Compactor Truck',
  'Jetting Machine',
  'Suction Unit',
  'Loader Tractor',
  'Manual Sweep Crew',
  'Manhole Repair Van',
];

export type CleaningStaffStatus = 'On Duty' | 'Dispatched' | 'Off Duty';

export type CleaningStaffShift =
  | 'Morning (06:00–14:00)'
  | 'Afternoon (14:00–22:00)'
  | 'Night (22:00–06:00)';

export interface CleaningStaffMember {
  id: string;
  name: string;
  phone: string;
  role: string;
  crewUnit: string;
  district: KarachiDistrict;
  vehicle: string;
  shift: CleaningStaffShift;
  status: CleaningStaffStatus;
  joinedDate: string;
}

export const CLEANING_STAFF_STATUSES: CleaningStaffStatus[] = [
  'On Duty',
  'Dispatched',
  'Off Duty',
];

export const CLEANING_STAFF_SHIFTS: CleaningStaffShift[] = [
  'Morning (06:00–14:00)',
  'Afternoon (14:00–22:00)',
  'Night (22:00–06:00)',
];

export const CLEANING_STAFF_ROLES: string[] = [
  'Crew Supervisor',
  'Compactor Driver',
  'Jetting Operator',
  'Drain Technician',
  'Sanitation Worker',
  'Sweep Lead',
];
