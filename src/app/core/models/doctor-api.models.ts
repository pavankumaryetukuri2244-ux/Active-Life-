export interface ApiResponse<T = any> {
  status?: 'SUCCESS' | 'ERROR' | string;
  success?: boolean;
  errorCode?: number;
  responseCode?: number;
  message: string;
  data?: T;
  errors?: Record<string, any> | null;
  timestamp?: string;
}

export interface ServiceResult<T = any> {
  success: boolean;
  data?: T;
  message: string;
  errors?: Record<string, any> | null;
  status?: number;
  errorCode?: number;
}

export interface MasterDataOption {
  id: number;
  name?: string;
  categoryName?: string;
  displayName?: string;
  durationMinutes?: number;
  modeCode?: string;
  iconName?: string;
}

export interface MasterDataResponse {
  slotDurations: Array<{ id: number; durationMinutes: number; displayName: string }>;
  consultationModes: Array<{ id: number; modeCode: string; displayName: string; iconName?: string }>;
  specializations: Array<{ id: number; categoryName: string }>;
  departments: Array<{ id: number; categoryName: string }>;
  qualifications: string[];
  registrationCouncils: string[];
  frequencies?: Array<{ id: number; name: string } | string>;
  medicationForms?: Array<{ id: number; name: string } | string>;
  hospitals?: Array<{ id: number; hospitalName: string; location?: string | null }>;
  hospitalTypes?: Array<{ id: number; name?: string; typeName?: string; categoryName?: string; displayName?: string }>;
}

export interface DoctorDocumentItem {
  documentId?: number;
  documentName?: string;
  documentType?: string;
  documentUrl?: string;
  uploadedAt?: string;
}

export interface DoctorRegistrationStep {
  label: string;
  completed: boolean;
}

export interface DoctorProfileData {
  id?: number;
  hospitalId?: number;
  fullName: string;
  mobileNumber: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | string;
  email: string;
  qualification: string;
  specializationId?: number;
  specializationName?: string;
  specialization?: string | { id: number; categoryName: string };
  departmentId?: number | null;
  departmentName?: string;
  department?: { id: number; categoryName: string } | null;
  professionalExperienceDate?: string;
  yearsOfExperience?: number;
  registrationNumber?: string;
  registrationCouncil?: string;
  hospitalName?: string;
  hospitals?: Array<{ id: number; hospitalName: string }>;
  hospitalIds?: number[];
  address?: string;
  pinCode?: string;
  consultationModes?: Array<string | { id: number; modeCode: string; displayName: string }>;
  consultationModeIds?: number[];
  profilePhotoUrl?: string | null;
  documentUrls?: string[] | null;
  documents?: DoctorDocumentItem[];
  registrationStatus?: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'NOT_REGISTERED' | 'REGISTERED' | string;
  registrationStatusLabel?: string;
  isProfileVerified?: boolean;
  isProfileComplete?: boolean;
  rejectionReason?: string | null;
  steps?: DoctorRegistrationStep[];
  allowAdminWeeklySchedule?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SlotConfigInfo {
  doctorId?: number;
  doctorName?: string;
  slotDuration: { id: number; durationMinutes: number; displayName: string } | null;
  consultationFee: number | null;
  isConfigured?: boolean;
  totalSlots?: number;
}

export interface ScheduleTimeObject {
  hour: number;
  minute: number;
}

export interface ScheduleSession {
  startTime: ScheduleTimeObject | string;
  endTime: ScheduleTimeObject | string;
  hospitalId?: number | null;
  hospitalName?: string;
  consultationMode?: string;
}

export interface WeeklyScheduleDay {
  day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY' | string;
  open: boolean;
  sessions: ScheduleSession[];
  totalSlotsAvailable?: number;
}

export interface WeeklyScheduleResponse {
  allowAdminWeeklySchedule?: boolean;
  offlineAppointments?: boolean;
  days: WeeklyScheduleDay[];
  hospitals?: Array<{ id: number; hospitalName: string }>;
  slotConfig?: {
    slotDuration?: { durationMinutes?: number };
    consultationFee?: number;
    isConfigured?: boolean;
  };
}

export interface BlockDateEntry {
  id: number;
  doctorId?: number;
  doctorName?: string;
  type?: 'SINGLE' | 'RANGE' | string;
  startDate: string;
  endDate?: string | null;
  reason?: string;
  note?: string;
}

export interface ConsultationRecord {
  id?: number;
  appointmentId?: number;
  doctorId?: number;
  doctorName?: string;
  patientId?: number;
  patientCode?: string;
  patientName?: string;
  fullName?: string;
  age?: number;
  gender?: string;
  bloodGroup?: string;
  consultationMode?: string;
  consultationLabel?: string;
  scheduleStatus?: string;
  appointmentType?: string;
  mode?: string;
  appointmentTime?: string;
  slotTime?: string;
  appointmentDate?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  durationMinutes?: number;
  slotDurationMinutes?: number;
  status?: string;
  chiefComplaint?: string;
  symptoms?: string;
  diagnosisNotes?: string;
  allergies?: string[];
  chronicConditions?: string[];
  vitals?: Record<string, any>;
  documents?: Array<{ name?: string; url?: string; fileUrl?: string }>;
}

export interface DoctorDashboardResponse {
  todayAppointments: number;
  patientsToday: number;
  pendingAppointments: number;
  completedAppointments: number;
  appointmentLoad: 'LOW' | 'MEDIUM' | 'FULL' | string;
  completed: ConsultationRecord[];
  upcoming: ConsultationRecord[];
}

export interface PrescriptionMedicineInput {
  medicineName: string;
  frequency?: string;
  dosage?: string;
  durationDays?: number;
  medicationForm?: string;
}

export interface PrescriptionFileItem {
  fileName: string;
  dataUrl: string;
}

export interface PrescriptionSubmissionPayload {
  appointmentId: number;
  doctorId?: number;
  medicines: PrescriptionMedicineInput[];
  uploadDocuments?: Array<PrescriptionFileItem | string>;
  category?: string;
  reportName?: string;
  hospitalName?: string;
  description?: string;
}

export interface HospitalPatientProfile {
  fullName?: string;
  dateOfBirth?: string;
  age?: number;
  gender?: string;
  address?: string;
  email?: string;
  bloodGroup?: string;
  heightCm?: number;
  weightKg?: number;
  profilePhotoUrl?: string | null;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactNumber?: string;
  hasAllergies?: boolean;
  allergies?: string[];
  hasMedicalConditions?: boolean;
  medicalConditions?: string[];
}

export interface HospitalMedicalRecord {
  recordId?: number;
  reportName?: string;
  recordType?: string;
  categoryName?: string;
  hospitalName?: string;
  doctorName?: string;
  recordDate?: string;
  description?: string;
  medicines?: any[];
  files?: any[];
}

export interface PatientDirectoryItem {
  id?: number;
  patientId?: number;
  userId?: number;
  memberId?: number;
  patientCode?: string;
  fullName?: string;
  name?: string;
  patientName?: string;
  patientFullName?: string;
  userName?: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  gender?: string;
  bloodGroup?: string;
  mobileNumber?: string;
  phone?: string;
  email?: string;
  lastVisit?: string;
  lastVisitDate?: string;
  totalVisits?: number;
  recordCount?: number;
  queueGroup?: 'TODAY' | 'SCHEDULED' | 'COMPLETED' | string;
  appointmentId?: number;
  doctorId?: number;
  doctorName?: string;
  appointmentDate?: string;
  appointmentTime?: string;
  appointmentStatus?: string;
  profile?: HospitalPatientProfile;
  conditions?: string[] | string;
  chronicConditions?: string[] | string;
  medicalConditions?: string[] | string;
  allergies?: string[] | string;
  consultations?: any[];
  visits?: any[];
  records?: any[];
  medicalRecords?: HospitalMedicalRecord[];
  consultationHistory?: any[];
  history?: any[];
  visitHistory?: any[];
  appointments?: any[];
  prescriptions?: any[];
  reports?: any[];
  documents?: any[];
  [key: string]: any;
}

export const FALLBACK_DOCTOR_AUTH_TOKEN =
  'eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJzdWtfSDBrVkFhSFpyMDNGOHZaN0VRQ3NHM1o2ZUdaNHpadjkwckxsSTd3In0.eyJleHAiOjE3OTU5MzE4NjUsImlhdCI6MTc5NTg4ODY2NSwianRpIjoiMzAwYzU5MjMtZDAzYi00MjdhLWJiZjMtMzkxODQ1MTk3MmRjIiwiaXNzIjoiaHR0cHM6Ly9hdXRoLmFjdGl2ZWxpZmVkZXZlbG9wZXIuY29tL3JlYWxtcy9hY3RpdmVsaWZlLXByb2QiLCJhdWQiOiJhY2NvdW50Iiwic3ViIjoiMmRkZmM3ZGUtYTE1OS00ZjVjLWEzMGMtNWMxOTY2MDVmZmUwIiwidHlwIjoiQmVhcmVyIiwiYXpwIjoiYWN0aXZlbGlmZS1wcm9kIiwic2lkIjoiZmZjYzI4YTAtYmVjOS00MzgzLWI3OTMtZmU1ZWUxNmM3NTVhIiwiYWNyIjoiMSIsImFsbG93ZWQtb3JpZ2lucyI6WyIqIl0sInJlYWxtX2FjY2VzcyI6eyJyb2xlcyI6WyJvZmZsaW5lX2FjY2VzcyIsInVtYV9hdXRob3JpemF0aW9uIiwiZGVmYXVsdC1yb2xlcy1hY3RpdmVsaWZlLXByb2QiLCJET0NUT1IiXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6ImVtYWlsIHByb2ZpbGUiLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwicHJlZmVycmVkX3VzZXJuYW1lIjoiOTE5ODc2NTQzMjEwX2RvY3RvciJ9.cftaXgHooaMLS2wQeyk9geS-jid_YNxOt-kkhv1pdt9AJkUvwswjbYzXl8z8_sxUx47pW4py3uuzlVUH3yv6j5OS0fP6leuY7IYxs-6jlFpki8VwQQ2CvYHVZs1Dyli8kJfQfWLE6nJEQnBSMEv4y93dF-k0bxDThAEawClDvCfQA8nnwVj0nhz0HuKOTKiHG4aQlypF4EvlT_fE2WhhrkASBRF6albl8HFH1VPaTOI8FGpKs8r9CE1zhZkSoVEyX7pgBRqUWlr_jis2qqw3Cmj6YWGx1zXaVP0RtoNVTtQilDA227oXzIXL2_B2Qce3NpL5iPSniC0ttJ0Rp6p9QQ';
