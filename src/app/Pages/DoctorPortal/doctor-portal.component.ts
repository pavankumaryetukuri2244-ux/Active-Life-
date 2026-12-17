import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import {
  clearTabSession,
  getTabSessionItem,
  setTabSessionItem
} from '../../core/utils/tab-session.util';
import {
  ConsultationRecord,
  DoctorDashboardResponse,
  DoctorProfileData,
  MasterDataResponse
} from '../../core/models/doctor-api.models';

export interface DoctorOnboardingStep {
  label: string;
  completed: boolean;
}

export interface DoctorPortalState {
  success?: boolean;
  message?: string;
  title?: string;
  registrationStatus?: string;
  isProfileVerified?: boolean;
  isProfileComplete?: boolean;
  steps?: DoctorOnboardingStep[];
}

@Component({
  selector: 'app-doctor-portal',
  templateUrl: './doctor-portal.component.html',
  standalone: true,
  imports: [CommonModule, RouterModule],
  styles: [`
    .dp-web-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      color: #0F172A;
    }

    .dp-light-hero-card {
      background: linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 55%, #F6F3FF 100%);
      border: 1px solid #E2E8F0;
      border-radius: 20px;
      padding: 24px 26px;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
      margin-bottom: 24px;
    }

    .dp-admin-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }

    .dp-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .dp-header-text {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-width: 0;
    }

    .dp-initials-badge {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      background: linear-gradient(135deg, #DBEAFE 0%, #EDE9FE 100%);
      border: 1px solid #C7D2FE;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.12);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 700;
      color: #4338CA;
      overflow: hidden;
      flex-shrink: 0;
    }

    .dp-hero-greeting {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #4F46E5;
      line-height: 1.25;
      margin: 0;
    }

    .dp-hero-name {
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.4px;
      line-height: 1.2;
      margin: 0;
      color: #0F172A !important;
    }

    .dp-header-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .dp-meta-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(255, 255, 255, 0.88);
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 8px 14px;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.03);
    }

    .dp-meta-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dp-meta-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #64748B;
      line-height: 1.2;
    }

    .dp-meta-value {
      font-size: 13.5px;
      font-weight: 600;
      color: #0F172A;
      line-height: 1.3;
      white-space: nowrap;
    }

    .dp-stat-card {
      background: #FFFFFF;
      border-radius: 14px;
      border: 1px solid #E2E8F0;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      height: 100%;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .dp-stat-card--blue {
      background: linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%);
      border-color: #DBEAFE;
    }

    .dp-stat-card--violet {
      background: linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 100%);
      border-color: #E9D5FF;
    }

    .dp-stat-card--sky {
      background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%);
      border-color: #BAE6FD;
    }

    .dp-stat-card--mint {
      background: linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%);
      border-color: #A7F3D0;
    }

    .dp-stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
    }

    .dp-kpi-label {
      font-size: 13.5px;
      font-weight: 500;
      color: #64748B;
      margin: 0 0 4px 0;
      white-space: nowrap;
    }

    .dp-kpi-num {
      font-size: 25px;
      font-weight: 700;
      line-height: 1.2;
      color: #1E293B;
      margin: 0;
    }

    .dp-stat-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dp-surface-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 22px 24px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }

    .dp-section-title {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
    }

    .dp-load-pill {
      flex: 1 1 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      font-size: 13px;
      font-weight: 600;
      color: #334155;
      text-align: center;
    }

    .dp-load-pill.active-low {
      background: #DCFCE7;
      border-color: #86EFAC;
      color: #166534;
    }

    .dp-load-pill.active-medium {
      background: #FEF3C7;
      border-color: #FCD34D;
      color: #92400E;
    }

    .dp-load-pill.active-full {
      background: #FEE2E2;
      border-color: #FCA5A5;
      color: #991B1B;
    }

    .dp-load-dot {
      width: 9px;
      height: 9px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    .dp-notif-count {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      background: #EF4444;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .dp-notif-row {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 13.5px;
      font-weight: 500;
      color: #92400E;
      cursor: pointer;
    }

    .dp-quick-tile {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 20px;
      display: flex;
      align-items: center;
      gap: 14px;
      cursor: pointer;
      box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
      transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }

    .dp-quick-tile:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.07);
      border-color: #BAE6FD;
    }

    .dp-quick-icon-box {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dp-quick-title {
      font-size: 14.5px;
      font-weight: 600;
      color: #0F172A;
      margin: 0;
    }

    .dp-quick-sub {
      font-size: 12.5px;
      color: #64748B;
      margin: 2px 0 0 0;
    }

    .dp-schedule-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      background: #F8FAFC;
      border: 1px solid #F1F5F9;
      border-radius: 14px;
      padding: 14px 16px;
      cursor: pointer;
    }

    .dp-schedule-row:hover {
      background: #F1F5F9;
      border-color: #E2E8F0;
    }

    .dp-avatar-square {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: #DBEAFE;
      color: #2563EB;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dp-status-pill {
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }

    .dp-status-upcoming { background: #DBEAFE; color: #1D4ED8; }
    .dp-status-completed { background: #DCFCE7; color: #15803D; }
    .dp-status-pending { background: #FEF3C7; color: #B45309; }
    .dp-status-rejected { background: #FEE2E2; color: #DC2626; }

    .dp-view-all-link {
      font-size: 13.5px;
      font-weight: 600;
      color: #0091CD;
      text-decoration: none;
      cursor: pointer;
    }

    .dp-verify-strip {
      background: #FFFFFF;
      border: 1px solid #DBEAFE;
      border-radius: 14px;
      padding: 16px 20px;
      margin-bottom: 24px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .dp-verify-step-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: #F1F5F9;
      color: #475569;
    }

    .dp-verify-step-chip.done {
      background: #DCFCE7;
      color: #15803D;
    }
  `]
})
export class DoctorPortalComponent implements OnInit {
  portalState: DoctorPortalState = {};
  steps: DoctorOnboardingStep[] = [];
  profile: DoctorProfileData | null = null;
  masterData: MasterDataResponse | null = null;
  dashboard: DoctorDashboardResponse | null = null;
  todaySchedule: ConsultationRecord[] = [];

  countryCode = '91';
  mobileNumber = '';
  isLoading = true;
  dashboardError = '';
  isLoggingOut = false;
  photoLoadFailed = false;

  constructor(
    private router: Router,
    public commonService: CommonService,
    private doctorService: DoctorService
  ) { }

  ngOnInit(): void {
    this.loadStoredSession();
    this.loadLiveDoctorDashboard();
  }

  private loadStoredSession(): void {
    this.countryCode = getTabSessionItem('doctorCountryCode') || '91';
    this.mobileNumber = getTabSessionItem('doctorMobile') || '';

    const rawState = getTabSessionItem('doctorPortalState');
    if (rawState) {
      try {
        const parsed = JSON.parse(rawState);
        this.portalState = parsed || {};
        this.steps = Array.isArray(parsed?.steps) ? parsed.steps : [];
      } catch {
        this.portalState = {};
        this.steps = [];
      }
    }
  }

  async loadLiveDoctorDashboard(): Promise<void> {
    this.isLoading = true;
    this.dashboardError = '';

    const [profileRes, dashRes, todayRes, masterRes] = await Promise.all([
      this.doctorService.getProfile(),
      this.doctorService.getConsultationsDashboard(),
      this.doctorService.getTodayConsultations(),
      this.doctorService.getAllMasterData()
    ]);

    if (masterRes.success && masterRes.data) {
      this.masterData = masterRes.data;
    }

    if (profileRes.success && profileRes.data) {
      this.profile = profileRes.data;
      const cleanMobile = (this.mobileNumber || '').replace(/\D/g, '');
      const localApproval =
        localStorage.getItem(`doctor_approved_${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_91${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_+91${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_${profileRes.data?.id}`);

      let regStatus = (profileRes.data.registrationStatus || this.portalState.registrationStatus || '').toUpperCase();
      if (localApproval === 'APPROVED') {
        regStatus = 'APPROVED';
      }

      const isApproved = regStatus === 'APPROVED' || Boolean(profileRes.data.isProfileVerified);

      if (regStatus) {
        this.portalState = {
          ...this.portalState,
          registrationStatus: regStatus,
          isProfileVerified: isApproved,
          isProfileComplete: regStatus !== 'NOT_REGISTERED'
        };
        setTabSessionItem('doctorPortalState', JSON.stringify(this.portalState));
      }

      if (!isApproved) {
        // Continue rendering doctor portal with status banner
      }
    }

    if (dashRes.success && dashRes.data) {
      this.dashboard = dashRes.data;
    } else if (dashRes.message) {
      this.dashboardError = dashRes.message;
    }

    if (todayRes.success && Array.isArray(todayRes.data) && todayRes.data.length > 0) {
      this.todaySchedule = todayRes.data;
    } else if (this.dashboard) {
      const merged = [
        ...(Array.isArray(this.dashboard.upcoming) ? this.dashboard.upcoming : []),
        ...(Array.isArray(this.dashboard.completed) ? this.dashboard.completed : [])
      ];
      this.todaySchedule = merged;
    } else {
      this.todaySchedule = [];
    }

    this.isLoading = false;
  }

  get displayName(): string {
    if (this.profile?.fullName) {
      return this.profile.fullName;
    }
    return this.formattedMobile ? `Doctor (${this.formattedMobile})` : 'Doctor Portal';
  }

  get doctorSpecialization(): string {
    if (!this.profile) {
      return '';
    }

    // 1. If specializationName is a valid string:
    if (typeof this.profile.specializationName === 'string') {
      const sName = this.profile.specializationName.trim();
      if (sName && sName !== '[object Object]') {
        return sName;
      }
    }

    // 2. If specialization is an object:
    const rawSpec = this.profile.specialization as any;
    if (rawSpec && typeof rawSpec === 'object') {
      const name = rawSpec.categoryName || rawSpec.name || rawSpec.specializationName || rawSpec.displayName;
      if (name && typeof name === 'string' && name.trim()) {
        return name.trim();
      }
    }

    // 3. If specialization is a valid string:
    if (typeof rawSpec === 'string') {
      const s = rawSpec.trim();
      if (s && s !== '[object Object]') {
        return s;
      }
    }

    // 4. Look up specializationId from master data:
    const specId = this.profile.specializationId || (typeof rawSpec === 'object' ? rawSpec?.id : null);
    if (specId != null && this.masterData?.specializations) {
      const found = this.masterData.specializations.find((item: any) => String(item.id) === String(specId));
      if (found?.categoryName) {
        return found.categoryName;
      }
    }

    // 5. Check department:
    const deptName = (this.profile as any)?.departmentName || (this.profile as any)?.department?.categoryName;
    if (typeof deptName === 'string' && deptName.trim()) {
      return deptName.trim();
    }

    // 6. Check qualification:
    if (typeof this.profile.qualification === 'string' && this.profile.qualification.trim()) {
      return this.profile.qualification.trim();
    }

    return 'General Medicine';
  }

  get displaySubtitle(): string {
    const spec = this.doctorSpecialization;
    const hosp = (this.profile?.hospitalName || '').trim();
    if (spec && hosp) {
      return `${spec} · ${hosp}`;
    }
    return spec || hosp || 'General Medicine';
  }

  get profilePhotoUrl(): string {
    return this.commonService.formatMediaUrl(this.profile?.profilePhotoUrl);
  }

  get doctorInitials(): string {
    const rawName = (this.profile?.fullName || '').replace(/^Dr\.?\s*/i, '').trim();
    if (!rawName) return 'DR';
    const parts = rawName.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  get greetingText(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  get formattedMobile(): string {
    const raw = (this.mobileNumber || this.profile?.mobileNumber || '').trim();
    if (!raw) return '';
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 10) {
      return `+${this.countryCode || '91'} ${digits}`;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+91 ${digits.slice(2)}`;
    }
    return raw.startsWith('+') ? raw : `+${this.countryCode || '91'} ${raw}`;
  }

  get activeRegistrationStatus(): string {
    return (this.profile?.registrationStatus || this.portalState.registrationStatus || 'NOT_REGISTERED').toUpperCase();
  }

  get formattedRegistrationStatus(): string {
    return this.activeRegistrationStatus
      .toLowerCase()
      .split('_')
      .map(part => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }

  get activeLoad(): 'LOW' | 'MEDIUM' | 'FULL' {
    const load = (this.dashboard?.appointmentLoad || '').toUpperCase();
    if (load === 'FULL') return 'FULL';
    if (load === 'MEDIUM') return 'MEDIUM';
    return 'LOW';
  }

  get liveNotifications(): Array<{ label: string; route: string }> {
    const items: Array<{ label: string; route: string }> = [];
    const pending = this.dashboard?.pendingAppointments || 0;
    const todayTotal = this.dashboard?.todayAppointments || 0;
    if (pending > 0) {
      items.push({ label: `${pending} Pending Consultation${pending > 1 ? 's' : ''}`, route: '/doctor/consult' });
    }
    if (todayTotal > 0) {
      items.push({ label: `${todayTotal} Scheduled Appointment${todayTotal > 1 ? 's' : ''} Today`, route: '/doctor/appointments' });
    }
    if (this.activeRegistrationStatus === 'NOT_REGISTERED') {
      items.push({ label: 'Review your clinical appointment settings', route: '/doctor/appointments' });
    } else if (this.activeRegistrationStatus === 'PENDING' || this.activeRegistrationStatus === 'REGISTERED') {
      items.push({ label: 'Doctor verification is currently under review', route: '/doctor' });
    } else if (this.activeRegistrationStatus === 'REJECTED') {
      items.push({ label: 'Profile review needs administrator review', route: '/doctor' });
    }
    return items;
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  signOut(): void {
    if (this.isLoggingOut) {
      return;
    }
    this.isLoggingOut = true;
    const token = getTabSessionItem('accessToken') || '';
    if (token) {
      this.commonService.LogoutDoctor(token).subscribe({
        next: () => this.clearDoctorSession(),
        error: () => this.clearDoctorSession()
      });
    } else {
      this.clearDoctorSession();
    }
  }

  private clearDoctorSession(): void {
    clearTabSession();
    this.isLoggingOut = false;
    this.router.navigate(['/pages/login-boxed']);
  }
}
