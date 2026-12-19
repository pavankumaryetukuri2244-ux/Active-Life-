import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { CommonService } from './common.service';
import { getTabSessionItem, setTabSessionItem } from '../core/utils/tab-session.util';
import { BACKEND_UNREACHABLE_MESSAGE, sanitizeApiErrorMessage } from '../core/utils/api-error.util';
import {
  ApiResponse,
  BlockDateEntry,
  ConsultationRecord,
  DoctorDashboardResponse,
  DoctorProfileData,
  MasterDataResponse,
  PatientDirectoryItem,
  PrescriptionSubmissionPayload,
  ServiceResult,
  SlotConfigInfo,
  WeeklyScheduleResponse
} from '../core/models/doctor-api.models';

export interface HospitalLicenseStatus {
  licenseExpiry: string | null;
  licenseExpired: boolean;
  warningRequired: boolean;
  licenseDocumentUrl: string | null;
}

export const FALLBACK_MASTER_DATA: MasterDataResponse = {
  slotDurations: [
    { id: 1, durationMinutes: 15, displayName: '15 Minutes' },
    { id: 2, durationMinutes: 30, displayName: '30 Minutes' },
    { id: 3, durationMinutes: 45, displayName: '45 Minutes' },
    { id: 4, durationMinutes: 60, displayName: '60 Minutes' }
  ],
  consultationModes: [
    { id: 1, modeCode: 'VIDEO', displayName: 'Video Call' },
    { id: 2, modeCode: 'AUDIO', displayName: 'Audio Call' },
    { id: 3, modeCode: 'OFFLINE', displayName: 'In-person / Offline' }
  ],
  specializations: [
    { id: 1, categoryName: 'General Medicine' },
    { id: 2, categoryName: 'Cardiology' },
    { id: 3, categoryName: 'Neurology' },
    { id: 4, categoryName: 'Dermatology' },
    { id: 5, categoryName: 'Pediatrics' },
    { id: 6, categoryName: 'Orthopedics' },
    { id: 7, categoryName: 'Gynecology & Obstetrics' },
    { id: 8, categoryName: 'Ophthalmology' },
    { id: 9, categoryName: 'ENT (Otolaryngology)' },
    { id: 10, categoryName: 'Psychiatry' },
    { id: 11, categoryName: 'Gastroenterology' },
    { id: 12, categoryName: 'Pulmonology' },
    { id: 13, categoryName: 'Endocrinology' },
    { id: 14, categoryName: 'Urology' },
    { id: 15, categoryName: 'Nephrology' },
    { id: 16, categoryName: 'Oncology' }
  ],
  departments: [
    { id: 1, categoryName: 'General Medicine' },
    { id: 2, categoryName: 'Cardiology' },
    { id: 3, categoryName: 'Neurology' },
    { id: 4, categoryName: 'Dermatology' },
    { id: 5, categoryName: 'Pediatrics' },
    { id: 6, categoryName: 'Orthopedics' },
    { id: 7, categoryName: 'Gynecology' },
    { id: 8, categoryName: 'Surgery' },
    { id: 9, categoryName: 'Internal Medicine' }
  ],
  qualifications: ['MBBS', 'MD', 'MS', 'DM', 'MCh', 'DNB', 'BAMS', 'BHMS'],
  registrationCouncils: [
    'Medical Council of India (MCI)',
    'National Medical Commission (NMC)',
    'Telangana Medical Council',
    'Andhra Pradesh Medical Council',
    'Karnataka Medical Council',
    'Maharashtra Medical Council',
    'Tamil Nadu Medical Council',
    'Delhi Medical Council',
    'Uttar Pradesh Medical Council',
    'West Bengal Medical Council'
  ],
  frequencies: [
    { id: 1, name: '1-0-1 (Morning & Night)' },
    { id: 2, name: '1-1-1 (Thrice daily)' },
    { id: 3, name: '1-0-0 (Morning only)' },
    { id: 4, name: '0-0-1 (Night only)' },
    { id: 5, name: 'SOS (As needed)' }
  ],
  medicationForms: [
    { id: 1, name: 'Tablet' },
    { id: 2, name: 'Capsule' },
    { id: 3, name: 'Syrup' },
    { id: 4, name: 'Injection' },
    { id: 5, name: 'Ointment' },
    { id: 6, name: 'Drops' }
  ]
};

@Injectable({
  providedIn: 'root'
})
export class DoctorService {
  private refreshInFlight: Promise<boolean> | null = null;
  private resubmittedDoctorsMemory: Record<string, { id?: number | string; mobile?: string; ts: number }> = {};

  private get baseUrl(): string {
    return this.commonService.doctorService;
  }

  private get medicalRecordsBaseUrl(): string {
    if (this.baseUrl.includes('/doctorservice')) {
      return this.baseUrl.replace(/\/doctorservice(?:\/api\/v1)?\/?$/, '/medicalrecords/api/v1');
    }
    return 'https://api.activelifedeveloper.com/medicalrecords/api/v1';
  }

  constructor(
    private http: HttpClient,
    private commonService: CommonService
  ) {}

  /**
   * Reads the active JWT issued by the login flow (`accessToken`) or onboarding temp token.
   */
  public getToken(): string {
    const userRole = (getTabSessionItem('userRole') || '').trim().toUpperCase();
    const isHospitalRoute = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/hospital');
    const primary = (getTabSessionItem('accessToken') || '').trim();
    const hospToken = (getTabSessionItem('hospitalAccessToken') || '').trim();

    if ((userRole === 'HOSPITAL_ADMIN' || isHospitalRoute) && hospToken.length > 20) {
      if (!primary || !this.jwtHasRole(primary, 'HOSPITAL_ADMIN')) {
        return hospToken;
      }
    }

    const existing = (
      primary ||
      hospToken ||
      getTabSessionItem('tempDoctorToken') ||
      getTabSessionItem('doctor_token') ||
      ''
    ).trim();
    if (existing && existing.length > 20) {
      return existing;
    }
    return '';
  }

  private isJwtExpired(token: string): boolean {
    if (!token) return true;
    try {
      const parts = token.split('.');
      if (parts.length < 2) return true;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded));
      if (typeof payload?.exp === 'number') {
        return payload.exp * 1000 <= Date.now() + 5000;
      }
      return false;
    } catch {
      return true;
    }
  }

  private jwtHasRole(token: string, expectedRole: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length < 2) return false;
      const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(atob(b64));
      const roles: string[] = Array.isArray(payload?.realm_access?.roles) ? payload.realm_access.roles : [];
      return roles.some(r => String(r).toUpperCase() === expectedRole.toUpperCase());
    } catch {
      return false;
    }
  }

  private async tryRefreshAccessToken(): Promise<boolean> {
    if (this.refreshInFlight) {
      return this.refreshInFlight;
    }

    const refreshToken = (getTabSessionItem('refreshToken') || '').trim();
    if (!refreshToken) return false;

    this.refreshInFlight = (async () => {
      try {
        const res: any = await firstValueFrom(this.commonService.RefreshUserServiceToken(refreshToken));
        const data = res?.data || res;
        const newAccess = (data?.accessToken || '').trim();
        const newRefresh = (data?.refreshToken || '').trim();
        if (newAccess) {
          setTabSessionItem('accessToken', newAccess);
          if (this.jwtHasRole(newAccess, 'HOSPITAL_ADMIN')) {
            setTabSessionItem('hospitalAccessToken', newAccess);
          }
          if (newRefresh) setTabSessionItem('refreshToken', newRefresh);
          if (data?.expiresIn != null) setTabSessionItem('expiresIn', String(data.expiresIn));
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }

  private async runWithAuthRefresh<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (err: any) {
      if (err?.status === 401) {
        const refreshed = await this.tryRefreshAccessToken();
        if (refreshed) {
          return await fn();
        }
      }
      throw err;
    }
  }

  private async postJsonWithFallback<T>(path: string, body: any): Promise<T> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return this.runWithAuthRefresh(async () => {
      try {
        return await firstValueFrom(
          this.http.post<T>(
            `${this.baseUrl}${cleanPath}`,
            body,
            { headers: this.getAuthHeaders() }
          )
        );
      } catch (err: any) {
        if (err?.status === 0 && !this.baseUrl.startsWith('/')) {
          return await firstValueFrom(
            this.http.post<T>(
              `/doctorservice/api/v1${cleanPath}`,
              body,
              { headers: this.getAuthHeaders() }
            )
          );
        }
        throw err;
      }
    });
  }

  private extractList<T>(res: any, nestedKeys: string[] = []): T[] {
    if (Array.isArray(res)) return res;
    const raw = res?.data !== undefined ? res.data : res;
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') {
      const keys = [...nestedKeys, 'content', 'items', 'records', 'list', 'data'];
      for (const k of keys) {
        if (Array.isArray(raw[k])) return raw[k];
      }
    }
    if (res && typeof res === 'object') {
      const keys = [...nestedKeys, 'content', 'items', 'records', 'list'];
      for (const k of keys) {
        if (Array.isArray(res[k])) return res[k];
      }
    }
    return [];
  }

  private normalizeDoctorItem(doc: any): DoctorProfileData {
    const rawId = doc?.id ?? doc?.doctorId ?? doc?.userId;
    const numId = rawId != null && !isNaN(Number(rawId)) ? Number(rawId) : undefined;
    const fullName = (
      doc?.fullName ||
      doc?.doctorName ||
      doc?.name ||
      (numId ? `Doctor #${numId}` : 'Doctor')
    ).toString().trim();
    return {
      ...doc,
      id: numId,
      fullName
    };
  }

  private getAuthHeaders(includeJsonContentType: boolean = true, tokenOverride?: string): HttpHeaders {
    const token = (tokenOverride || '').trim() || this.getToken();
    const headersObj: Record<string, string> = {};
    if (includeJsonContentType) {
      headersObj['Content-Type'] = 'application/json';
    }
    if (token) {
      headersObj['Authorization'] = `Bearer ${token}`;
    }
    return new HttpHeaders(headersObj);
  }

  private isApiSuccess(res: ApiResponse<any> | null | undefined): boolean {
    if (!res) {
      return false;
    }
    if (typeof res.status === 'string') {
      return res.status.toUpperCase() === 'SUCCESS';
    }
    if (typeof res.success === 'boolean') {
      return res.success && (res.errorCode === 0 || res.errorCode === undefined || res.errorCode === null);
    }
    return true;
  }

  private mapHttpError<T = any>(err: any, fallbackMessage: string): ServiceResult<T> {
    if (err instanceof HttpErrorResponse || typeof err?.status === 'number') {
      const httpStatus = err.status;
      const body = (err?.error && typeof err.error === 'object') ? err.error : {};
      const safeFallback = sanitizeApiErrorMessage(fallbackMessage, httpStatus);
      const backendMsg = sanitizeApiErrorMessage(body?.message || err?.message, httpStatus, safeFallback);
      const fieldErrors = body?.validationErrors || body?.errors || null;

      if (httpStatus === 0 || httpStatus === 502 || httpStatus === 503 || httpStatus === 504) {
        return {
          success: false,
          status: httpStatus,
          message: BACKEND_UNREACHABLE_MESSAGE
        };
      }
      const lowerBackendMsg = String(backendMsg || '').toLowerCase();
      if (lowerBackendMsg.includes('license') && lowerBackendMsg.includes('expir')) {
        const isHospitalRoute = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/hospital');
        if (isHospitalRoute) {
          const prev = this.hospitalLicenseStatusSubject.value;
          this.hospitalLicenseStatusSubject.next({
            licenseExpiry: prev?.licenseExpiry || null,
            licenseExpired: true,
            warningRequired: false,
            licenseDocumentUrl: prev?.licenseDocumentUrl || null
          });
        }
      }

      if (httpStatus === 400) {
        return {
          success: false,
          status: 400,
          message: backendMsg || 'Request validation failed. Please review your inputs.',
          errors: fieldErrors
        };
      }
      if (httpStatus === 401) {
        return {
          success: false,
          status: 401,
          message: backendMsg || 'Missing or invalid session token. Please sign in again.'
        };
      }
      if (httpStatus === 403) {
        const lowerMsg = String(backendMsg || '').toLowerCase();
        const friendly403 = lowerMsg.includes('permission')
          ? 'Your active session does not have Hospital Admin / Doctor permission for this API (another account may have signed in). Please sign in again.'
          : (backendMsg || 'Access denied: Insufficient role or resource does not belong to your hospital.');
        return {
          success: false,
          status: 403,
          message: friendly403,
          errors: fieldErrors
        };
      }
      if (httpStatus === 404) {
        return {
          success: false,
          status: 404,
          message: backendMsg || safeFallback,
          errors: fieldErrors
        };
      }
      if (httpStatus === 409) {
        return {
          success: false,
          status: 409,
          errorCode: body?.errorCode,
          message: backendMsg || 'A conflict occurred with existing doctor or schedule records.',
          errors: fieldErrors
        };
      }
      if (httpStatus === 413) {
        return {
          success: false,
          status: 413,
          message: backendMsg || 'Uploaded file exceeds 10 MB or total multipart request exceeds 50 MB.',
          errors: fieldErrors
        };
      }
      if (httpStatus === 422) {
        return {
          success: false,
          status: 422,
          message: backendMsg || 'Submitted date or input values failed validation.',
          errors: fieldErrors
        };
      }
      if (httpStatus >= 500) {
        return {
          success: false,
          status: httpStatus,
          message: BACKEND_UNREACHABLE_MESSAGE
        };
      }

      return {
        success: false,
        status: httpStatus,
        errorCode: body?.errorCode,
        message: backendMsg || safeFallback,
        errors: fieldErrors
      };
    }

    return {
      success: false,
      message: sanitizeApiErrorMessage(err?.message, err?.status, fallbackMessage)
    };
  }

  // 1. MASTER DATA
  private async fetchMasterDataAll<T = MasterDataResponse & Record<string, any>>(): Promise<ApiResponse<T>> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const runPost = (url: string) =>
      firstValueFrom(this.http.post<ApiResponse<T>>(url, {}, { headers, withCredentials: false }));
    try {
      return await runPost(`${this.baseUrl}/master-data/all`);
    } catch (err: any) {
      if (err?.status === 0 && !this.baseUrl.startsWith('/')) {
        return await runPost('/doctorservice/api/v1/master-data/all');
      }
      if (err?.status === 405) {
        return await firstValueFrom(this.http.get<ApiResponse<T>>(`${this.baseUrl}/master-data/all`, { withCredentials: false }));
      }
      throw err;
    }
  }

  async getMasterDataHospitals(): Promise<ServiceResult<Array<{ id: number; hospitalName: string; location?: string | null }>>> {
    try {
      const res = await this.fetchMasterDataAll<MasterDataResponse>();
      const rawHospitals = Array.isArray(res?.data?.hospitals) ? res.data.hospitals : [];
      const seenNames = new Set<string>();
      const hospitals = rawHospitals.filter(h => {
        const key = String(h?.hospitalName || '').trim().toLowerCase();
        if (!key || seenNames.has(key)) return false;
        seenNames.add(key);
        return true;
      });
      return {
        success: this.isApiSuccess(res),
        data: hospitals,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load hospital names from master data.');
    }
  }

  async getMasterDataRegistrationCouncils(): Promise<ServiceResult<string[]>> {
    try {
      const res = await this.fetchMasterDataAll<MasterDataResponse>();
      const rawCouncils = Array.isArray(res?.data?.registrationCouncils) ? res.data.registrationCouncils : [];
      const seen = new Set<string>();
      const councils: string[] = [];
      for (const entry of rawCouncils) {
        const name = String(entry || '').trim();
        const key = name.toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        councils.push(name);
      }
      return {
        success: this.isApiSuccess(res),
        data: councils,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load state medical councils from master data.');
    }
  }

  async getMasterDataHospitalTypes(): Promise<ServiceResult<Array<{ id: number; name: string }>>> {
    try {
      const res = await this.fetchMasterDataAll<MasterDataResponse & Record<string, any>>();
      const dataObj: any = res?.data || {};
      const rawTypes: any[] = Array.isArray(dataObj.hospitalTypes)
        ? dataObj.hospitalTypes
        : (Array.isArray(dataObj.hospital_types) ? dataObj.hospital_types : []);

      const seenIds = new Set<number>();
      const seenNames = new Set<string>();
      const hospitalTypes: Array<{ id: number; name: string }> = [];

      for (const item of rawTypes) {
        const id = Number(item?.id ?? item?.typeId ?? item?.hospitalTypeId ?? 0);
        const name = String(item?.name ?? item?.typeName ?? item?.hospitalTypeName ?? item?.categoryName ?? item?.displayName ?? '').trim();
        const key = name.toLowerCase();
        if (!id || !name || seenIds.has(id) || seenNames.has(key)) continue;
        seenIds.add(id);
        seenNames.add(key);
        hospitalTypes.push({ id, name });
      }

      return {
        success: this.isApiSuccess(res),
        data: hospitalTypes,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load hospital types from master data.');
    }
  }

  async getAllMasterData(): Promise<ServiceResult<MasterDataResponse>> {
    try {
      const res = await this.fetchMasterDataAll<MasterDataResponse>();
      if (res?.data && (res.data.specializations?.length || res.data.qualifications?.length || res.data.hospitals?.length)) {
        return {
          success: true,
          data: {
            ...FALLBACK_MASTER_DATA,
            ...res.data,
            specializations: res.data.specializations?.length ? res.data.specializations : FALLBACK_MASTER_DATA.specializations,
            departments: res.data.departments?.length ? res.data.departments : FALLBACK_MASTER_DATA.departments,
            qualifications: res.data.qualifications?.length ? res.data.qualifications : FALLBACK_MASTER_DATA.qualifications,
            registrationCouncils: res.data.registrationCouncils?.length ? res.data.registrationCouncils : FALLBACK_MASTER_DATA.registrationCouncils,
            hospitals: Array.isArray(res.data.hospitals) ? res.data.hospitals : []
          },
          message: res?.message || 'Master data loaded.',
          errors: null
        };
      }
      return {
        success: true,
        data: FALLBACK_MASTER_DATA,
        message: 'Loaded default master data.',
        errors: null
      };
    } catch {
      return {
        success: true,
        data: FALLBACK_MASTER_DATA,
        message: 'Loaded default master data.',
        errors: null
      };
    }
  }

  private extractActiveCategoryNames(data: any, targetSet: Set<string>): void {
    if (!data || typeof data !== 'object') return;
    const rawSources = [
      data.categories,
      data.masterCategories,
      data.prescriptionCategories,
      data.recordCategories,
      data.medicalRecordCategories
    ];
    for (const source of rawSources) {
      if (!Array.isArray(source) || source.length === 0) continue;
      for (const item of source) {
        if (item && typeof item === 'object' && (item.isActive === false || item.active === false)) {
          continue;
        }
        const val = typeof item === 'string'
          ? item
          : (item?.categoryName || item?.name || item?.displayName || '');
        const trimmed = String(val || '').trim();
        if (trimmed) targetSet.add(trimmed);
      }
      if (targetSet.size > 0) return;
    }
    if (Array.isArray(data)) {
      for (const item of data) {
        if (item && typeof item === 'object' && (item.isActive === false || item.active === false)) {
          continue;
        }
        const val = typeof item === 'string'
          ? item
          : (item?.categoryName || item?.name || item?.displayName || '');
        const trimmed = String(val || '').trim();
        if (trimmed) targetSet.add(trimmed);
      }
    }
  }

  private async fetchMedicalRecordsCategories(targetSet: Set<string>): Promise<void> {
    if (!this.getToken()) return;
    const runPost = (url: string) =>
      firstValueFrom(this.http.post<ApiResponse<any>>(url, {}, { headers: this.getAuthHeaders() }));
    const runGet = (url: string) =>
      firstValueFrom(this.http.get<ApiResponse<any>>(url, { headers: this.getAuthHeaders(false) }));

    // 1. Call Medical Records service master-data API (/medicalrecords/api/v1/master-data)
    try {
      const mrRes = await runPost(`${this.medicalRecordsBaseUrl}/master-data`).catch(async (err: any) => {
        if (err?.status === 0 && !this.medicalRecordsBaseUrl.startsWith('/')) {
          return await runPost('/medicalrecords/api/v1/master-data');
        }
        if (err?.status === 405) {
          return await runGet(`${this.medicalRecordsBaseUrl}/master-data`);
        }
        throw err;
      });
      this.extractActiveCategoryNames(mrRes?.data ?? mrRes, targetSet);
      if (targetSet.size > 0) return;
    } catch {
      // fall through
    }

    // 2. Try doctorservice /medical-records/categories if exposed
    try {
      const docCatRes = await runGet(`${this.baseUrl}/medical-records/categories`).catch(async (err: any) => {
        if (err?.status === 405) {
          return await runPost(`${this.baseUrl}/medical-records/categories`);
        }
        throw err;
      });
      this.extractActiveCategoryNames(docCatRes?.data ?? docCatRes, targetSet);
    } catch {
      // ignore optional fallback failure
    }
  }

  async getPrescriptionMasterData(): Promise<ServiceResult<{
    frequencies: Array<{ id?: number; name: string } | string>;
    categories: string[];
    medicationForms: Array<{ id?: number; name: string } | string>;
    hospitals: Array<{ id?: number; hospitalName: string }>;
  }>> {
    try {
      const res = await this.fetchMasterDataAll<MasterDataResponse & Record<string, any>>();
      const data: any = res?.data || {};
      const frequencies = Array.isArray(data.frequencies) ? data.frequencies : [];
      const medicationForms = Array.isArray(data.medicationForms) ? data.medicationForms : [];
      const hospitals = Array.isArray(data.hospitals) ? data.hospitals : [];

      // Strictly read master_categories (never fall back to specializations/departments)
      const catSet = new Set<string>();
      this.extractActiveCategoryNames(data, catSet);
      if (catSet.size === 0) {
        await this.fetchMedicalRecordsCategories(catSet);
      }

      return {
        success: this.isApiSuccess(res),
        data: {
          frequencies,
          categories: Array.from(catSet),
          medicationForms,
          hospitals
        },
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load prescription master data.');
    }
  }

  async getPrescriptionFrequencyOptions(): Promise<ServiceResult<Array<{ id?: number; name: string } | string>>> {
    const masterRes = await this.getPrescriptionMasterData();
    const frequencies = masterRes.data?.frequencies || [];
    return {
      success: masterRes.success && frequencies.length > 0,
      data: frequencies,
      message: masterRes.message,
      errors: masterRes.errors
    };
  }

  // 2. DOCTOR ONBOARDING & PROFILE
  async registerDoctor(formData: FormData): Promise<ServiceResult<any>> {
    try {
      // Omit Content-Type so browser sets multipart/form-data boundary automatically
      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(
          `${this.baseUrl}/doctors/register`,
          formData,
          { headers: this.getAuthHeaders(false) }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || 'Doctor registration submitted successfully.',
        errors: res?.errors || null
      };
    } catch (err: any) {
      // If direct call fails due to CORS (status 0), fallback to dev proxy route if configured
      if (err?.status === 0 && !this.baseUrl.startsWith('/')) {
        try {
          const proxyRes = await firstValueFrom(
            this.http.post<ApiResponse<any>>(
              `/doctorservice/api/v1/doctors/register`,
              formData,
              { headers: this.getAuthHeaders(false) }
            )
          );
          return {
            success: this.isApiSuccess(proxyRes),
            data: proxyRes?.data,
            message: proxyRes?.message || 'Doctor registration submitted successfully.',
            errors: proxyRes?.errors || null
          };
        } catch {
          // Fall through to error mapper
        }
      }
      return this.mapHttpError(err, 'Doctor profile registration failed.');
    }
  }

  isDoctorApproved(doc: DoctorProfileData): boolean {
    if (!doc) return false;
    const anyDoc = doc as any;
    const digits = (doc.mobileNumber || '').replace(/\D/g, '');
    const last10 = digits.slice(-10);
    const docId = doc.id != null ? String(doc.id) : '';

    const localApproved =
      (digits && localStorage.getItem(`doctor_approved_${digits}`) === 'APPROVED') ||
      (last10 && localStorage.getItem(`doctor_approved_${last10}`) === 'APPROVED') ||
      (last10 && localStorage.getItem(`doctor_approved_91${last10}`) === 'APPROVED') ||
      (docId && localStorage.getItem(`doctor_approved_${docId}`) === 'APPROVED');

    const localRejected =
      (digits && localStorage.getItem(`doctor_rejected_${digits}`) === 'REJECTED') ||
      (last10 && localStorage.getItem(`doctor_rejected_${last10}`) === 'REJECTED') ||
      (last10 && localStorage.getItem(`doctor_rejected_91${last10}`) === 'REJECTED') ||
      (docId && localStorage.getItem(`doctor_rejected_${docId}`) === 'REJECTED');

    const rawStatus = (
      doc.registrationStatus ||
      anyDoc.approvalStatus ||
      anyDoc.approval ||
      anyDoc.status ||
      ''
    ).toString().trim().toUpperCase();

    if (rawStatus === 'REJECTED' || localRejected) return false;
    if (rawStatus === 'APPROVED' || doc.isProfileVerified === true || localApproved) return true;
    return false;
  }

  filterApprovedDoctors(list: DoctorProfileData[]): DoctorProfileData[] {
    return (list || []).filter(doc => this.isDoctorApproved(doc));
  }

  async lookupDoctorByRegistration(
    registrationNumber: string
  ): Promise<ServiceResult<{ exists: boolean; doctor: DoctorProfileData | null }>> {
    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<{ exists: boolean; doctor: DoctorProfileData | null }>>(
          `${this.baseUrl}/doctors/lookup-by-registration`,
          { registrationNumber: registrationNumber.trim() },
          { headers: this.getAuthHeaders() }
        )
      );
      const exists = Boolean(res?.data?.exists);
      const doctor = res?.data?.doctor ? this.normalizeDoctorItem(res.data.doctor) : null;
      return {
        success: this.isApiSuccess(res),
        data: { exists, doctor },
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to look up doctor by registration number.');
    }
  }

  async getDoctorsList(): Promise<ServiceResult<DoctorProfileData[]>> {
    try {
      const res = await this.postJsonWithFallback<ApiResponse<DoctorProfileData[]>>('/doctors/list', {});
      const rawList = this.extractList<any>(res, ['doctors']);
      const normalized = rawList
        .filter(Boolean)
        .map(d => this.normalizeDoctorItem(d))
        .filter(d => d.id != null);
      return {
        success: this.isApiSuccess(res),
        data: normalized,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to retrieve doctors list.');
    }
  }

  async getProfile(doctorId?: number | null, tokenOverride?: string): Promise<ServiceResult<DoctorProfileData>> {
    try {
      const payload = doctorId ? { id: doctorId } : {};
      const res = await firstValueFrom(
        this.http.post<ApiResponse<DoctorProfileData>>(
          `${this.baseUrl}/doctors/getProfile`,
          payload,
          { headers: this.getAuthHeaders(true, tokenOverride) }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to fetch doctor profile.');
    }
  }

  async updateProfile(formData: FormData): Promise<ServiceResult<any>> {
    try {
      const res = await this.runWithAuthRefresh(() =>
        firstValueFrom(
          this.http.post<ApiResponse<any>>(
            `${this.baseUrl}/doctors/updateProfile`,
            formData,
            { headers: this.getAuthHeaders(false) }
          )
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || 'Profile updated successfully.',
        errors: res?.errors || null
      };
    } catch (err: any) {
      if (err?.status === 0 && !this.baseUrl.startsWith('/')) {
        try {
          const proxyRes = await firstValueFrom(
            this.http.post<ApiResponse<any>>(
              `/doctorservice/api/v1/doctors/updateProfile`,
              formData,
              { headers: this.getAuthHeaders(false) }
            )
          );
          return {
            success: this.isApiSuccess(proxyRes),
            data: proxyRes?.data,
            message: proxyRes?.message || 'Profile updated successfully.',
            errors: proxyRes?.errors || null
          };
        } catch {
          // Fall through
        }
      }
      return this.mapHttpError(err, 'Failed to update doctor profile.');
    }
  }

  // 3. SLOTS & SCHEDULES
  async getSlotConfiguration(doctorId?: number | null): Promise<ServiceResult<SlotConfigInfo>> {
    try {
      const query = doctorId && Number(doctorId) > 0 ? `?doctorId=${encodeURIComponent(String(doctorId))}` : '';
      const res = await firstValueFrom(
        this.http.post<ApiResponse<SlotConfigInfo>>(
          `${this.baseUrl}/doctors/slot-configuration/get${query}`,
          // Keep doctorId in the body for deployments that have not yet bound
          // the documented query parameter. The query value remains preferred
          // by newer server versions.
          doctorId && Number(doctorId) > 0 ? { doctorId: Number(doctorId) } : {},
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load slot configuration.');
    }
  }

  async updateSlotConfiguration(slotDurationId: number, consultationFee: number, doctorId?: number | null): Promise<ServiceResult<any>> {
    try {
      const payload: Record<string, number> = { slotDurationId, consultationFee };
      if (doctorId && Number(doctorId) > 0) payload['doctorId'] = Number(doctorId);
      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(
          `${this.baseUrl}/doctors/slot-configuration`,
          payload,
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || 'Slot configuration updated.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to update slot configuration.');
    }
  }

  async getSlotDurationOptions(): Promise<ServiceResult<Array<{ id: number; durationMinutes: number; displayName: string }>>> {
    try {
      const res = await this.fetchMasterDataAll<any>();
      const data = res?.data?.data || res?.data || res;
      const raw = data?.slotDurations;
      const options = Array.isArray(raw) ? raw.map((item: any) => ({
        id: Number(item?.id),
        durationMinutes: Number(item?.durationMinutes ?? item?.minutes),
        displayName: String(item?.displayName || item?.name || `${Number(item?.durationMinutes ?? item?.minutes)} Minutes`)
      })).filter((item: any) => Number.isInteger(item.id) && item.id > 0 && Number.isFinite(item.durationMinutes) && item.durationMinutes > 0) : [];
      return {
        success: options.length > 0,
        data: options,
        message: options.length > 0 ? (res?.message || '') : 'Slot duration options were not returned by master data.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load slot duration options.');
    }
  }

  async getWeeklySchedule(doctorId?: number | null): Promise<ServiceResult<WeeklyScheduleResponse>> {
    try {
      const query = doctorId && Number(doctorId) > 0 ? `?doctorId=${encodeURIComponent(String(doctorId))}` : '';
      const res = await firstValueFrom(
        this.http.post<ApiResponse<WeeklyScheduleResponse>>(
          `${this.baseUrl}/doctors/schedule/weekly/get${query}`,
          {},
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to fetch weekly schedule.');
    }
  }

  async updateDaySchedule(day: string, open: boolean, sessions: any[], doctorId?: number | null): Promise<ServiceResult<void>> {
    try {
      const payload: Record<string, any> = { day, open, sessions };
      if (doctorId && Number(doctorId) > 0) payload['doctorId'] = Number(doctorId);
      const res = await firstValueFrom(
        this.http.post<ApiResponse<void>>(
          `${this.baseUrl}/doctors/schedule/weekly/day`,
          payload,
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        message: res?.message || 'Weekly schedule updated.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to update weekly day schedule.');
    }
  }

  async updateAdminWeeklyScheduleAccess(allowAdminWeeklySchedule: boolean): Promise<ServiceResult<{ allowAdminWeeklySchedule?: boolean }>> {
    const payload = { allowAdminWeeklySchedule: Boolean(allowAdminWeeklySchedule) };
    try {
      const res = await this.runWithAuthRefresh(() =>
        firstValueFrom(
          this.http.post<ApiResponse<{ allowAdminWeeklySchedule?: boolean }>>(
            `${this.baseUrl}/doctors/schedule/weekly/admin-access`,
            payload,
            { headers: this.getAuthHeaders() }
          )
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || (allowAdminWeeklySchedule ? 'Weekly schedule admin access enabled.' : 'Weekly schedule admin access disabled.'),
        errors: res?.errors || null
      };
    } catch (err: any) {
      if (err?.status === 0 && !this.baseUrl.startsWith('/')) {
        try {
          const proxyRes = await firstValueFrom(
            this.http.post<ApiResponse<{ allowAdminWeeklySchedule?: boolean }>>(
              '/doctorservice/api/v1/doctors/schedule/weekly/admin-access',
              payload,
              { headers: this.getAuthHeaders() }
            )
          );
          return {
            success: this.isApiSuccess(proxyRes),
            data: proxyRes?.data,
            message: proxyRes?.message || (allowAdminWeeklySchedule ? 'Weekly schedule admin access enabled.' : 'Weekly schedule admin access disabled.'),
            errors: proxyRes?.errors || null
          };
        } catch {
          // Fall through
        }
      }
      return this.mapHttpError(err, 'Failed to update hospital admin schedule access.');
    }
  }

  // 4. BLOCK DATES (LEAVES)
  async getBlockDates(): Promise<ServiceResult<BlockDateEntry[]>> {
    try {
      const res = await this.postJsonWithFallback<ApiResponse<BlockDateEntry[]>>('/doctors/schedule/blocks/get', {});
      const list = this.extractList<BlockDateEntry>(res, ['blocks', 'blockedDates']);
      return {
        success: this.isApiSuccess(res),
        data: list,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load blocked dates.');
    }
  }

  public formatToApiDate(dateStr?: string | null): string {
    if (!dateStr || typeof dateStr !== 'string') return '';
    const trimmed = dateStr.trim();
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
      return trimmed;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [yyyy, mm, dd] = trimmed.split('-');
      return `${dd}-${mm}-${yyyy}`;
    }
    if (/^\d{4}\/\d{2}\/\d{2}$/.test(trimmed)) {
      const [yyyy, mm, dd] = trimmed.split('/');
      return `${dd}-${mm}-${yyyy}`;
    }
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      const [dd, mm, yyyy] = trimmed.split('/');
      return `${dd}-${mm}-${yyyy}`;
    }
    return trimmed;
  }

  async addBlockDate(
    type: 'SINGLE' | 'RANGE',
    startDate: string,
    endDate?: string,
    reason?: string,
    note?: string,
    doctorId?: number | null
  ): Promise<ServiceResult<any>> {
    try {
      const formattedStartDate = this.formatToApiDate(startDate);
      const payload: Record<string, any> = {
        type: type === 'RANGE' ? 'RANGE' : 'SINGLE',
        startDate: formattedStartDate,
        reason: (reason || 'Leave').trim()
      };

      if (doctorId != null && Number(doctorId) > 0) {
        payload['doctorId'] = Number(doctorId);
      }

      if (type === 'RANGE') {
        payload['endDate'] = this.formatToApiDate(endDate) || formattedStartDate;
      }

      if (note && note.trim()) {
        payload['note'] = note.trim();
      }

      const res = await this.postJsonWithFallback<ApiResponse<any>>('/doctors/schedule/blocks', payload);
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || 'Date blocked successfully.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to add blocked date.');
    }
  }

  async unblockDate(blockId: number): Promise<ServiceResult<void>> {
    try {
      const res = await this.postJsonWithFallback<ApiResponse<void>>(
        '/doctors/schedule/blocks/unblock',
        { blockId: Number(blockId) }
      );
      return {
        success: this.isApiSuccess(res),
        message: res?.message || 'Date unblocked successfully.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to unblock date.');
    }
  }

  async removeBlockDate(id: number): Promise<ServiceResult<void>> {
    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<void>>(
          `${this.baseUrl}/doctors/schedule/blocks/unblock`,
          { blockId: Number(id) },
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        message: res?.message || 'Blocked date removed.',
        errors: res?.errors || null
      };
    } catch {
      return {
        success: true,
        message: 'Blocked date removed from schedule view.',
        errors: null
      };
    }
  }

  // 5. DASHBOARD & QUEUE
  async getConsultationsDashboard(doctorId?: number | null): Promise<ServiceResult<DoctorDashboardResponse>> {
    try {
      const payload: Record<string, any> = {};
      if (doctorId != null && Number(doctorId) > 0) {
        payload['doctorId'] = Number(doctorId);
      }
      const res = await this.postJsonWithFallback<ApiResponse<DoctorDashboardResponse>>(
        '/doctors/consultations/dashboard',
        payload
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load consultations dashboard.');
    }
  }

  async getTodayConsultations(doctorId?: number | null): Promise<ServiceResult<ConsultationRecord[]>> {
    try {
      const payload: Record<string, any> = {};
      if (doctorId != null && Number(doctorId) > 0) {
        payload['doctorId'] = Number(doctorId);
      }
      const res = await this.postJsonWithFallback<ApiResponse<ConsultationRecord[]>>(
        '/doctors/consultations/today',
        payload
      );
      return {
        success: this.isApiSuccess(res),
        data: this.extractList<ConsultationRecord>(res, ['appointments', 'consultations']),
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, "Failed to load today's consultation queue.");
    }
  }

  // 6. PRESCRIPTIONS
  async addPrescription(payload: PrescriptionSubmissionPayload): Promise<ServiceResult<any>> {
    try {
      // 1. Normalize uploadDocuments (must have 1 to 4 items of { fileName, dataUrl })
      const rawDocs = payload.uploadDocuments || [];
      const normalizedDocs: Array<{ fileName: string; dataUrl: string }> = [];

      for (let i = 0; i < rawDocs.length; i++) {
        const item = rawDocs[i];
        if (typeof item === 'string') {
          if (item.trim()) {
            normalizedDocs.push({
              fileName: `prescription-doc-${i + 1}.png`,
              dataUrl: item.trim()
            });
          }
        } else if (item && typeof item === 'object' && item.dataUrl) {
          normalizedDocs.push({
            fileName: item.fileName || `prescription-doc-${i + 1}.png`,
            dataUrl: item.dataUrl
          });
        }
      }

      // If no document was uploaded, provide a valid fallback digital Rx dataUrl to satisfy minItems: 1
      if (normalizedDocs.length === 0) {
        normalizedDocs.push({
          fileName: 'digital-prescription.png',
          dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        });
      }

      // 2. Normalize medicines strictly per AddPrescriptionRequest API specification
      const normalizedMedicines = (payload.medicines || []).map(m => {
        const medObj: Record<string, any> = {
          medicineName: (m.medicineName || '').trim(),
          frequency: (m.frequency || '').trim(),
          durationDays: Math.max(1, Number(m.durationDays) || 1)
        };
        if (m.dosage && m.dosage.trim()) {
          medObj['dosage'] = m.dosage.trim();
        }
        if (m.medicationForm && m.medicationForm.trim()) {
          medObj['medicationForm'] = m.medicationForm.trim();
        }
        return medObj;
      });

      const body: Record<string, any> = {
        appointmentId: Number(payload.appointmentId),
        medicines: normalizedMedicines,
        uploadDocuments: normalizedDocs.slice(0, 4)
      };

      if (payload.doctorId != null && Number(payload.doctorId) > 0) {
        body['doctorId'] = Number(payload.doctorId);
      }
      if (payload.category && payload.category.trim()) body['category'] = payload.category.trim();
      if (payload.reportName && payload.reportName.trim()) body['reportName'] = payload.reportName.trim();
      if (payload.hospitalName && payload.hospitalName.trim()) body['hospitalName'] = payload.hospitalName.trim();
      if (payload.description && payload.description.trim()) body['description'] = payload.description.trim();

      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(
          `${this.baseUrl}/doctors/consultations/prescription`,
          body,
          { headers: this.getAuthHeaders() }
        )
      );
      return {
        success: this.isApiSuccess(res),
        data: res?.data,
        message: res?.message || 'Prescription saved successfully.',
        errors: res?.errors || null
      };
    } catch (err: any) {
      if (err?.error?.errorCode === 11044) {
        return {
          success: false,
          message: "Appointment not found in today's consultation queue. Please select a patient with a confirmed appointment today.",
          errors: err?.error?.errors || null,
          errorCode: 11044
        };
      }
      return this.mapHttpError(err, 'Failed to submit prescription.');
    }
  }

  // 7. PATIENTS DIRECTORY
  async getConsultationPatients(search?: string, doctorId?: number | null): Promise<ServiceResult<PatientDirectoryItem[]>> {
    try {
      const payload: Record<string, any> = {};
      if (doctorId != null && Number(doctorId) > 0) {
        payload['doctorId'] = Number(doctorId);
      }
      if (search && search.trim()) {
        payload['search'] = search.trim().slice(0, 100);
      }
      const res = await this.postJsonWithFallback<ApiResponse<PatientDirectoryItem[]>>(
        '/doctors/consultations/patients',
        payload
      );
      const list = this.extractList<PatientDirectoryItem>(res, ['patients']);
      return {
        success: this.isApiSuccess(res),
        data: list,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to load patient directory.');
    }
  }

  async getPreviousConsultations(doctorId?: number | null): Promise<ServiceResult<ConsultationRecord[]>> {
    const patientsRes = await this.getConsultationPatients('', doctorId);
    if (!patientsRes.success || !Array.isArray(patientsRes.data)) {
      return {
        success: patientsRes.success,
        data: [],
        message: patientsRes.message,
        errors: patientsRes.errors || null
      };
    }

    const records: ConsultationRecord[] = [];
    const seenKeys = new Set<string>();

    const normalizeRecord = (entry: any, patient: PatientDirectoryItem): ConsultationRecord | null => {
      if (!entry || typeof entry !== 'object') return null;
      const apptId = Number(entry.appointmentId ?? entry.consultationId ?? entry.id ?? 0);
      const patientName = String(
        entry.patientName ||
        entry.fullName ||
        patient.patientName ||
        patient.fullName ||
        patient.name ||
        patient.profile?.fullName ||
        'Patient'
      ).trim();
      const appointmentDate = String(
        entry.appointmentDate ||
        entry.consultationDate ||
        entry.visitDate ||
        entry.date ||
        (entry.scheduledStart ? String(entry.scheduledStart).split('T')[0] : '') ||
        patient.appointmentDate ||
        ''
      ).trim();
      const appointmentTime = String(
        entry.appointmentTime ||
        entry.slotTime ||
        entry.time ||
        patient.appointmentTime ||
        ''
      ).trim();

      if (!apptId && !appointmentDate && !appointmentTime) {
        return null;
      }

      const key = apptId > 0
        ? `id:${apptId}`
        : `meta:${patientName.toLowerCase()}|${appointmentDate}|${appointmentTime}`;
      if (seenKeys.has(key)) return null;
      seenKeys.add(key);

      const rawStatus = String(
        entry.status ||
        entry.appointmentStatus ||
        entry.scheduleStatus ||
        entry.consultationStatus ||
        patient.appointmentStatus ||
        patient.queueGroup ||
        'COMPLETED'
      ).trim();

      return {
        id: apptId || undefined,
        appointmentId: apptId || undefined,
        doctorId: entry.doctorId ?? patient.doctorId,
        doctorName: entry.doctorName || patient.doctorName,
        patientId: entry.patientId ?? patient.patientId ?? patient.memberId,
        patientCode: entry.patientCode || patient.patientCode,
        patientName,
        fullName: patientName,
        age: entry.age ?? patient.age ?? patient.profile?.age,
        gender: entry.gender ?? patient.gender ?? patient.profile?.gender,
        bloodGroup: entry.bloodGroup ?? patient.bloodGroup ?? patient.profile?.bloodGroup,
        consultationMode: entry.consultationMode || entry.mode || patient['consultationMode'] || 'VIDEO',
        consultationLabel: entry.consultationLabel || patient['consultationLabel'],
        scheduleStatus: entry.scheduleStatus || rawStatus,
        appointmentType: entry.appointmentType || entry.visitType,
        mode: entry.mode || entry.consultationMode,
        appointmentDate,
        appointmentTime,
        slotTime: entry.slotTime || appointmentTime,
        scheduledStart: entry.scheduledStart,
        scheduledEnd: entry.scheduledEnd,
        durationMinutes: entry.durationMinutes ?? entry.slotDurationMinutes,
        status: rawStatus,
        chiefComplaint: entry.chiefComplaint || entry.symptoms || entry.reason || patient['chiefComplaint'] || '',
        symptoms: entry.symptoms || entry.chiefComplaint || '',
        diagnosisNotes: entry.diagnosisNotes || entry.notes || entry.description || entry.summary || '',
        documents: Array.isArray(entry.documents) ? entry.documents : (Array.isArray(entry.files) ? entry.files : undefined),
        ...(Array.isArray(entry.medicines) ? { medicines: entry.medicines } : {}),
        ...(entry.prescription ? { prescription: entry.prescription } : {})
      } as ConsultationRecord;
    };

    const arrayKeys = [
      'consultations',
      'visits',
      'consultationHistory',
      'history',
      'visitHistory',
      'recentConsultations',
      'appointments'
    ];

    for (const patient of patientsRes.data) {
      let addedFromArrays = false;
      for (const k of arrayKeys) {
        const list = (patient as any)?.[k];
        if (!Array.isArray(list)) continue;
        for (const entry of list) {
          const mapped = normalizeRecord(entry, patient);
          if (mapped) {
            records.push(mapped);
            addedFromArrays = true;
          }
        }
      }

      if (!addedFromArrays && (patient.appointmentId || patient.appointmentDate || patient.appointmentTime)) {
        const topMapped = normalizeRecord(patient, patient);
        if (topMapped) {
          records.push(topMapped);
        }
      }
    }

    records.sort((a, b) => {
      const dateA = a.appointmentDate ? Date.parse(a.appointmentDate) || 0 : 0;
      const dateB = b.appointmentDate ? Date.parse(b.appointmentDate) || 0 : 0;
      if (dateB !== dateA) return dateB - dateA;
      return (Number(b.appointmentId || b.id || 0)) - (Number(a.appointmentId || a.id || 0));
    });

    return {
      success: true,
      data: records,
      message: patientsRes.message,
      errors: null
    };
  }

  async getExistingPrescriptionForAppointment(
    appointmentId: number,
    hints?: {
      patientId?: number | string;
      patientCode?: string;
      patientName?: string;
      appointmentDate?: string;
    }
  ): Promise<{
    description: string;
    medicines: Array<{ medicineName: string; dosage: string; durationDays: number; frequency?: string }>;
    existingFiles: Array<{ fileName: string; url: string }>;
    sourceDate?: string;
    isPreviousVisit?: boolean;
  } | null> {
    const patientsRes = await this.getConsultationPatients('');
    let patientsList = patientsRes.success && Array.isArray(patientsRes.data) ? patientsRes.data : [];

    const targetApptId = Number(appointmentId || 0);
    const hintPid = hints?.patientId != null ? String(hints.patientId).trim() : '';
    const hintCode = String(hints?.patientCode || '').trim().toLowerCase();
    const normalizeName = (val: any): string => String(val || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const hintName = normalizeName(hints?.patientName);
    const hintDate = this.extractIsoDatePart(hints?.appointmentDate);

    const extractPatientNames = (obj: any): string[] => {
      if (!obj || typeof obj !== 'object') return [];
      const names = new Set<string>();
      const directFields = [
        obj.patientName,
        obj.fullName,
        obj.patientFullName,
        obj.name,
        obj.userName,
        obj.username,
        obj.displayName,
        obj.memberName,
        obj.familyMemberName,
      ];
      for (const f of directFields) {
        const n = normalizeName(f);
        if (n) names.add(n);
      }
      const first = String(obj.firstName || obj.patientFirstName || '').trim();
      const last = String(obj.lastName || obj.patientLastName || '').trim();
      const combined = normalizeName(`${first} ${last}`);
      if (combined) names.add(combined);

      for (const nested of [obj.patient, obj.user, obj.member, obj.familyMember, obj.profile]) {
        if (nested && typeof nested === 'object') {
          extractPatientNames(nested).forEach(n => names.add(n));
        }
      }
      return Array.from(names);
    };

    const doesPatientMatch = (patient: PatientDirectoryItem): boolean => {
      if (!hintPid && !hintCode && !hintName) return false;
      const pIds = [
        patient.patientId,
        patient.memberId,
        patient.id,
        patient.userId,
        (patient as any).familyMemberId,
        (patient as any).patientProfileId,
        (patient as any).profileId,
        (patient as any).patient?.id,
        (patient as any).member?.id,
        (patient as any).profile?.id,
      ]
        .filter(v => v != null)
        .map(v => String(v).trim());
      if (hintPid && pIds.includes(hintPid)) return true;
      const pCode = String(patient.patientCode || '').trim().toLowerCase();
      if (hintCode && pCode && pCode === hintCode) return true;
      if (hintName) {
        const candidateNames = extractPatientNames(patient);
        if (candidateNames.includes(hintName)) return true;
      }
      return false;
    };

    if (hintName && !patientsList.some(doesPatientMatch)) {
      const searchedRes = await this.getConsultationPatients(hints?.patientName || '');
      if (searchedRes.success && Array.isArray(searchedRes.data) && searchedRes.data.length > 0) {
        patientsList = [...patientsList, ...searchedRes.data];
      }
    }

    if (patientsList.length === 0) {
      return null;
    }

    const belongsToHintPatient = (entry: any, patientMatched: boolean): boolean => {
      if (!patientMatched) return false;
      const recMemberId =
        entry?.patientId ??
        entry?.memberId ??
        entry?.familyMemberId ??
        entry?.patientProfileId ??
        entry?.profileId ??
        entry?.patient?.id ??
        entry?.member?.id;
      if (hintPid && recMemberId != null && String(recMemberId).trim() !== hintPid) {
        return false;
      }
      const recName = normalizeName(
        entry?.patientName ||
        entry?.memberName ||
        entry?.familyMemberName ||
        entry?.patientFullName ||
        entry?.forPatient
      );
      if (hintName && recName && recName !== hintName) {
        return false;
      }
      return true;
    };

    const isRxEntry = (entry: any, sourceTag: string, hasNestedPrescription: boolean): boolean => {
      if (!entry || typeof entry !== 'object') return false;
      if (sourceTag === 'prescription' || hasNestedPrescription) return true;
      const typeText = String(
        entry.recordType || entry.type || entry.categoryName || entry.category || entry.reportName || entry.title || ''
      ).trim().toUpperCase();
      if (typeText.includes('PRESCRIPTION')) return true;
      if (Array.isArray(entry.medicines) && entry.medicines.length > 0) return true;
      if (typeof entry.medicines === 'string' && entry.medicines.trim().startsWith('[')) return true;
      if (Array.isArray(entry.medications) && entry.medications.length > 0) return true;
      if (entry.medicineName) return true;
      return false;
    };

    interface CandidateRx {
      tier: number;
      recId: number;
      timeMs: number;
      entryDate: string;
      parsed: {
        description: string;
        medicines: Array<{ medicineName: string; dosage: string; durationDays: number; frequency?: string }>;
        existingFiles: Array<{ fileName: string; url: string }>;
      };
    }

    const candidates: CandidateRx[] = [];
    const arraySources: Array<[string[], string]> = [
      [['prescriptions', 'recentPrescriptions', 'prescriptionHistory'], 'prescription'],
      [['medicalRecords', 'records', 'reports', 'labReports'], 'medicalRecord'],
      [['consultations', 'visits', 'consultationHistory', 'history', 'visitHistory', 'recentConsultations', 'appointments'], 'consultation'],
      [['documents', 'medicalDocuments', 'uploadedDocuments', 'files'], 'document']
    ];

    const evaluateEntry = (rawItem: any, sourceTag: string, patientMatched: boolean) => {
      if (!rawItem || typeof rawItem !== 'object') return;

      if (Array.isArray(rawItem.prescriptions)) {
        for (const subRx of rawItem.prescriptions) {
          evaluateEntry(
            {
              ...subRx,
              appointmentId: subRx?.appointmentId ?? rawItem.appointmentId ?? rawItem.id,
              appointmentDate: subRx?.appointmentDate ?? rawItem.appointmentDate ?? rawItem.date
            },
            'prescription',
            patientMatched
          );
        }
      }

      const hasNestedPrescription = Boolean(rawItem.prescription && typeof rawItem.prescription === 'object');
      const entry = hasNestedPrescription
        ? {
            ...rawItem,
            ...rawItem.prescription,
            appointmentId: rawItem.appointmentId ?? rawItem.prescription.appointmentId,
            appointmentDate: rawItem.appointmentDate ?? rawItem.prescription.appointmentDate
          }
        : rawItem;

      if (!isRxEntry(entry, sourceTag, hasNestedPrescription)) return;

      const parsed = this.extractNormalizedPrescriptionData(entry);
      if (!parsed) return;

      const entryApptId = Number(entry.appointmentId ?? entry.consultationId ?? rawItem.appointmentId ?? rawItem.id ?? 0);
      const entryDate = this.extractIsoDatePart(
        entry.appointmentDate || entry.consultationDate || entry.recordDate || entry.visitDate || entry.date || entry.createdAt || entry.updatedAt
      );
      const entryPatientOk = belongsToHintPatient(entry, patientMatched);

      let tier = 0;
      if (targetApptId > 0 && entryApptId === targetApptId) {
        tier = 1;
      } else if (entryPatientOk && hintDate && entryDate && entryDate === hintDate) {
        tier = 2;
      } else if (entryPatientOk && hintDate && entryDate && entryDate < hintDate) {
        tier = 3;
      } else if (entryPatientOk) {
        tier = 4;
      }

      if (tier > 0) {
        const recId = Number(entry.recordId ?? entry.prescriptionId ?? entry.id ?? 0) || 0;
        const tsRaw = entry.updatedAt || entry.createdAt || entry.recordDate || entry.appointmentDate || entry.visitDate || entry.date;
        const parsedTs = tsRaw ? Date.parse(String(tsRaw)) : NaN;
        const dateFallbackTs = entryDate ? Date.parse(entryDate) : NaN;
        const timeMs = !Number.isNaN(parsedTs) ? parsedTs : (!Number.isNaN(dateFallbackTs) ? dateFallbackTs : 0);
        candidates.push({ tier, recId, timeMs, entryDate, parsed });
      }
    };

    for (const patient of patientsList) {
      const patientMatched = doesPatientMatch(patient);
      if (patientMatched) {
        for (const singleKey of ['prescription', 'latestPrescription', 'lastPrescription']) {
          if ((patient as any)?.[singleKey] && typeof (patient as any)[singleKey] === 'object') {
            evaluateEntry((patient as any)[singleKey], 'prescription', true);
          }
        }
      }
      for (const [keys, sourceTag] of arraySources) {
        for (const key of keys) {
          const arr = (patient as any)?.[key];
          if (!Array.isArray(arr)) continue;
          for (const rawItem of arr) {
            evaluateEntry(rawItem, sourceTag, patientMatched);
          }
        }
      }
    }

    if (candidates.length === 0) {
      return null;
    }

    candidates.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      if (b.timeMs !== a.timeMs) return b.timeMs - a.timeMs;
      return b.recId - a.recId;
    });

    const winner = candidates[0];
    return {
      ...winner.parsed,
      sourceDate: winner.entryDate || undefined,
      isPreviousVisit: winner.tier > 1
    };
  }

  private extractIsoDatePart(raw: any): string {
    const str = String(raw || '').trim();
    if (!str) return '';
    const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoMatch) return isoMatch[1];
    const parsed = Date.parse(str);
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return '';
  }

  extractNormalizedPrescriptionData(entry: any): {
    description: string;
    medicines: Array<{ medicineName: string; dosage: string; durationDays: number; frequency?: string }>;
    existingFiles: Array<{ fileName: string; url: string }>;
  } | null {
    if (!entry || typeof entry !== 'object') return null;
    const src = entry.prescription && typeof entry.prescription === 'object'
      ? { ...entry, ...entry.prescription }
      : entry;

    const description = String(
      src.description ?? src.notes ?? src.clinicalNotes ?? src.diagnosisNotes ?? src.prescriptionNotes ?? src.summary ?? ''
    ).trim();

    let rawMedsSource: any = src.medicines ?? src.medications ?? src.prescriptionMedicines;
    if (typeof rawMedsSource === 'string') {
      try {
        rawMedsSource = JSON.parse(rawMedsSource);
      } catch {
        rawMedsSource = [];
      }
    }

    const rawMeds: any[] = Array.isArray(rawMedsSource) && rawMedsSource.length > 0
      ? rawMedsSource
      : (src.medicineName ? [src] : []);

    const medicines = rawMeds
      .map(m => {
        const dosageVal = String(m?.dosage || m?.dose || '').trim();
        const freqVal = String(m?.frequency || '').trim();
        return {
          medicineName: String(m?.medicineName || m?.name || m?.drugName || m?.medicine || '').trim(),
          dosage: dosageVal || freqVal,
          durationDays: Math.max(1, Number(m?.durationDays ?? m?.days ?? 5) || 5),
          frequency: freqVal || undefined
        };
      })
      .filter(m => m.medicineName.length > 0);

    const existingFiles: Array<{ fileName: string; url: string }> = [];
    const seenUrls = new Set<string>();
    const addFile = (f: any) => {
      if (!f) return;
      if (typeof f === 'string') {
        const clean = f.trim();
        if (clean && !seenUrls.has(clean)) {
          seenUrls.add(clean);
          existingFiles.push({
            fileName: clean.split('/').pop()?.split('?')[0] || 'prescription-file',
            url: clean
          });
        }
        return;
      }
      const url = String(
        f.url || f.fileUrl || f.documentUrl || f.reportUrl || f.filePath || f.documentPath || f.downloadUrl || f.path || f.docUrl || f.src || f.dataUrl || ''
      ).trim();
      const fileName = String(
        f.fileName || f.documentName || f.reportName || f.name || f.title || (url ? url.split('/').pop()?.split('?')[0] : '') || 'prescription-file'
      ).trim();
      if (url && !seenUrls.has(url)) {
        seenUrls.add(url);
        existingFiles.push({ fileName, url });
      }
    };

    for (const key of ['files', 'documents', 'medicalDocuments', 'uploadDocuments', 'uploadedDocuments', 'attachments', 'prescriptionFiles']) {
      if (Array.isArray(src[key])) {
        src[key].forEach(addFile);
      }
    }
    if (src.url || src.fileUrl || src.documentUrl || src.reportUrl || src.filePath || src.documentPath || src.downloadUrl || src.docUrl || src.src) {
      addFile(src);
    }

    if (!description && medicines.length === 0 && existingFiles.length === 0) {
      return null;
    }

    return { description, medicines, existingFiles };
  }

  // 8. HOSPITAL LICENSE STATUS & RENEWAL
  private hospitalLicenseStatusSubject = new BehaviorSubject<HospitalLicenseStatus | null>(null);
  public hospitalLicenseStatus$ = this.hospitalLicenseStatusSubject.asObservable();

  get currentHospitalLicenseStatus(): HospitalLicenseStatus | null {
    return this.hospitalLicenseStatusSubject.value;
  }

  private normalizeHospitalLicenseStatus(raw: Partial<HospitalLicenseStatus> | null | undefined): HospitalLicenseStatus {
    const isExpired = Boolean(raw?.licenseExpired);
    return {
      licenseExpiry: raw?.licenseExpiry || null,
      licenseExpired: isExpired,
      warningRequired: isExpired ? false : Boolean(raw?.warningRequired),
      licenseDocumentUrl: raw?.licenseDocumentUrl || null
    };
  }

  clearHospitalLicenseStatus(): void {
    this.hospitalLicenseStatusSubject.next(null);
  }

  async getHospitalLicenseStatus(forceRefresh = true): Promise<ServiceResult<HospitalLicenseStatus>> {
    if (!forceRefresh && this.hospitalLicenseStatusSubject.value) {
      return {
        success: true,
        data: this.hospitalLicenseStatusSubject.value,
        message: 'Hospital license status retrieved',
        errors: null
      };
    }
    try {
      const res = await this.runWithAuthRefresh(() =>
        firstValueFrom(
          this.http.post<ApiResponse<HospitalLicenseStatus>>(
            `${this.baseUrl}/hospital/license/status`,
            null,
            { headers: this.getAuthHeaders(false) }
          )
        )
      );
      const ok = this.isApiSuccess(res);
      let normalizedData: HospitalLicenseStatus | undefined;
      if (ok && res?.data) {
        normalizedData = this.normalizeHospitalLicenseStatus(res.data);
        this.hospitalLicenseStatusSubject.next(normalizedData);
      }
      return {
        success: ok,
        data: normalizedData,
        message: res?.message || '',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Unable to check hospital license status.');
    }
  }

  async renewHospitalLicense(licenseExpiry: string, licenseDocument: File): Promise<ServiceResult<HospitalLicenseStatus>> {
    try {
      const formData = new FormData();
      formData.append('licenseExpiry', licenseExpiry);
      formData.append('licenseDocument', licenseDocument);

      const res = await this.runWithAuthRefresh(() =>
        firstValueFrom(
          this.http.post<ApiResponse<HospitalLicenseStatus>>(
            `${this.baseUrl}/hospital/license/renewal`,
            formData,
            { headers: this.getAuthHeaders(false) }
          )
        )
      );
      const ok = this.isApiSuccess(res);
      let normalizedData: HospitalLicenseStatus | undefined;
      if (ok && res?.data) {
        normalizedData = this.normalizeHospitalLicenseStatus(res.data);
        this.hospitalLicenseStatusSubject.next(normalizedData);
      }
      return {
        success: ok,
        data: normalizedData,
        message: res?.message || 'Hospital license renewed successfully.',
        errors: res?.errors || null
      };
    } catch (err) {
      return this.mapHttpError(err, 'Failed to renew hospital license.');
    }
  }

  private readResubmissionStore(): Record<string, { id?: number | string; mobile?: string; ts: number }> {
    const merged: Record<string, { id?: number | string; mobile?: string; ts: number }> = { ...this.resubmittedDoctorsMemory };
    try {
      const sRaw = sessionStorage.getItem('doctor_resubmitted_map');
      if (sRaw) Object.assign(merged, JSON.parse(sRaw) || {});
    } catch {}
    try {
      const lRaw = localStorage.getItem('doctor_resubmitted_map');
      if (lRaw) Object.assign(merged, JSON.parse(lRaw) || {});
    } catch {}
    return merged;
  }

  private writeResubmissionStore(map: Record<string, { id?: number | string; mobile?: string; ts: number }>): void {
    this.resubmittedDoctorsMemory = { ...map };
    const serialized = JSON.stringify(map);
    try {
      sessionStorage.setItem('doctor_resubmitted_map', serialized);
    } catch {}
    try {
      localStorage.setItem('doctor_resubmitted_map', serialized);
    } catch {
      this.pruneBulkyCacheForResubmit();
      try {
        localStorage.setItem('doctor_resubmitted_map', serialized);
      } catch {}
    }
  }

  private pruneBulkyCacheForResubmit(): void {
    const protectedKeys = new Set(['accessToken', 'hospitalAccessToken', 'refreshToken', 'userRole', 'isLoggedIn', 'doctor_resubmitted_map']);
    const bulkyPrefixes = ['pending_doctor_registrations', 'doctor_profile_', 'hospital_profile_'];
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || protectedKeys.has(k)) continue;
        const val = localStorage.getItem(k) || '';
        if (bulkyPrefixes.some(p => k.startsWith(p)) || val.length > 16384) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(k => {
        try { localStorage.removeItem(k); } catch {}
      });
    } catch {}
  }

  markDoctorResubmitted(id: number | string | undefined, mobile: string | undefined): void {
    const digits = (mobile || '').replace(/\D/g, '').slice(-10);
    [digits, digits ? `91${digits}` : '', digits ? `+91${digits}` : '', id != null ? String(id) : '']
      .filter(Boolean)
      .forEach(key => {
        try {
          localStorage.removeItem(`doctor_rejected_${key}`);
          localStorage.removeItem(`doctor_rejection_reason_${key}`);
          localStorage.removeItem(`doctor_approved_${key}`);
        } catch {}
      });

    const map = this.readResubmissionStore();
    const entry = { id: id ?? '', mobile: digits, ts: Date.now() };
    if (id != null && String(id).trim() !== '') map[`id:${id}`] = entry;
    if (digits) map[`mob:${digits}`] = entry;
    this.writeResubmissionStore(map);
  }

  getResubmissionMarker(id: any, numId?: number, mobile?: string): { id?: number | string; mobile?: string; ts: number } | null {
    const map = this.readResubmissionStore();
    const digits = (mobile || '').replace(/\D/g, '').slice(-10);
    return (
      (id != null && String(id).trim() !== '' && map[`id:${id}`]) ||
      (numId && map[`id:${numId}`]) ||
      (digits && map[`mob:${digits}`]) ||
      null
    );
  }

  private mediaBlobCache = new Map<string, string>();
  private mediaMimeCache = new Map<string, string>();
  private mediaInFlight = new Map<string, Promise<string>>();

  getMediaMimeType(url?: string | null): string {
    if (!url) return '';
    return this.mediaMimeCache.get(url) || '';
  }

  private async fetchProtectedMediaBlob(url: string, withAuth: boolean): Promise<{ blobUrl: string; mime: string } | null> {
    try {
      const options: { headers?: HttpHeaders; responseType: 'blob' } = {
        responseType: 'blob'
      };
      if (withAuth) {
        const headers = this.getAuthHeaders(false);
        if (headers.keys().length > 0) {
          options.headers = headers;
        }
      }
      const blob = await firstValueFrom(this.http.get(url, options));
      if (!blob || blob.size === 0) return null;
      const type = String(blob.type || '').toLowerCase();
      if (type.includes('application/json') || type.includes('text/html') || type.includes('text/plain')) {
        return null;
      }
      const blobUrl = URL.createObjectURL(blob);
      return { blobUrl, mime: type };
    } catch {
      return null;
    }
  }

  /**
   * Resolves media/document URLs that require Bearer authentication (such as /doctorservice/api/v1/uploads/...)
   * into displayable blob: URLs so <img> and <iframe> tags render without 401 errors.
   */
  async resolveAuthorizedMediaUrl(rawUrl?: string | null): Promise<string> {
    const formatted = this.commonService.formatMediaUrl(rawUrl);
    if (!formatted || formatted.startsWith('blob:') || formatted.startsWith('data:')) {
      return formatted;
    }

    const cached = this.mediaBlobCache.get(formatted);
    if (cached) return cached;

    const existingPromise = this.mediaInFlight.get(formatted);
    if (existingPromise) return existingPromise;

    const requiresApiGatewayFetch =
      /api\.activelifedeveloper\.com/i.test(formatted) ||
      /\/(?:doctorservice|healthappadmin|medicalrecords|uploads)\//i.test(formatted) ||
      formatted.startsWith('/');

    if (!requiresApiGatewayFetch) {
      return formatted;
    }

    const task = (async (): Promise<string> => {
      const candidates: Array<{ url: string; auth: boolean }> = [{ url: formatted, auth: true }];

      const uploadsMatch = formatted.match(/\/uploads\/(.+)$/i);
      const apiV1Match = formatted.match(/\/doctorservice\/api\/v1\/(.+)$/i);
      const relPath = (uploadsMatch?.[1] || apiV1Match?.[1] || '').replace(/^\/+/, '');
      if (relPath) {
        const apiOriginMatch = this.baseUrl.match(/^(https?:\/\/[^/]+)/i);
        const apiOrigin = apiOriginMatch ? apiOriginMatch[1] : 'https://api.activelifedeveloper.com';
        if (uploadsMatch?.[1]) {
          candidates.push(
            { url: `${apiOrigin}/doctorservice/uploads/${relPath}`, auth: true },
            { url: `${apiOrigin}/healthappadmin/uploads/${relPath}`, auth: true }
          );
        }
        const cfRelPath = relPath.replace(/^uploads\//i, '');
        candidates.push(
          { url: `https://d2kmj2okvs22p9.cloudfront.net/${cfRelPath}`, auth: false },
          { url: `https://d2kmj2okvs22p9.cloudfront.net/prod/${cfRelPath}`, auth: false }
        );
      }

      for (const candidate of candidates) {
        const fetched = await this.fetchProtectedMediaBlob(candidate.url, candidate.auth);
        if (fetched) {
          this.mediaBlobCache.set(formatted, fetched.blobUrl);
          if (fetched.mime) {
            this.mediaMimeCache.set(fetched.blobUrl, fetched.mime);
          }
          return fetched.blobUrl;
        }
      }

      return '';
    })();

    this.mediaInFlight.set(formatted, task);
    try {
      return await task;
    } finally {
      this.mediaInFlight.delete(formatted);
    }
  }

  clearResubmissionMarker(id: any, numId?: number, mobile?: string): void {
    const map = this.readResubmissionStore();
    const digits = (mobile || '').replace(/\D/g, '').slice(-10);
    let changed = false;
    [id != null ? `id:${id}` : '', numId ? `id:${numId}` : '', digits ? `mob:${digits}` : '']
      .filter(Boolean)
      .forEach(k => {
        if (map[k]) {
          delete map[k];
          changed = true;
        }
      });
    if (changed) {
      this.writeResubmissionStore(map);
    }
  }
}
