import { Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { WebapiService } from '../../services/webapi.service';
import { DoctorService, HospitalLicenseStatus } from '../../services/doctor.service';
import { ConsultationRecord, DoctorDashboardResponse, DoctorProfileData } from '../../core/models/doctor-api.models';
import {
  clearTabSession,
  getTabSessionItem,
  setTabSessionItem
} from '../../core/utils/tab-session.util';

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

    .hp-light-hero-card {
      background: linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 55%, #F6F3FF 100%);
      border: 1px solid #E2E8F0;
      border-radius: 20px;
      padding: 24px 26px;
      box-shadow: 0 4px 18px rgba(15, 23, 42, 0.04);
      margin-bottom: 24px;
    }

    .hp-admin-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }

    .hp-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }

    .hp-header-text {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 2px;
      min-width: 0;
    }

    .hp-hospital-badge {
      width: 56px;
      height: 56px;
      border-radius: 14px;
      background: linear-gradient(135deg, #DBEAFE 0%, #EDE9FE 100%);
      border: 1px solid #C7D2FE;
      color: #4338CA;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(99, 102, 241, 0.12);
    }

    .hp-hero-greeting {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #4F46E5;
      line-height: 1.25;
      margin: 0;
    }

    .hp-admin-title {
      font-size: 24px;
      font-weight: 700;
      margin: 0;
      color: #0F172A !important;
      letter-spacing: -0.4px;
      line-height: 1.2;
      text-transform: capitalize;
    }

    .hp-admin-subtitle {
      font-size: 12.5px;
      font-weight: 500;
      color: #64748B;
      margin: 2px 0 0 0;
    }

    .hp-header-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
    }

    .hp-meta-chip {
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(255, 255, 255, 0.88);
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 8px 14px;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.03);
    }

    .hp-meta-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .hp-meta-label {
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: #64748B;
      line-height: 1.2;
    }

    .hp-meta-value {
      font-size: 13.5px;
      font-weight: 600;
      color: #0F172A;
      line-height: 1.3;
      white-space: nowrap;
    }

    .hp-appt-card {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .hp-appt-title {
      font-size: 20px;
      font-weight: 700;
      margin: 0;
      color: #0F172A;
      letter-spacing: -0.3px;
    }

    .hp-appt-subtitle {
      font-size: 14px;
      font-weight: 400;
      color: #64748B;
      margin: 4px 0 0 0;
    }

    .hp-appt-metric-label {
      font-size: 13.5px;
      font-weight: 600;
      color: #64748B;
      margin-bottom: 4px;
    }

    .hp-appt-metric-val {
      font-size: 28px;
      font-weight: 700;
      line-height: 1.2;
    }

    .hp-appt-section-heading {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
      margin-bottom: 12px;
      letter-spacing: -0.2px;
    }

    .hp-appt-item-name {
      font-size: 15.5px;
      font-weight: 700;
      color: #0F172A;
      line-height: 1.3;
    }

    .hp-appt-item-meta {
      font-size: 13.5px;
      font-weight: 500;
      color: #64748B;
      margin-top: 2px;
    }

    .hp-appt-table-wrap {
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      overflow: hidden;
      background: #FFFFFF;
    }

    .hp-appt-table {
      --bs-table-bg: #FFFFFF;
      --bs-table-accent-bg: #FFFFFF;
      --bs-table-hover-bg: #F8FAFC;
      --bs-table-hover-color: #0F172A;
      --bs-table-border-color: #F1F5F9;
      font-size: 14.5px;
      margin-bottom: 0;
    }

    .hp-appt-table thead th {
      background-color: #F8FAFC !important;
      color: #475569 !important;
      border-bottom: 1px solid #E2E8F0 !important;
      font-size: 13.5px;
      font-weight: 700;
      padding: 13px 16px;
      letter-spacing: 0.1px;
      white-space: nowrap;
    }

    .hp-appt-table tbody tr {
      background-color: #FFFFFF !important;
      transition: background-color 0.15s ease;
    }

    .hp-appt-table tbody tr:hover > td {
      background-color: #F8FAFC !important;
      box-shadow: none !important;
    }

    .hp-appt-table tbody td {
      background-color: transparent !important;
      border-bottom: 1px solid #F1F5F9 !important;
      font-size: 14.5px;
      font-weight: 500;
      color: #1E293B;
      padding: 14px 16px;
    }

    .hp-appt-table tbody tr:last-child td {
      border-bottom: none !important;
    }

    .hp-status-pill {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: #F0F9FF;
      color: #0369A1;
      border: 1px solid #DBEAFE;
      letter-spacing: 0.2px;
    }

    .hp-appt-table tbody td.hp-appt-complaint {
      font-size: 12.5px;
      font-weight: 500;
      color: #475569;
    }

    .hp-status-pill--completed {
      background: #ECFDF5;
      color: #047857;
      border: 1px solid #D1FAE5;
    }

    .hp-admin-stat-card {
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

    .hp-admin-stat-card--blue {
      background: linear-gradient(135deg, #FFFFFF 0%, #EFF6FF 100%);
      border-color: #DBEAFE;
    }

    .hp-admin-stat-card--violet {
      background: linear-gradient(135deg, #FFFFFF 0%, #F5F3FF 100%);
      border-color: #E9D5FF;
    }

    .hp-admin-stat-card--sky {
      background: linear-gradient(135deg, #FFFFFF 0%, #F0F9FF 100%);
      border-color: #BAE6FD;
    }

    .hp-admin-stat-card--mint {
      background: linear-gradient(135deg, #FFFFFF 0%, #ECFDF5 100%);
      border-color: #A7F3D0;
    }

    .hp-admin-stat-card--rose {
      background: linear-gradient(135deg, #FFFFFF 0%, #FEF2F2 100%);
      border-color: #FECACA;
    }

    .hp-admin-stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
    }

    .hp-admin-stat-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .hp-admin-label {
      font-size: 13.5px;
      font-weight: 500;
      color: #64748B;
      margin: 0;
      white-space: nowrap;
    }

    .hp-admin-val {
      font-size: 25px;
      font-weight: 700;
      color: #1E293B;
      margin: 0;
      line-height: 1.2;
      word-break: break-word;
    }

    .hp-admin-val--reg {
      font-size: 18px;
      letter-spacing: -0.2px;
    }

    .hp-admin-val--active {
      font-size: 20px;
      color: #059669;
    }

    .hp-admin-val--inactive {
      font-size: 20px;
      color: #DC2626;
    }

    .hp-admin-icon-box {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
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

    .hp-hosp-dropdown {
      position: relative;
      width: 100%;
    }

    .hp-hosp-trigger {
      width: 100%;
      min-height: 43px;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 9px 13px;
      font-size: 14px;
      color: #0F172A;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }

    .hp-hosp-trigger.open,
    .hp-hosp-trigger:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
      outline: none;
    }

    .hp-hosp-panel {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
      z-index: 50;
      overflow: hidden;
    }

    .hp-hosp-search-wrap {
      padding: 8px;
      border-bottom: 1px solid #E2E8F0;
      background: #F8FAFC;
    }

    .hp-hosp-list {
      max-height: 220px;
      overflow-y: auto;
      padding: 4px;
    }

    .hp-hosp-opt {
      width: 100%;
      border: 0;
      background: transparent;
      text-align: left;
      padding: 8px 10px;
      border-radius: 7px;
      font-size: 13.5px;
      color: #0F172A;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .hp-hosp-opt:hover {
      background: #EFF6FF;
      color: #0369A1;
    }

    .hp-hosp-opt.active {
      background: #E0F2FE;
      color: #0369A1;
      font-weight: 600;
    }
  `]
})
export class HospitalPortalComponent implements OnInit, OnDestroy {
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
  isLoadingHospitalProfile = false;
  hospitalProfileLoadError = '';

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

  // Hospital License Status, 10s Expiry Warning Popup & Renewal
  licenseStatus: HospitalLicenseStatus | null = null;
  isCheckingLicense = true;
  licenseCheckError = '';
  showExpiringWarningModal = false;
  warningSecondsLeft = 10;
  showManualRenewalModal = false;
  renewalExpiryDate = '';
  renewalFile: File | null = null;
  renewalFileName = '';
  isRenewingLicense = false;
  renewalErrorMsg = '';
  renewalSuccessMsg = '';
  private warningTimer: any = null;
  private warningCountdownInterval: any = null;

  masterHospitals: Array<{ id: number; hospitalName: string; location?: string | null }> = [];
  isLoadingHospitals = false;
  hospitalLoadError = '';
  isHospitalDropdownOpen = false;
  hospitalSearchTerm = '';

  hospitalTypes: Array<{ id: number; name: string }> = [];
  isLoadingHospitalTypes = false;
  hospitalTypeLoadError = '';
  isHospitalTypeDropdownOpen = false;
  hospitalTypeSearchTerm = '';

  currentYear = new Date().getFullYear();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private webApiService: WebapiService,
    private doctorService: DoctorService,
    private elRef: ElementRef
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.isHospitalDropdownOpen && !this.elRef.nativeElement.querySelector('.hp-hosp-dropdown')?.contains(event.target as Node)) {
      this.isHospitalDropdownOpen = false;
    }
    if (this.isHospitalTypeDropdownOpen && !this.elRef.nativeElement.querySelector('.hp-type-dropdown')?.contains(event.target as Node)) {
      this.isHospitalTypeDropdownOpen = false;
    }
  }

  get filteredMasterHospitals(): Array<{ id: number; hospitalName: string; location?: string | null }> {
    const q = (this.hospitalSearchTerm || '').trim().toLowerCase();
    if (!q) return this.masterHospitals;
    return this.masterHospitals.filter(h => (h.hospitalName || '').toLowerCase().includes(q));
  }

  get selectedEditHospitalName(): string {
    return String(this.editForm?.get('hospitalDetails.name')?.value || '').trim();
  }

  toggleHospitalDropdown(): void {
    if (this.isLoadingHospitals && !this.masterHospitals.length) return;
    this.isHospitalTypeDropdownOpen = false;
    this.isHospitalDropdownOpen = !this.isHospitalDropdownOpen;
    if (this.isHospitalDropdownOpen) {
      this.hospitalSearchTerm = '';
    }
  }

  selectMasterHospital(hospitalName: string): void {
    this.editForm.get('hospitalDetails.name')?.setValue(hospitalName);
    this.editForm.get('hospitalDetails.name')?.markAsDirty();
    this.editForm.get('hospitalDetails.name')?.markAsTouched();
    this.isHospitalDropdownOpen = false;
    this.hospitalSearchTerm = '';
  }

  get filteredHospitalTypes(): Array<{ id: number; name: string }> {
    const q = (this.hospitalTypeSearchTerm || '').trim().toLowerCase();
    if (!q) return this.hospitalTypes;
    return this.hospitalTypes.filter(t => (t.name || '').toLowerCase().includes(q));
  }

  get selectedHospitalTypeLabel(): string {
    const rawId = this.editForm?.get('hospitalDetails.typeId')?.value;
    if (rawId !== null && rawId !== undefined && String(rawId).trim() !== '') {
      const matched = this.hospitalTypes.find(t => String(t.id) === String(rawId));
      if (matched?.name) return matched.name;
      const apiTypeName = String(
        this.cachedProfile?.hospitalDetails?.typeName ||
        this.cachedProfile?.hospitalDetails?.hospitalTypeName ||
        this.cachedProfile?.hospitalTypeName ||
        ''
      ).trim();
      if (apiTypeName) return apiTypeName;
    }
    return '';
  }

  toggleHospitalTypeDropdown(): void {
    if (this.isLoadingHospitalTypes && !this.hospitalTypes.length) return;
    this.isHospitalDropdownOpen = false;
    this.isHospitalTypeDropdownOpen = !this.isHospitalTypeDropdownOpen;
    if (this.isHospitalTypeDropdownOpen) {
      this.hospitalTypeSearchTerm = '';
    }
  }

  selectHospitalType(item: { id: number; name: string }): void {
    this.editForm.get('hospitalDetails.typeId')?.setValue(item.id);
    this.editForm.get('hospitalDetails.typeId')?.markAsDirty();
    this.editForm.get('hospitalDetails.typeId')?.markAsTouched();
    this.isHospitalTypeDropdownOpen = false;
    this.hospitalTypeSearchTerm = '';
  }

  async loadMasterHospitalTypes(): Promise<void> {
    this.isLoadingHospitalTypes = true;
    this.hospitalTypeLoadError = '';
    const res = await this.doctorService.getMasterDataHospitalTypes();
    this.isLoadingHospitalTypes = false;
    const apiList = (res.success && Array.isArray(res.data)) ? res.data : [];

    // Keep only API-sourced types (merge master-data/all list + hospital profile API type if returned)
    const merged = [...apiList];
    const profileTypeId = Number(
      this.cachedProfile?.hospitalDetails?.typeId ??
      this.cachedProfile?.hospitalDetails?.hospitalTypeId ??
      this.cachedProfile?.hospitalTypeId ??
      0
    );
    const profileTypeName = String(
      this.cachedProfile?.hospitalDetails?.typeName ??
      this.cachedProfile?.hospitalDetails?.hospitalTypeName ??
      this.cachedProfile?.hospitalTypeName ??
      ''
    ).trim();
    if (profileTypeId > 0 && profileTypeName && !merged.some(t => Number(t.id) === profileTypeId)) {
      merged.push({ id: profileTypeId, name: profileTypeName });
    }

    this.hospitalTypes = merged;
    if (!res.success || merged.length === 0) {
      this.hospitalTypeLoadError = !res.success
        ? (res.message || 'Unable to load hospital types from master-data API.')
        : '';
    }
  }

  async loadMasterHospitals(): Promise<void> {
    this.isLoadingHospitals = true;
    this.hospitalLoadError = '';
    const res = await this.doctorService.getMasterDataHospitals();
    this.isLoadingHospitals = false;
    if (res.success && Array.isArray(res.data)) {
      const seen = new Set<string>();
      this.masterHospitals = res.data.filter(h => {
        const name = (h?.hospitalName || '').trim();
        if (!name) return false;
        const key = name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    } else {
      this.masterHospitals = [];
      this.hospitalLoadError = res.message || 'Unable to load hospital names.';
    }
  }

  ngOnInit(): void {
    this.route.data.subscribe(data => {
      this.isProfilePage = data['mode'] === 'edit';
      this.activeTab = 'overview';
    });

    this.initEditForm();
    this.loadSessionAndCachedProfile();
    this.loadHospitalProfile();
    this.loadMasterHospitals();
    this.loadMasterHospitalTypes();
    this.checkHospitalLicenseStatus();
  }

  ngOnDestroy(): void {
    this.clearWarningTimers();
  }

  private clearWarningTimers(): void {
    if (this.warningTimer) {
      clearTimeout(this.warningTimer);
      this.warningTimer = null;
    }
    if (this.warningCountdownInterval) {
      clearInterval(this.warningCountdownInterval);
      this.warningCountdownInterval = null;
    }
  }

  async checkHospitalLicenseStatus(): Promise<void> {
    this.isCheckingLicense = true;
    this.licenseCheckError = '';
    const res = await this.doctorService.getHospitalLicenseStatus(true);
    this.isCheckingLicense = false;

    if (!res.success || !res.data) {
      this.licenseCheckError = res.message || 'Unable to check hospital license status.';
      if (this.doctorService.currentHospitalLicenseStatus?.licenseExpired) {
        this.licenseStatus = this.doctorService.currentHospitalLicenseStatus;
        return;
      }
      if (!this.isProfilePage) {
        this.loadDoctorsAndDashboardMetrics();
      }
      return;
    }

    this.licenseStatus = res.data;
    if (res.data.licenseExpired) {
      this.showExpiringWarningModal = false;
      this.clearWarningTimers();
      return;
    }

    if (!this.isProfilePage) {
      this.loadDoctorsAndDashboardMetrics();
      if (res.data.warningRequired) {
        this.openExpiringSoonPopup();
      } else {
        this.showExpiringWarningModal = false;
        this.clearWarningTimers();
      }
    }
  }

  private openExpiringSoonPopup(): void {
    this.clearWarningTimers();
    this.warningSecondsLeft = 10;
    this.showExpiringWarningModal = true;
    this.warningCountdownInterval = setInterval(() => {
      if (this.warningSecondsLeft > 1) {
        this.warningSecondsLeft--;
      }
    }, 1000);
    this.warningTimer = setTimeout(() => {
      this.closeExpiringSoonPopup();
    }, 10000);
  }

  closeExpiringSoonPopup(): void {
    this.showExpiringWarningModal = false;
    this.clearWarningTimers();
  }

  openManualRenewalFromWarning(): void {
    this.closeExpiringSoonPopup();
    this.renewalErrorMsg = '';
    this.renewalSuccessMsg = '';
    this.showManualRenewalModal = true;
  }

  closeManualRenewalModal(): void {
    this.showManualRenewalModal = false;
    this.renewalErrorMsg = '';
  }

  getTomorrowDateStr(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  getTodayDateStr(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  get daysUntilLicenseExpiry(): number | null {
    const rawExpiry = (this.licenseStatus?.licenseExpiry || '').trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawExpiry);
    if (!match) return null;
    const expiryDate = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const now = new Date();
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((expiryDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
  }

  get licenseWarningTitle(): string {
    const days = this.daysUntilLicenseExpiry;
    if (days === 0) return 'License Expires Today';
    if (days === 1) return 'License Expiring Tomorrow';
    return 'License Expiring Soon';
  }

  get licenseWarningMessage(): string {
    const expiry = this.licenseStatus?.licenseExpiry || '';
    const days = this.daysUntilLicenseExpiry;
    if (days === 0) {
      return `Your hospital license expires today (${expiry}). Starting tomorrow, portal modules (Doctors, Block Dates, Consultations, Weekly Schedule, Patients, and Profile) will be locked until you renew your license.`;
    }
    if (days === 1) {
      return `Your hospital license expires tomorrow (${expiry}). Please renew your license today to avoid interruption of portal modules.`;
    }
    if (days != null && days > 1) {
      return `Your hospital license expires on ${expiry} (in ${days} days — within 1 month). Please renew your license before the expiry date to avoid interruption of portal modules.`;
    }
    return 'Your hospital license is expiring soon. Please renew your license before the expiry date to avoid interruption of portal modules.';
  }

  onRenewalFileSelected(event: any): void {
    this.renewalErrorMsg = '';
    const file: File | undefined = event?.target?.files?.[0];
    if (!file) {
      this.renewalFile = null;
      this.renewalFileName = '';
      return;
    }
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const nameLower = (file.name || '').toLowerCase();
    const validExt = nameLower.endsWith('.pdf') || nameLower.endsWith('.jpg') || nameLower.endsWith('.jpeg') || nameLower.endsWith('.png');
    if ((!allowedTypes.includes(file.type) && !validExt) || file.size <= 0) {
      this.renewalFile = null;
      this.renewalFileName = '';
      this.renewalErrorMsg = 'Please select a non-empty PDF, JPEG, or PNG license document.';
      return;
    }
    this.renewalFile = file;
    this.renewalFileName = file.name;
  }

  async submitLicenseRenewal(): Promise<void> {
    this.renewalErrorMsg = '';
    this.renewalSuccessMsg = '';

    const expiry = (this.renewalExpiryDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      this.renewalErrorMsg = 'Please select a valid license expiry date (YYYY-MM-DD).';
      return;
    }
    if (expiry <= this.getTodayDateStr()) {
      this.renewalErrorMsg = 'License expiry date must be strictly later than today.';
      return;
    }
    if (!this.renewalFile || this.renewalFile.size <= 0) {
      this.renewalErrorMsg = 'Please upload a non-empty PDF, JPEG, or PNG license document.';
      return;
    }

    this.isRenewingLicense = true;
    const res = await this.doctorService.renewHospitalLicense(expiry, this.renewalFile);
    this.isRenewingLicense = false;

    if (!res.success || !res.data) {
      this.renewalErrorMsg = res.message || 'Failed to renew hospital license.';
      return;
    }

    this.licenseStatus = res.data;
    this.renewalExpiryDate = '';
    this.renewalFile = null;
    this.renewalFileName = '';
    this.showManualRenewalModal = false;
    this.renewalSuccessMsg = res.message || 'Hospital license renewed successfully.';

    if (!res.data.licenseExpired) {
      this.loadHospitalProfile();
      if (!this.isProfilePage) {
        this.loadDoctorsAndDashboardMetrics();
      }
      if (res.data.warningRequired) {
        this.openExpiringSoonPopup();
      } else {
        this.closeExpiringSoonPopup();
      }
    }
  }

  private loadHospitalProfile(): void {
    this.isLoadingHospitalProfile = true;
    this.hospitalProfileLoadError = '';
    this.webApiService.GetHospitalAdminProfile().subscribe({
      next: (res: any) => {
        this.isLoadingHospitalProfile = false;
        if (res?.success === false) {
          this.hospitalProfileLoadError = res?.message || 'Could not load the hospital profile.';
          return;
        }

        const responseData = res?.data ?? res;
        const profile = this.findHospitalProfile(responseData);
        if (!profile || typeof profile !== 'object') {
          this.hospitalProfileLoadError = 'The hospital profile response was empty.';
          return;
        }
        const backendHospitalId = responseData?.hospitalId ?? res?.hospitalId;
        const backendEmployeeId = responseData?.employeeId ?? responseData?.hospitalEmployeeId ?? res?.employeeId;
        const backendStatus = responseData?.operationalStatus ?? res?.operationalStatus;
        const backendRegNo = responseData?.registrationNumber ?? responseData?.registrationNo ?? res?.registrationNumber;
        this.applyHospitalProfile({
          ...profile,
          ...(backendHospitalId != null && profile.hospitalId == null ? { hospitalId: backendHospitalId } : {}),
          ...(backendEmployeeId != null && profile.employeeId == null ? { employeeId: backendEmployeeId } : {}),
          ...(backendStatus != null && profile.operationalStatus == null ? { operationalStatus: backendStatus } : {}),
          ...(backendRegNo != null && profile.registrationNumber == null ? { registrationNumber: backendRegNo } : {})
        });
      },
      error: (err: any) => {
        this.isLoadingHospitalProfile = false;
        this.hospitalProfileLoadError = err?.error?.message || err?.message || 'Could not load the hospital profile.';
      }
    });
  }

  private findHospitalProfile(value: any, depth = 0): any {
    if (!value || typeof value !== 'object' || depth > 5) return null;
    const sectionKeys = ['hospitalDetails', 'address', 'contact', 'license', 'statutory', 'admin', 'hospitalName', 'registrationNumber'];
    if (sectionKeys.some(key => value[key] !== undefined)) return value;
    const profileKeys = ['hospitalProfile', 'hospitalAdminProfile', 'profile', 'hospital', 'hospitalInfo', 'profileDetails', 'details', 'result', 'data'];
    for (const key of profileKeys) {
      const candidate = value[key];
      if (candidate && typeof candidate === 'object') {
        if (sectionKeys.some(section => candidate[section] !== undefined)) return candidate;
        const nested = this.findHospitalProfile(candidate, depth + 1);
        if (nested) return { ...candidate, ...nested };
        return candidate;
      }
    }
    return value;
  }

  private applyHospitalProfile(profile: any): void {
    const sections = ['hospitalDetails', 'address', 'contact', 'license', 'statutory', 'admin'];
    const normalized = { ...profile };
    const hospital = profile.hospitalDetails || profile.hospital || profile.hospitalInfo || profile;
    const admin = profile.admin || profile.hospitalAdmin || profile.adminDetails || {};
    const address = profile.address || profile.hospitalAddress || profile.addressDetails || {};
    const contact = profile.contact || profile.contactDetails || {};
    const license = profile.license || profile.licenseDetails || {};
    const statutory = profile.statutory || profile.statutoryDetails || profile.statutoryAndBanking || profile.bankDetails || profile.bankingDetails || {};
    const pickValue = (...values: any[]) => values.find(value => value !== null && value !== undefined && String(value).trim() !== '');
    const rawHospitalName = pickValue(
      profile.hospitalDetails?.name,
      profile.hospitalDetails?.hospitalName,
      profile.hospital?.name,
      profile.hospital?.hospitalName,
      profile.hospitalInfo?.name,
      profile.hospitalInfo?.hospitalName,
      profile.hospitalName
    );
    normalized.hospitalDetails = {
      ...hospital,
      name: rawHospitalName !== undefined ? rawHospitalName : (hospital !== profile ? hospital.name : undefined),
      registrationNumber: hospital.registrationNumber || hospital.registrationNo || hospital.hospitalRegistrationNumber || profile.registrationNumber || profile.registrationNo,
      typeId: hospital.typeId ?? hospital.hospitalTypeId ?? profile.hospitalTypeId,
      typeName: pickValue(hospital.typeName, hospital.hospitalTypeName, profile.hospitalTypeName, profile.typeName),
      yearOfEstablishment: hospital.yearOfEstablishment ?? hospital.establishedYear ?? profile.yearOfEstablishment
    };
    const apiTypeId = Number(normalized.hospitalDetails.typeId || 0);
    const apiTypeName = String(normalized.hospitalDetails.typeName || '').trim();
    if (apiTypeId > 0 && apiTypeName && !this.hospitalTypes.some(t => Number(t.id) === apiTypeId)) {
      this.hospitalTypes = [...this.hospitalTypes, { id: apiTypeId, name: apiTypeName }];
    }
    normalized.address = {
      ...address,
      line1: address.line1 || address.addressLine1 || address.address1 || profile.addressLine1,
      line2: address.line2 || address.addressLine2 || address.address2 || profile.addressLine2,
      landmark: address.landmark || profile.landmark,
      city: address.city || profile.city,
      district: address.district || profile.district,
      state: address.state || profile.state,
      country: address.country || profile.country,
      postalCode: address.postalCode || address.zipCode || address.pincode || profile.postalCode || profile.pincode
    };
    normalized.contact = {
      ...contact,
      primaryPhone: contact.primaryPhone || contact.phone || profile.primaryPhone || profile.phone,
      secondaryPhone: contact.secondaryPhone || profile.secondaryPhone,
      email: contact.email || contact.officialEmail || profile.email || profile.officialEmail,
      website: contact.website || profile.website,
      emergencyContact: contact.emergencyContact || profile.emergencyContact
    };
    normalized.license = {
      ...license,
      licenseNumber: pickValue(license.licenseNumber, license.number, profile.licenseNumber),
      validFrom: pickValue(license.validFrom, license.licenseValidFrom, profile.licenseValidFrom, profile.validFrom),
      licenseExpiry: pickValue(license.licenseExpiry, license.expiryDate, profile.licenseExpiry, profile.licenseExpiryDate, this.licenseStatus?.licenseExpiry),
      documentPath: pickValue(license.documentPath, license.licenseDocumentPath, license.licenseDocumentUrl, profile.licenseDocumentPath, profile.licenseDocumentUrl, profile.documentPath, this.licenseStatus?.licenseDocumentUrl)
    };
    const normalizedStatutory = { ...statutory, ...(profile.statutory || {}) };
    const gstin = pickValue(statutory.gstin, statutory.GSTIN, statutory.gstIn, statutory.gstinNumber, statutory.gstNumber, statutory.gstinNo, profile.gstin, profile.gstNumber);
    const pan = pickValue(statutory.pan, statutory.PAN, statutory.panNumber, statutory.panNo, profile.pan, profile.panNumber);
    const accountHolder = pickValue(statutory.bankAccountHolder, statutory.bankAccountHolderName, statutory.accountHolderName, statutory.accountHolder, statutory.bankHolderName, profile.bankAccountHolder);
    const accountNumber = pickValue(statutory.bankAccountNumber, statutory.accountNumber, statutory.accountNo, statutory.bankAccountNo, profile.bankAccountNumber, profile.accountNumber);
    const ifsc = pickValue(statutory.ifsc, statutory.IFSC, statutory.ifscCode, statutory.ifscNumber, profile.ifsc, profile.ifscCode);
    if (gstin !== undefined) normalizedStatutory.gstin = gstin;
    if (pan !== undefined) normalizedStatutory.pan = pan;
    if (accountHolder !== undefined) normalizedStatutory.bankAccountHolder = accountHolder;
    if (accountNumber !== undefined) normalizedStatutory.bankAccountNumber = accountNumber;
    if (ifsc !== undefined) normalizedStatutory.ifsc = ifsc;
    normalized.statutory = normalizedStatutory;
    const adminEmailJwt = this.getJwtClaim('email');
    const sessionAdminName = this.adminName && this.adminName !== 'Hospital Admin' ? this.adminName : undefined;
    const pickedAdminName = pickValue(admin.name, admin.adminName, admin.fullName, profile.adminName, profile.name, sessionAdminName);
    const rawAdminName = pickedAdminName != null && String(pickedAdminName).trim().toLowerCase() === 'hospital adin'
      ? 'Hospital Admin'
      : pickedAdminName;
    const rawAdminCode = pickValue(profile.employeeId, admin.employeeId, this.employeeId, admin.employeeCode, profile.employeeCode);
    const rawAdminPhone = pickValue(admin.phone, admin.mobileNumber, admin.phoneNumber, admin.mobile, profile.adminMobile, profile.phone, profile.mobile, this.adminMobile);
    const rawAdminEmail = pickValue(admin.email, admin.adminEmail, admin.emailAddress, admin.officialEmail, profile.adminEmail, profile.email, adminEmailJwt);
    const rawAdminDesig = pickValue(admin.designation, admin.roleTitle, profile.designation);
    const normalizedAdminPhone = rawAdminPhone != null ? String(rawAdminPhone).replace(/\D/g, '').slice(-10) : '';

    normalized.admin = {
      ...admin,
      ...(rawAdminName !== undefined ? { name: rawAdminName } : {}),
      ...(rawAdminCode !== undefined ? { employeeCode: rawAdminCode } : {}),
      ...(normalizedAdminPhone ? { phone: normalizedAdminPhone } : {}),
      ...(rawAdminEmail !== undefined ? { email: rawAdminEmail } : {}),
      ...(rawAdminDesig !== undefined ? { designation: rawAdminDesig } : {})
    };
    const merged: any = { ...this.cachedProfile, ...normalized };
    for (const section of sections) {
      merged[section] = { ...(this.cachedProfile?.[section] || {}), ...(normalized?.[section] || {}) };
    }
    this.cachedProfile = merged;

    this.hospitalId = profile.hospitalId ?? merged.hospitalId ?? this.hospitalId;
    const backendEmployeeId = profile.employeeId ?? admin.employeeId ?? merged.employeeId ?? this.employeeId;
    this.employeeId = backendEmployeeId != null ? String(backendEmployeeId).trim() : '';
    this.operationalStatus = profile.operationalStatus ?? merged.operationalStatus ?? this.operationalStatus;
    this.adminName = merged.admin?.name || this.adminName;
    const resolvedHospitalName = merged.hospitalDetails?.name || merged.hospitalDetails?.hospitalName || '';
    if (resolvedHospitalName && resolvedHospitalName !== this.adminName) {
      this.hospitalName = resolvedHospitalName;
    } else if (this.hospitalName === this.adminName) {
      this.hospitalName = '';
    }
    this.registrationNumber = merged.hospitalDetails?.registrationNumber || this.registrationNumber;
    this.editForm.patchValue({
      hospitalDetails: {
        name: (merged.hospitalDetails?.name && merged.hospitalDetails.name !== this.adminName) ? merged.hospitalDetails.name : (merged.hospitalDetails?.hospitalName || this.hospitalName || ''),
        registrationNumber: merged.hospitalDetails?.registrationNumber || '',
        typeId: merged.hospitalDetails?.typeId ?? merged.hospitalDetails?.hospitalTypeId ?? '',
        yearOfEstablishment: merged.hospitalDetails?.yearOfEstablishment ?? ''
      },
      address: merged.address || {},
      contact: merged.contact || {},
      license: merged.license || {},
      statutory: merged.statutory || {},
      admin: {
        employeeCode: this.employeeId || merged.admin?.employeeCode || '',
        name: merged.admin?.name || (this.adminName !== 'Hospital Admin' ? this.adminName : '') || '',
        phone: (merged.admin?.phone || this.adminMobile || '').toString().replace(/\D/g, '').slice(-10),
        email: merged.admin?.email || adminEmailJwt || '',
        designation: merged.admin?.designation || ''
      }
    });

    try {
      if (this.hospitalId) setTabSessionItem('hospitalId', String(this.hospitalId));
      if (this.employeeId) setTabSessionItem('employeeId', String(this.employeeId));
      if (this.hospitalName) setTabSessionItem('hospitalName', this.hospitalName);
      if (this.adminName) setTabSessionItem('hospitalAdminName', this.adminName);
      if (this.hospitalId) localStorage.setItem(`hospital_profile_${this.hospitalId}`, JSON.stringify(merged));
      setTabSessionItem('hospitalPortalState', JSON.stringify({
        hospitalId: this.hospitalId,
        employeeId: this.employeeId,
        hospitalName: this.hospitalName,
        hospitalProfile: merged,
        operationalStatus: this.operationalStatus,
        role: 'HOSPITAL_ADMIN'
      }));
    } catch {}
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
      this.hospitalDoctors = this.doctorService.filterApprovedDoctors(docsRes.data);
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
    this.hospitalId = getTabSessionItem('hospitalId') || '';
    this.employeeId = getTabSessionItem('employeeId') || this.getJwtClaim('employeeId') || '';
    this.adminName = getTabSessionItem('hospitalAdminName') || 'Hospital Admin';
    this.adminMobile = getTabSessionItem('hospitalAdminMobile') || '';
    this.adminCountryCode = getTabSessionItem('hospitalCountryCode') || '91';
    this.hospitalName = getTabSessionItem('hospitalName') || '';
    this.operationalStatus = 'ACTIVE';

    let stateObj: any = null;
    try {
      stateObj = JSON.parse(getTabSessionItem('hospitalPortalState') || '{}');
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
    if (profile?.admin?.name && (!this.adminName || this.adminName === 'Hospital Admin')) {
      this.adminName = profile.admin.name;
    }
    const cachedHospName = profile?.hospitalDetails?.name || profile?.hospitalName || '';
    if (cachedHospName && cachedHospName !== this.adminName) {
      this.hospitalName = cachedHospName;
    } else if (this.hospitalName === this.adminName) {
      this.hospitalName = '';
    }
    if (profile?.hospitalDetails?.registrationNumber) this.registrationNumber = profile.hospitalDetails.registrationNumber;

    this.editForm.patchValue({
      hospitalDetails: {
        name: this.hospitalName || '',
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
        employeeCode: this.employeeId || profile?.employeeId || profile?.admin?.employeeId || profile?.admin?.employeeCode || '',
        name: profile?.admin?.name || profile?.admin?.adminName || (this.adminName !== 'Hospital Admin' ? this.adminName : '') || '',
        phone: (profile?.admin?.phone || profile?.admin?.mobileNumber || this.adminMobile || '').toString().replace(/\D/g, '').slice(-10),
        email: profile?.admin?.email || profile?.admin?.adminEmail || this.getJwtClaim('email') || '',
        designation: profile?.admin?.designation || ''
      }
    });
  }

  private getJwtClaim(claim: string): string {
    try {
      const token = (getTabSessionItem('hospitalAccessToken') || getTabSessionItem('accessToken') || '').trim();
      const parts = token.split('.');
      if (parts.length < 2) return '';
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      const val = payload?.[claim];
      return val != null ? String(val).trim() : '';
    } catch {
      return '';
    }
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
    const apiName = String(
      this.cachedProfile?.hospitalDetails?.typeName ??
      this.cachedProfile?.hospitalDetails?.hospitalTypeName ??
      this.cachedProfile?.hospitalTypeName ??
      ''
    ).trim();
    if (apiName) return apiName;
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

    const adm = cleanSection({
      name: raw.admin?.name,
      email: raw.admin?.email,
      designation: raw.admin?.designation
    });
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
    const token = getTabSessionItem('accessToken') || '';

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
          if (this.hospitalName) setTabSessionItem('hospitalName', this.hospitalName);
          if (this.adminName) setTabSessionItem('hospitalAdminName', this.adminName);
          if (this.hospitalId) localStorage.setItem(`hospital_profile_${this.hospitalId}`, JSON.stringify(mergedProfile));
          if (this.adminMobile) localStorage.setItem(`hospital_profile_${this.adminMobile}`, JSON.stringify(mergedProfile));
          setTabSessionItem('hospitalPortalState', JSON.stringify({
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
          const refreshToken = getTabSessionItem('refreshToken') || '';
          if (refreshToken) {
            this.webApiService.RefreshUserServiceToken(refreshToken).subscribe({
              next: (refRes: any) => {
                const refData = refRes?.data || refRes;
                const newAccess = refData?.accessToken;
                const newRefresh = refData?.refreshToken;
                if (newAccess) {
                  setTabSessionItem('accessToken', newAccess);
                  if (newRefresh) setTabSessionItem('refreshToken', newRefresh);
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
    const refreshToken = (getTabSessionItem('refreshToken') || '').trim();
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
          setTabSessionItem('accessToken', data.accessToken);
          if (data.refreshToken) setTabSessionItem('refreshToken', data.refreshToken);
          if (data.expiresIn != null) setTabSessionItem('expiresIn', String(data.expiresIn));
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

  get greetingText(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }

  get formattedAdminMobile(): string {
    const raw = (this.adminMobile || '').trim();
    if (!raw) return '';
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 10) {
      return `+${this.adminCountryCode || '91'} ${digits}`;
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+91 ${digits.slice(2)}`;
    }
    return raw.startsWith('+') ? raw : `+${this.adminCountryCode || '91'} ${raw}`;
  }

  logoutHospitalSession(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;
    const token = getTabSessionItem('accessToken') || '';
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
    clearTabSession();
    this.isLoggingOut = false;
    this.router.navigate(['/pages/login-boxed'], { queryParams: { portal: 'hospital' } });
  }
}
