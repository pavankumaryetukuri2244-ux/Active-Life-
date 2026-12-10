import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { WebapiService } from '../../services/webapi.service';
import { DoctorService } from '../../services/doctor.service';
import { ConsultationRecord, DoctorDashboardResponse, DoctorProfileData } from '../../core/models/doctor-api.models';

@Component({
  selector: 'app-hospital-portal',
  templateUrl: './hospital-portal.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  styles: [`
    .hp-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1180px;
      margin: 0 auto;
      color: #0F172A;
    }

    .hp-hero {
      background: linear-gradient(135deg, #0369A1 0%, #0284C7 55%, #0EA5E9 100%);
      border-radius: 20px;
      padding: 26px 30px;
      color: #FFFFFF;
      box-shadow: 0 10px 28px rgba(2, 132, 199, 0.22);
      margin-bottom: 24px;
    }

    .hp-tabs {
      display: flex;
      gap: 8px;
      border-bottom: 1px solid #E2E8F0;
      margin-bottom: 22px;
    }

    .hp-tab-btn {
      border: none;
      background: transparent;
      padding: 11px 20px;
      font-size: 14.5px;
      font-weight: 600;
      color: #64748B;
      cursor: pointer;
      border-bottom: 2.5px solid transparent;
      margin-bottom: -1px;
    }

    .hp-tab-btn.active {
      color: #0284C7;
      border-bottom-color: #0284C7;
    }

    .hp-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px 26px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      margin-bottom: 20px;
    }

    .hp-sec-title {
      font-size: 13px;
      font-weight: 700;
      color: #0284C7;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin: 0 0 14px 0;
      padding-bottom: 8px;
      border-bottom: 1px solid #F1F5F9;
    }

    .hp-label {
      font-size: 12px;
      font-weight: 600;
      color: #64748B;
      margin-bottom: 5px;
      display: block;
    }

    .hp-input {
      width: 100%;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 10px 13px;
      font-size: 14px;
      color: #0F172A;
      outline: none;
    }

    .hp-input:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
    }

    .hp-kpi-tile {
      background: rgba(255, 255, 255, 0.16);
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-radius: 14px;
      padding: 14px 18px;
    }

    .hp-kpi-label {
      font-size: 12px;
      opacity: 0.88;
      margin: 0 0 4px 0;
    }

    .hp-kpi-val {
      font-size: 18px;
      font-weight: 700;
      margin: 0;
      color: #FFFFFF;
    }

    .hp-btn-primary {
      background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
      color: #FFFFFF;
      border: none;
      border-radius: 12px;
      padding: 11px 24px;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(2, 132, 199, 0.22);
    }

    .hp-btn-primary:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }
  `]
})
export class HospitalPortalComponent implements OnInit {
  isProfilePage = false;
  activeTab: 'overview' | 'edit' = 'overview';

  hospitalId: string | number = '';
  employeeId: string | number = '';
  hospitalName = '';
  registrationNumber = '';
  operationalStatus = 'ACTIVE';
  adminName = '';
  adminMobile = '';
  adminCountryCode = '91';
  cachedProfile: any = {};

  editForm!: FormGroup;
  isSaving = false;
  isRefreshingToken = false;
  isLoggingOut = false;
  successMsg = '';
  errorMsg = '';
  serverFieldErrors: Array<{ field: string; message: string }> = [];

  // Live Doctor-Service Consultations Dashboard & Today's Queue
  hospitalDoctors: DoctorProfileData[] = [];
  selectedDashboardDoctorId = '';
  dashboardData: DoctorDashboardResponse | null = null;
  todayAppointmentsList: ConsultationRecord[] = [];
  isLoadingMetrics = true;
  metricsError = '';

  hospitalTypes = [
    { id: 1, name: 'Multi-Specialty Hospital' },
    { id: 2, name: 'Specialty Clinic / Nursing Home' },
    { id: 3, name: 'Diagnostic & Medical Center' },
    { id: 4, name: 'Maternity & Children Hospital' },
    { id: 5, name: 'Super-Specialty Hospital' }
  ];

  currentYear = new Date().getFullYear();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private webApiService: WebapiService,
    private doctorService: DoctorService
  ) {}

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.isProfilePage = data['mode'] === 'edit';
      this.activeTab = 'overview';
    });

    this.initEditForm();
    this.loadSessionAndCachedProfile();
    if (!this.isProfilePage) {
      this.loadDoctorsAndDashboardMetrics();
    }
  }

  async loadDoctorsAndDashboardMetrics(): Promise<void> {
    this.isLoadingMetrics = true;
    this.metricsError = '';

    const docIdNum = this.selectedDashboardDoctorId ? Number(this.selectedDashboardDoctorId) : null;

    const [docsRes, dashRes, todayRes] = await Promise.all([
      this.hospitalDoctors.length ? Promise.resolve({ success: true, data: this.hospitalDoctors }) : this.doctorService.getDoctorsList(),
      this.doctorService.getConsultationsDashboard(docIdNum),
      this.doctorService.getTodayConsultations(docIdNum)
    ]);

    if (docsRes.success && Array.isArray(docsRes.data)) {
      this.hospitalDoctors = docsRes.data;
    }

    if (dashRes.success && dashRes.data) {
      this.dashboardData = dashRes.data;
    } else if (dashRes.message) {
      this.metricsError = dashRes.message;
    }

    if (todayRes.success && Array.isArray(todayRes.data)) {
      this.todayAppointmentsList = todayRes.data;
    } else {
      this.todayAppointmentsList = [];
    }

    this.isLoadingMetrics = false;
  }

  onDashboardDoctorChange(): void {
    this.loadDoctorsAndDashboardMetrics();
  }

  private initEditForm(): void {
    this.editForm = this.fb.group({
      hospitalDetails: this.fb.group({
        name: ['', [Validators.maxLength(150)]],
        registrationNumber: ['', [Validators.maxLength(50)]],
        typeId: [''],
        yearOfEstablishment: ['']
      }),
      address: this.fb.group({
        line1: ['', [Validators.maxLength(255)]],
        line2: ['', [Validators.maxLength(255)]],
        landmark: ['', [Validators.maxLength(255)]],
        city: ['', [Validators.maxLength(100)]],
        district: ['', [Validators.maxLength(100)]],
        state: ['', [Validators.maxLength(100)]],
        country: ['', [Validators.maxLength(100)]],
        postalCode: ['', [Validators.maxLength(20)]]
      }),
      contact: this.fb.group({
        primaryPhone: ['', [Validators.pattern(/^(\+?[0-9]{7,15})?$/)]],
        secondaryPhone: ['', [Validators.pattern(/^(\+?[0-9]{7,15})?$/)]],
        email: ['', [Validators.email, Validators.maxLength(150)]],
        website: ['', [Validators.maxLength(200)]],
        emergencyContact: ['', [Validators.pattern(/^(\+?[0-9]{7,15})?$/)]]
      }),
      license: this.fb.group({
        licenseNumber: ['', [Validators.maxLength(50)]],
        validFrom: [''],
        licenseExpiry: [''],
        documentPath: ['', [Validators.maxLength(500)]]
      }),
      statutory: this.fb.group({
        gstin: ['', [Validators.maxLength(15)]],
        pan: ['', [Validators.maxLength(10)]],
        bankAccountHolder: ['', [Validators.maxLength(100)]],
        bankAccountNumber: ['', [Validators.maxLength(30)]],
        ifsc: ['', [Validators.maxLength(11)]]
      }),
      admin: this.fb.group({
        employeeCode: ['', [Validators.maxLength(50)]],
        name: ['', [Validators.maxLength(120)]],
        phone: ['', [Validators.pattern(/^([6-9][0-9]{9})?$/)]],
        email: ['', [Validators.email, Validators.maxLength(150)]],
        designation: ['', [Validators.maxLength(100)]]
      })
    });
  }

  private loadSessionAndCachedProfile(): void {
    this.hospitalId = localStorage.getItem('hospitalId') || '';
    this.employeeId = localStorage.getItem('employeeId') || '';
    this.adminName = localStorage.getItem('hospitalAdminName') || 'Hospital Admin';
    this.adminMobile = localStorage.getItem('hospitalAdminMobile') || '';
    this.adminCountryCode = localStorage.getItem('hospitalCountryCode') || '91';
    this.hospitalName = localStorage.getItem('hospitalName') || '';
    this.operationalStatus = 'ACTIVE';

    let stateObj: any = null;
    try {
      stateObj = JSON.parse(localStorage.getItem('hospitalPortalState') || '{}');
      if (stateObj?.hospitalId && !this.hospitalId) this.hospitalId = stateObj.hospitalId;
      if (stateObj?.employeeId && !this.employeeId) this.employeeId = stateObj.employeeId;
      if (stateObj?.hospitalName && !this.hospitalName) this.hospitalName = stateObj.hospitalName;
      if (stateObj?.operationalStatus) this.operationalStatus = stateObj.operationalStatus;
    } catch {}

    const readProfile = (key: string): any => {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed?.hospitalProfile || parsed?.profile || parsed?.data?.hospitalProfile || parsed?.data || parsed;
      } catch {
        return {};
      }
    };
    const phoneDigits = this.adminMobile.replace(/\D/g, '').slice(-10);
    const stateProfile = stateObj?.hospitalProfile || stateObj?.profile || {};
    const phoneKeys = phoneDigits
      ? [`hospital_profile_${phoneDigits}`, `hospital_profile_+${this.adminCountryCode}${phoneDigits}`, `hospital_profile_${this.adminCountryCode}${phoneDigits}`]
      : [];
    const byPhone = phoneKeys.reduce((profile, key) => ({ ...profile, ...readProfile(key) }), {} as any);
    const byId = this.hospitalId ? readProfile(`hospital_profile_${this.hospitalId}`) : {};
    const profile = [byPhone, stateProfile, byId].reduce((merged: any, next: any) => {
      const result = { ...merged, ...next };
      for (const section of ['hospitalDetails', 'address', 'contact', 'license', 'statutory', 'admin']) {
        result[section] = { ...(merged?.[section] || {}), ...(next?.[section] || {}) };
      }
      return result;
    }, {});

    this.cachedProfile = profile;
    if (profile?.hospitalDetails?.name) this.hospitalName = profile.hospitalDetails.name;
    if (profile?.hospitalDetails?.registrationNumber) this.registrationNumber = profile.hospitalDetails.registrationNumber;
    if (profile?.admin?.name && (!this.adminName || this.adminName === 'Hospital Admin')) {
      this.adminName = profile.admin.name;
    }

    this.editForm.patchValue({
      hospitalDetails: {
        name: profile?.hospitalDetails?.name || this.hospitalName || '',
        registrationNumber: profile?.hospitalDetails?.registrationNumber || '',
        typeId: profile?.hospitalDetails?.typeId ?? '',
        yearOfEstablishment: profile?.hospitalDetails?.yearOfEstablishment ?? ''
      },
      address: {
        line1: profile?.address?.line1 || '',
        line2: profile?.address?.line2 || '',
        landmark: profile?.address?.landmark || '',
        city: profile?.address?.city || '',
        district: profile?.address?.district || '',
        state: profile?.address?.state || '',
        country: profile?.address?.country || '',
        postalCode: profile?.address?.postalCode || ''
      },
      contact: {
        primaryPhone: profile?.contact?.primaryPhone || '',
        secondaryPhone: profile?.contact?.secondaryPhone || '',
        email: profile?.contact?.email || '',
        website: profile?.contact?.website || '',
        emergencyContact: profile?.contact?.emergencyContact || ''
      },
      license: {
        licenseNumber: profile?.license?.licenseNumber || '',
        validFrom: profile?.license?.validFrom || '',
        licenseExpiry: profile?.license?.licenseExpiry || '',
        documentPath: profile?.license?.documentPath || ''
      },
      statutory: {
        gstin: profile?.statutory?.gstin || '',
        pan: profile?.statutory?.pan || '',
        bankAccountHolder: profile?.statutory?.bankAccountHolder || '',
        bankAccountNumber: profile?.statutory?.bankAccountNumber || '',
        ifsc: profile?.statutory?.ifsc || ''
      },
      admin: {
        employeeCode: profile?.admin?.employeeCode || '',
        name: profile?.admin?.name || this.adminName || '',
        phone: profile?.admin?.phone || this.adminMobile || '',
        email: profile?.admin?.email || '',
        designation: profile?.admin?.designation || ''
      }
    });
  }

  switchTab(tab: 'overview' | 'edit'): void {
    this.activeTab = tab;
    this.successMsg = '';
    this.errorMsg = '';
    this.serverFieldErrors = [];
  }

  getFormattedAddress(): string {
    const addr = this.cachedProfile?.address;
    if (!addr) return '';
    return [addr.line1, addr.line2, addr.landmark, addr.city, addr.district, addr.state, addr.postalCode, addr.country]
      .filter((v: any) => Boolean(v && String(v).trim()))
      .join(', ');
  }

  getHospitalTypeName(): string {
    const type = this.cachedProfile?.hospitalDetails?.typeId ?? this.cachedProfile?.hospitalDetails?.type;
    if (type === null || type === undefined || type === '') return '';
    return this.hospitalTypes.find(item => String(item.id) === String(type))?.name || String(type);
  }

  private buildPartialPayload(): any {
    const raw = this.editForm.getRawValue();
    const payload: any = {};

    const cleanSection = (obj: Record<string, any>, upperKeys: string[] = [], numKeys: string[] = []): Record<string, any> | null => {
      const out: Record<string, any> = {};
      Object.entries(obj || {}).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        const str = String(v).trim();
        if (str === '') return;
        if (numKeys.includes(k)) {
          const n = Number(str);
          if (!isNaN(n) && n > 0) out[k] = n;
        } else if (upperKeys.includes(k)) {
          out[k] = str.toUpperCase();
        } else {
          out[k] = str;
        }
      });
      return Object.keys(out).length > 0 ? out : null;
    };

    const hd = cleanSection(raw.hospitalDetails, [], ['typeId', 'yearOfEstablishment']);
    if (hd) payload.hospitalDetails = hd;

    const addr = cleanSection(raw.address);
    if (addr) payload.address = addr;

    const contact = cleanSection(raw.contact);
    if (contact) payload.contact = contact;

    const lic = cleanSection(raw.license);
    if (lic) payload.license = lic;

    const stat = cleanSection(raw.statutory, ['gstin', 'pan', 'ifsc']);
    if (stat) payload.statutory = stat;

    const adm = cleanSection(raw.admin);
    if (adm) payload.admin = adm;

    return payload;
  }

  submitPartialUpdate(isRetryAfterRefresh = false): void {
    this.successMsg = '';
    this.errorMsg = '';
    this.serverFieldErrors = [];
    this.editForm.markAllAsTouched();

    if (this.editForm.invalid) {
      this.errorMsg = 'Please fix the invalid field values before saving.';
      return;
    }

    const payload = this.buildPartialPayload();
    if (Object.keys(payload).length === 0) {
      this.errorMsg = 'Enter at least one field to update.';
      return;
    }

    this.isSaving = true;
    const token = localStorage.getItem('accessToken') || '';

    this.webApiService.UpdateHospitalDetails(payload, token).subscribe({
      next: (res: any) => {
        this.isSaving = false;
        const data = res?.data || {};
        if (!res || res.success === false) {
          this.errorMsg = res?.message || 'Failed to update hospital details.';
          return;
        }

        if (data.hospitalId) this.hospitalId = data.hospitalId;
        if (data.hospitalName) this.hospitalName = data.hospitalName;
        if (data.registrationNumber) this.registrationNumber = data.registrationNumber;
        if (data.operationalStatus) this.operationalStatus = data.operationalStatus;
        if (data.employeeId) this.employeeId = data.employeeId;
        if (payload.admin?.name) this.adminName = payload.admin.name;

        const mergedProfile = {
          ...this.cachedProfile,
          hospitalId: this.hospitalId,
          employeeId: this.employeeId,
          operationalStatus: this.operationalStatus,
          hospitalDetails: { ...(this.cachedProfile?.hospitalDetails || {}), ...(payload.hospitalDetails || {}) },
          address: { ...(this.cachedProfile?.address || {}), ...(payload.address || {}) },
          contact: { ...(this.cachedProfile?.contact || {}), ...(payload.contact || {}) },
          license: { ...(this.cachedProfile?.license || {}), ...(payload.license || {}) },
          statutory: { ...(this.cachedProfile?.statutory || {}), ...(payload.statutory || {}) },
          admin: { ...(this.cachedProfile?.admin || {}), ...(payload.admin || {}) }
        };
        this.cachedProfile = mergedProfile;

        try {
          if (this.hospitalName) localStorage.setItem('hospitalName', this.hospitalName);
          if (this.adminName) localStorage.setItem('hospitalAdminName', this.adminName);
          if (this.hospitalId) localStorage.setItem(`hospital_profile_${this.hospitalId}`, JSON.stringify(mergedProfile));
          if (this.adminMobile) localStorage.setItem(`hospital_profile_${this.adminMobile}`, JSON.stringify(mergedProfile));
          localStorage.setItem('hospitalPortalState', JSON.stringify({
            hospitalId: this.hospitalId,
            employeeId: this.employeeId,
            hospitalName: this.hospitalName,
            hospitalProfile: mergedProfile,
            operationalStatus: this.operationalStatus,
            role: 'HOSPITAL_ADMIN'
          }));
        } catch {}

        this.successMsg = data?.registrationMessage || res?.message || 'Hospital updated successfully.';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (err: any) => {
        if (err?.status === 401 && !isRetryAfterRefresh) {
          const refreshToken = localStorage.getItem('refreshToken') || '';
          if (refreshToken) {
            this.webApiService.RefreshUserServiceToken(refreshToken).subscribe({
              next: (refRes: any) => {
                const refData = refRes?.data || refRes;
                const newAccess = refData?.accessToken;
                const newRefresh = refData?.refreshToken;
                if (newAccess) {
                  localStorage.setItem('accessToken', newAccess);
                  if (newRefresh) localStorage.setItem('refreshToken', newRefresh);
                  this.submitPartialUpdate(true);
                  return;
                }
                this.isSaving = false;
                this.errorMsg = 'Session expired. Please sign in again.';
              },
              error: () => {
                this.isSaving = false;
                this.errorMsg = 'Session expired. Please sign in again.';
              }
            });
            return;
          }
        }

        this.isSaving = false;
        const body = err?.error;
        this.errorMsg = body?.message || err?.message || 'Failed to update hospital details.';
        if (body?.validationErrors && typeof body.validationErrors === 'object') {
          this.serverFieldErrors = Object.entries(body.validationErrors).map(([field, msg]) => ({
            field,
            message: String(msg)
          }));
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  refreshSessionToken(): void {
    const refreshToken = (localStorage.getItem('refreshToken') || '').trim();
    if (!refreshToken) {
      this.errorMsg = 'No refresh token available in this session.';
      return;
    }

    this.isRefreshingToken = true;
    this.successMsg = '';
    this.errorMsg = '';

    this.webApiService.RefreshUserServiceToken(refreshToken).subscribe({
      next: (res: any) => {
        this.isRefreshingToken = false;
        const data = res?.data || res;
        if (data?.accessToken) {
          localStorage.setItem('accessToken', data.accessToken);
          if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
          if (data.expiresIn != null) localStorage.setItem('expiresIn', String(data.expiresIn));
          this.successMsg = res?.message || 'Access token refreshed successfully.';
        } else {
          this.errorMsg = res?.message || 'Unable to refresh access token.';
        }
      },
      error: (err: any) => {
        this.isRefreshingToken = false;
        this.errorMsg = err?.error?.message || 'Failed to refresh session token. Please sign in again.';
      }
    });
  }

  logoutHospitalSession(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;
    const token = localStorage.getItem('accessToken') || '';
    if (token) {
      this.webApiService.LogoutHospitalAdmin(token).subscribe({
        next: () => this.clearHospitalSession(),
        error: () => this.clearHospitalSession()
      });
    } else {
      this.clearHospitalSession();
    }
  }

  private clearHospitalSession(): void {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('tokenType');
    localStorage.removeItem('expiresIn');
    localStorage.removeItem('userRole');
    localStorage.removeItem('hospitalPortalState');
    localStorage.removeItem('hospitalId');
    localStorage.removeItem('employeeId');
    localStorage.removeItem('hospitalName');
    localStorage.removeItem('hospitalAdminName');
    localStorage.removeItem('hospitalAdminMobile');
    localStorage.removeItem('hospitalCountryCode');
    this.isLoggingOut = false;
    this.router.navigate(['/pages/login-boxed'], { queryParams: { portal: 'hospital' } });
  }
}
