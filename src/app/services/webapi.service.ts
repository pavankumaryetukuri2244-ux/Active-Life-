import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { timeout, catchError, throwError, switchMap, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { getTabSessionItem } from '../core/utils/tab-session.util';

@Injectable({
  providedIn: 'root'
})
export class WebapiService {
  private readonly WebApi = environment.serviceUrl;

  constructor(
    public Http: HttpClient
  ) { }

  public getAuthHeaders(includeContentType: boolean = true): HttpHeaders {
    let headers = new HttpHeaders();
    if (includeContentType) {
      headers = headers.set('Content-Type', 'application/json');
    }
    const token = getTabSessionItem('accessToken');
    if (token && token !== 'null' && token !== 'undefined') {
      const cleanToken = token.replace(/^"(.*)"$/, '$1').trim();
      if (cleanToken.length > 0) {
        headers = headers.set('Authorization', cleanToken.startsWith('Bearer ') ? cleanToken : ('Bearer ' + cleanToken));
      }
    }
    return headers;
  }


  public LoginAdmin(body: { email: string; password: string }) {
    const url = `${this.WebApi}/api/v1/auth/login`;
    return this.Http.post<any>(url, body);
  }

  public GetDashboardStatistics() {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/dashboard`;
    return this.Http.post<any>(url, {}, { headers });
  }

  public GetAuditLogs() {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/audit-logs`;
    return this.Http.post<any>(url, {}, { headers });
  }

  public GetAuditLogsFiltered(filters: {
    page?: number;
    size?: number;
    search?: string;
    module?: string;
    status?: string;
    adminName?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: string;
    sortDirection?: string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/audit-logs`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public GetUsers() {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/users`;
    return this.Http.post<any>(url, {}, { headers });
  }

  public GetUsersFiltered(filters: {
    page?: number;
    size?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortDirection?: string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/users`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public UpdateUserStatus(userId: number, action: string) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/users/status`;
    return this.Http.post<any>(url, { userId, action }, { headers });
  }

  public GetPreventiveCare() {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/preventive-care`;
    return this.Http.post<any>(url, {}, { headers });
  }

  public AddPregnancyStage(body: {
    id?: number;
    weekRange: string;
    milestones: string;
    scan: string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/preventive-care/pregnancy-stage`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdatePregnancyStage(body: {
    id: number;
    weekRange: string;
    milestones: string;
    scan: string;
  }) {
    return this.AddPregnancyStage(body);
  }

  public TogglePregnancyStageStatus(stageId: number) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/preventive-care/pregnancy-stage/status?stageId=${stageId}`;
    return this.Http.post<any>(url, { stageId }, { headers });
  }

  public AddChildVaccine(body: {
    id?: number;
    vaccineName: string;
    description: string;
    numberOfDoses: number;
    recommendedAge: string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/preventive-care/child-vaccines`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdateChildVaccine(body: {
    id: number;
    vaccineName: string;
    description: string;
    numberOfDoses: number;
    recommendedAge: string;
  }) {
    return this.AddChildVaccine(body);
  }

  public AddPregnancyVaccine(body: {
    id?: number;
    vaccineName: string;
    recommendedTiming: string;
    description: string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/admin/preventive-care/add-pregnancy-vaccine`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdatePregnancyVaccine(body: {
    id: number;
    vaccineName: string;
    recommendedTiming: string;
    description: string;
  }) {
    return this.AddPregnancyVaccine(body);
  }

  public UploadContent(body: {
    id?: number;
    title?: string;
    category?: string;
    path?: string;
    level?: string;
    tags?: string;
    incrementView?: boolean;
    viewCount?: number;
    views?: number;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/content/upload`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdateContent(body: {
    id: number;
    title?: string;
    category?: string;
    path?: string;
    level?: string;
    tags?: string;
    incrementView?: boolean;
    viewCount?: number;
    views?: number;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/content/upload`;
    return this.Http.post<any>(url, body, { headers });
  }

  public IncrementContentView(id: number) {
    return this.UploadContent({ id: Number(id), incrementView: true });
  }

  public GetAllContent(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/content/all`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public ContentStatus(id: number, isActive?: boolean) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/content/status?contentId=${id}`;
    const payload: any = {
      contentId: id,
      id: id
    };
    if (isActive !== undefined) {
      payload.isActive = isActive;
      payload.status = isActive ? 'ACTIVE' : 'DISABLED';
      payload.action = isActive ? 'ENABLE' : 'DISABLE';
    }
    return this.Http.post<any>(url, payload, { headers });
  }

  public ToggleContentStatus(id: number, isActive?: boolean) {
    return this.ContentStatus(id, isActive);
  }

  public SendOtp(email: string, resendOtp: boolean = false) {
    const url = `${this.WebApi}/api/v1/admin/auth/send-otp`;
    return this.Http.post<any>(url, { email, resendOtp }).pipe(
      timeout(10000)
    );
  }

  /**
   * Role-based Send OTP API for Doctor Registration.
   * Targets /userservice/v1/auth/otp/send with role: 'DOCTOR'.
   */
  public SendDoctorOtp(body: {
    countryCode?: string;
    mobileNumber: string;
    purpose?: string;
    role?: string;
    resendOtp?: boolean;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/otp/send`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      purpose: body.purpose || 'REGISTER_PASSWORD',
      role: body.role || 'DOCTOR',
      resendOtp: Boolean(body.resendOtp)
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Role-based Verify OTP API for Doctor Registration.
   * Targets /userservice/v1/auth/otp/verify with role: 'DOCTOR'.
   */
  public VerifyDoctorOtp(body: {
    countryCode?: string;
    mobileNumber: string;
    otpCode: string;
    purpose?: string;
    role?: string;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/otp/verify`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      otpCode: body.otpCode,
      purpose: body.purpose || 'REGISTER_PASSWORD',
      role: body.role || 'DOCTOR'
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Role-based Register Password API for Doctor Registration.
   * Targets /userservice/v1/auth/register-password with role: 'DOCTOR'.
   */
  public RegisterDoctorPassword(body: {
    countryCode?: string;
    mobileNumber: string;
    password: string;
    confirmPassword: string;
    role?: string;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/register-password`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      password: body.password,
      confirmPassword: body.confirmPassword,
      role: body.role || 'DOCTOR'
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Role-based Reset Password API for Doctor Forgot/Reset Password flow.
   * Targets https://api.activelifedeveloper.com/userservice/v1/auth/reset-password with role: 'DOCTOR'.
   */
  public ResetDoctorPassword(body: {
    countryCode?: string;
    mobileNumber: string;
    newPassword: string;
    confirmPassword: string;
    role?: string;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/reset-password`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      newPassword: body.newPassword,
      confirmPassword: body.confirmPassword,
      role: body.role || 'DOCTOR'
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Doctor web login with mobile + password.
   * Targets /userservice/v1/auth/login/verify-password with role: 'DOCTOR'.
   */
  public LoginDoctorPassword(body: {
    countryCode?: string;
    mobileNumber: string;
    password: string;
    role?: string;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/login/verify-password`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      password: body.password,
      role: body.role || 'DOCTOR'
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Doctor / UserService session logout.
   * Targets /userservice/v1/auth/logout with Bearer access token.
   */
  public LogoutDoctor(token: string) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/logout`;
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });
    return this.Http.post<any>(url, {}, { headers }).pipe(
      timeout(10000)
    );
  }

  // ==========================================
  // Hospital Admin (UserService) Flow APIs
  // ==========================================

  /**
   * Step 1: Register Hospital & Provision HOSPITAL_ADMIN
   * Targets POST /userservice/v1/auth/register-hospital (Public)
   */
  public RegisterHospital(body: {
    hospitalDetails: {
      name: string;
      registrationNumber: string;
      typeId: number;
      yearOfEstablishment: number;
    };
    address: {
      line1: string;
      line2?: string;
      landmark?: string;
      city: string;
      district: string;
      state: string;
      country: string;
      postalCode: string;
    };
    contact: {
      primaryPhone: string;
      secondaryPhone?: string;
      email: string;
      website?: string;
      emergencyContact?: string;
    };
    license: {
      licenseNumber: string;
      validFrom: string;
      licenseExpiry: string;
      documentPath?: string;
    };
    statutory?: {
      gstin?: string;
      pan?: string;
      bankAccountHolder?: string;
      bankAccountNumber?: string;
      ifsc?: string;
    };
    admin: {
      employeeCode: string;
      name: string;
      phone: string;
      email: string;
      designation?: string;
      password: string;
      confirmPassword: string;
    };
    termsAccepted: boolean;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/register-hospital`;
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, body, { headers }).pipe(
      timeout(20000)
    );
  }

  /**
   * Step 2: Hospital Admin Login
   * Targets POST /userservice/v1/auth/login/verify-password with role: 'HOSPITAL_ADMIN'
   */
  public LoginHospitalAdmin(body: {
    countryCode?: string;
    mobileNumber: string;
    password: string;
    role?: string;
  }) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/login/verify-password`;
    const payload = {
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      password: body.password,
      role: body.role || 'HOSPITAL_ADMIN'
    };
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, payload, { headers }).pipe(
      timeout(15000)
    );
  }

  /** Fetch the signed-in hospital admin's bound hospital profile. */
  public GetHospitalAdminProfile() {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/hospital-admin/profile`;
    const headers = this.getAuthHeaders();
    return this.Http.post<any>(url, {}, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Step 3: Edit / Update Hospital Details (Partial update)
   * Targets POST /userservice/v1/auth/register-hospital/update (Bearer JWT)
   */
  public UpdateHospitalDetails(body: any, token?: string) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/register-hospital/update`;
    const rawToken = (token || getTabSessionItem('accessToken') || '').replace(/^"(.*)"$/, '$1').trim();
    const bearer = rawToken.startsWith('Bearer ') ? rawToken : `Bearer ${rawToken}`;
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': bearer
    });
    return this.Http.post<any>(url, body, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Step 4a: Send OTP for Hospital Admin (LOGIN or RESET_PASSWORD)
   */
  public SendHospitalOtp(body: {
    countryCode?: string;
    mobileNumber: string;
    purpose?: string;
    role?: string;
    resendOtp?: boolean;
  }) {
    return this.SendDoctorOtp({
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      purpose: body.purpose || 'RESET_PASSWORD',
      role: body.role || 'HOSPITAL_ADMIN',
      resendOtp: Boolean(body.resendOtp)
    });
  }

  /**
   * Step 4b: Verify OTP for Hospital Admin
   */
  public VerifyHospitalOtp(body: {
    countryCode?: string;
    mobileNumber: string;
    otpCode: string;
    purpose?: string;
    role?: string;
  }) {
    return this.VerifyDoctorOtp({
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      otpCode: body.otpCode,
      purpose: body.purpose || 'RESET_PASSWORD',
      role: body.role || 'HOSPITAL_ADMIN'
    });
  }

  /**
   * Step 4c: Reset Password for Hospital Admin
   */
  public ResetHospitalPassword(body: {
    countryCode?: string;
    mobileNumber: string;
    newPassword: string;
    confirmPassword: string;
    role?: string;
  }) {
    return this.ResetDoctorPassword({
      countryCode: body.countryCode || '91',
      mobileNumber: body.mobileNumber,
      newPassword: body.newPassword,
      confirmPassword: body.confirmPassword,
      role: body.role || 'HOSPITAL_ADMIN'
    });
  }

  /**
   * Step 5: Refresh expired accessToken using refreshToken
   * Targets POST /userservice/v1/auth/refresh-token
   */
  public RefreshUserServiceToken(refreshToken: string) {
    const baseUserService = (environment as any).userServiceUrl || 'https://api.activelifedeveloper.com/userservice';
    const url = `${baseUserService}/v1/auth/refresh-token`;
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return this.Http.post<any>(url, { refreshToken }, { headers }).pipe(
      timeout(15000)
    );
  }

  /**
   * Step 6: Logout Hospital Admin session (blacklists Bearer accessToken)
   */
  public LogoutHospitalAdmin(token: string) {
    return this.LogoutDoctor(token);
  }

  public VerifyOtp(email: string, otp: string) {
    const url = `${this.WebApi}/api/v1/admin/auth/verify-otp`;
    return this.Http.post<any>(url, { email, otp }).pipe(
      timeout(10000)
    );
  }

  public ResetPassword(body: { email: string; newPassword: string; confirmPassword: string }) {
    const url = `${this.WebApi}/api/v1/admin/auth/reset-password`;
    return this.Http.post<any>(url, body).pipe(
      timeout(10000)
    );
  }

  public Logout(token?: string) {
    const raw = token || getTabSessionItem('accessToken') || '';
    const cleanToken = raw.replace(/^"(.*)"$/, '$1').trim();
    const bearer = cleanToken.startsWith('Bearer ') ? cleanToken : ('Bearer ' + cleanToken);
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': bearer
    });
    const url = `${this.WebApi}/api/v1/auth/logout`;
    return this.Http.post<any>(url, {}, { headers });
  }

  // ==========================================
  // Health Awareness API Methods
  // ==========================================
  public GetHealthAwareness(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/health-content/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public CreateHealthAwareness(body: {
    title: string;
    category: string;
    description: string;
    id?: number | string;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/health-content/create`;
    const payload: any = {
      title: body.title,
      category: body.category,
      description: body.description
    };
    if (body.id !== undefined && body.id !== null && String(body.id).trim() !== '') {
      payload.id = Number(body.id);
    }
    return this.Http.post<any>(url, payload, { headers });
  }

  public SaveHealthAwareness(body: any) {
    return this.CreateHealthAwareness(body);
  }

  public ToggleHealthAwarenessStatus(id: number | string, isActive: boolean) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/health-content/toggle-status`;
    const payload = {
      id: Number(id),
      isActive: Boolean(isActive)
    };
    return this.Http.post<any>(url, payload, { headers });
  }

  public DeleteHealthAwareness(id: number | string) {
    return this.ToggleHealthAwarenessStatus(Number(id), false);
  }

  public GetHealthCategories(body: any = {}) {
    return this.GetMedicalCategories(body);
  }

  public GetMedicalCategories(body: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/masterdata/categories`;
    return this.Http.post<any>(url, body, { headers }).pipe(
      catchError((err: any) => {
        if (err?.status === 405) {
          return this.Http.get<any>(url, { headers });
        }
        return throwError(() => err);
      })
    );
  }

  public GetCategories(body: any = {}) {
    return this.GetMedicalCategories(body);
  }

  // ==========================================
  // Healthcare Champions API Methods
  // ==========================================
  public GetHealthcareChampions(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/healthcare-champions/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public CreateHealthcareChampion(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/healthcare-champions/create`;
    return this.Http.post<any>(url, body, { headers });
  }

  public SaveHealthcareChampion(body: any) {
    return this.CreateHealthcareChampion(body);
  }

  public ToggleHealthcareChampionStatus(id: number | string, isActive: boolean) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/healthcare-champions/toggle-status`;
    const payload = {
      id: Number(id),
      isActive: Boolean(isActive)
    };
    return this.Http.post<any>(url, payload, { headers });
  }

  public DeleteHealthcareChampion(id: number | string) {
    return this.ToggleHealthcareChampionStatus(Number(id), false);
  }

  // ==========================================
  // Home Remedies API Methods
  // ==========================================
  public GetHomeRemedies(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/home-remedies/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public CreateHomeRemedy(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/home-remedies/create`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdateHomeRemedy(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/home-remedies/create`;
    return this.Http.post<any>(url, body, { headers });
  }

  public SaveHomeRemedy(body: any) {
    return this.CreateHomeRemedy(body);
  }

  public ToggleHomeRemedyStatus(id: number | string, isActive: boolean) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/home-remedies/toggle-status`;
    const payload = {
      id: Number(id),
      isActive: Boolean(isActive)
    };
    return this.Http.post<any>(url, payload, { headers });
  }

  public DeleteHomeRemedy(id: number | string) {
    return this.ToggleHomeRemedyStatus(Number(id), false);
  }

  public GetHomeRemedyCategories(body: any = {}) {
    const url = `${this.WebApi}/admin/api/masterdata/home-remedy-categories`;
    const postHeaders = this.getAuthHeaders(true);
    const getHeaders = this.getAuthHeaders(false);
    return this.Http.post<any>(url, body, { headers: postHeaders }).pipe(
      switchMap((res: any) => {
        if (res && res.success === false) {
          return this.Http.get<any>(url, { headers: getHeaders });
        }
        return of(res);
      }),
      catchError(() => this.Http.get<any>(url, { headers: getHeaders }))
    );
  }

  // ==========================================
  // Support Groups API Methods
  // ==========================================
  public GetSupportGroups(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/support-groups/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public CreateSupportGroup(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/support-groups/save`;
    return this.Http.post<any>(url, body, { headers });
  }

  public UpdateSupportGroup(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/support-groups/save`;
    return this.Http.post<any>(url, body, { headers });
  }

  public SaveSupportGroup(body: any) {
    return this.CreateSupportGroup(body);
  }

  public ToggleSupportGroupStatus(id: number | string, isActive: boolean) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/support-groups/toggle-status`;
    const payload = {
      id: Number(id),
      isActive: Boolean(isActive)
    };
    return this.Http.post<any>(url, payload, { headers });
  }

  public DeleteSupportGroup(id: number | string) {
    return this.ToggleSupportGroupStatus(Number(id), false);
  }

  public JoinSupportGroupMember(groupId: string, memberData: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/api/v1/support-groups/join`;
    return this.Http.post<any>(url, { groupId, ...memberData }, { headers });
  }

  // ==========================================
  // Doctor Management API Methods
  // ==========================================
  public GetDoctors(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/doctors/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public EditDoctor(body: {
    id: number;
    fullName?: string;
    email?: string;
    mobileNumber?: string;
    gender?: string;
    hospitalName?: string;
    specializationId?: number;
    qualification?: string;
    address?: string;
    pinCode?: string;
    consultationFee?: number;
    [key: string]: any;
  }) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/doctors/edit`;
    return this.Http.post<any>(url, body, { headers });
  }

  public ToggleDoctorStatus(body: { id: number; isActive: boolean }) {
    const headers = this.getAuthHeaders();
    const payload = {
      id: Number(body.id),
      isActive: Boolean(body.isActive)
    };
    const url = `${this.WebApi}/admin/api/doctors/toggle-status`;
    return this.Http.post<any>(url, payload, { headers });
  }

  public GetDoctorAvailability(body: { id: number | string }) {
    const headers = this.getAuthHeaders();
    const payload = {
      id: Number(body.id)
    };
    const url = `${this.WebApi}/admin/api/doctors/availability/list`;
    console.log('[WebapiService] POST GetDoctorAvailability:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public UpdateDoctorAvailability(body: {
    id: number | string;
    day: string;
    open: boolean;
    sessions: Array<{
      startTime: string;
      endTime: string;
      hospitalId?: number;
      hospitalName?: string;
      location?: string;
    }>;
  }) {
    const headers = this.getAuthHeaders();
    const payload = {
      id: Number(body.id),
      day: String(body.day).toUpperCase().trim(),
      open: Boolean(body.open),
      sessions: Array.isArray(body.sessions) ? body.sessions.map((s: any) => ({
        startTime: String(s.startTime || '09:00').trim(),
        endTime: String(s.endTime || '12:00').trim(),
        hospitalId: Number(s.hospitalId) || 1
      })) : []
    };
    const url = `${this.WebApi}/admin/api/doctors/availability/update`;
    console.log('[WebapiService] POST UpdateDoctorAvailability:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public SaveDoctorAvailability(body: any) {
    if (body && body.day) {
      return this.UpdateDoctorAvailability(body);
    }
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/doctors/availability/update`;
    console.log('[WebapiService] POST SaveDoctorAvailability:', url, body);
    return this.Http.post<any>(url, body, { headers });
  }

  // ==========================================
  // Doctor Approval API Methods
  // ==========================================
  public GetDoctorApprovals(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/doctor-approvals/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public UpdateDoctorApprovalStatus(body: { id: number; status: 'APPROVED' | 'REJECTED'; rejectionReason?: string }) {
    const headers = this.getAuthHeaders();
    const payload: { id: number; status: 'APPROVED' | 'REJECTED'; rejectionReason?: string } = {
      id: Number(body.id),
      status: body.status
    };
    if (body.status === 'REJECTED') {
      payload.rejectionReason = (body.rejectionReason && body.rejectionReason.trim())
        ? body.rejectionReason.trim()
        : 'Application rejected by administrator';
    }
    const url = `${this.WebApi}/admin/api/doctor-approvals/update-status`;
    console.log('[WebapiService] POST UpdateDoctorApprovalStatus:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public VerifyDoctorDocument(body: { documentId: number | string; isVerified?: boolean;[key: string]: any }) {
    const headers = this.getAuthHeaders();
    const payload = {
      documentId: Number(body.documentId),
      isVerified: body.isVerified !== undefined ? Boolean(body.isVerified) : true
    };
    const url = `${this.WebApi}/admin/api/doctor-approvals/verify-document`;
    console.log('[WebapiService] POST VerifyDoctorDocument:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public StartDoctorReview(doctorId: number | string) {
    const headers = this.getAuthHeaders();
    const payload = {
      id: Number(doctorId)
    };
    const url = `${this.WebApi}/admin/api/doctor-approvals/start-review`;
    console.log('[WebapiService] POST StartDoctorReview:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public GetDocumentBlob(url: string) {
    const headers = this.getAuthHeaders(false);
    return this.Http.get(url, { headers, responseType: 'blob' });
  }

  // ==========================================
  // Appointment Management API Methods
  // ==========================================
  public GetAppointments(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/appointments/list`;
    const payload = (filters && typeof filters === 'object') ? filters : {};
    console.log('[WebapiService] POST GetAppointments:', url, payload);
    return this.Http.post<any>(url, payload, { headers });
  }

  public MarkAppointmentComplete(body: { id: number | string; appointmentId?: number | string; bookingReference?: string;[key: string]: any }) {
    const headers = this.getAuthHeaders();
    const numId = Number(body.id || body.appointmentId) || 1;
    const payload: any = {
      id: numId,
      appointmentId: numId,
      status: 'COMPLETED'
    };
    if (body.bookingReference) {
      payload.bookingReference = body.bookingReference;
    }
    const params = new HttpParams()
      .set('id', String(numId))
      .set('appointmentId', String(numId));

    const url = `${this.WebApi}/admin/api/appointments/mark-complete`;
    console.log('[WebapiService] POST MarkAppointmentComplete:', url, payload, params.toString());
    return this.Http.post<any>(url, payload, { headers, params });
  }

  public CancelAppointment(body: { id: number | string; appointmentId?: number | string; reason?: string }) {
    const headers = this.getAuthHeaders();
    const numId = Number(body.id || body.appointmentId) || 1;
    const reasonText = (body.reason && body.reason.trim()) ? body.reason.trim() : 'Cancelled by administrator';
    const payload: any = {
      id: numId,
      appointmentId: numId,
      reason: reasonText,
      cancellationReason: reasonText,
      status: 'CANCELLED'
    };
    const params = new HttpParams()
      .set('id', String(numId))
      .set('appointmentId', String(numId))
      .set('reason', reasonText);

    const url = `${this.WebApi}/admin/api/appointments/cancel`;
    console.log('[WebapiService] POST CancelAppointment:', url, payload, params.toString());
    return this.Http.post<any>(url, payload, { headers, params });
  }

  // ==========================================
  // Notification Management API Methods
  // ==========================================
  public GetNotifications(filters: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/notifications/list`;
    return this.Http.post<any>(url, filters, { headers });
  }

  public CreateNotification(body: any) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/notifications/create`;
    return this.Http.post<any>(url, body, { headers });
  }

  public GetTargetAudiences(body: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/masterdata/target-audiences`;
    return this.Http.post<any>(url, body, { headers }).pipe(
      catchError((err: any) => {
        if (err?.status === 405) {
          return this.Http.get<any>(url, { headers });
        }
        return throwError(() => err);
      })
    );
  }

  // ==========================================
  // Analytics API Methods
  // ==========================================
  public GetAnalytics(body: any = {}) {
    const headers = this.getAuthHeaders();
    const url = `${this.WebApi}/admin/api/analytics`;
    return this.Http.post<any>(url, body, { headers });
  }
}
