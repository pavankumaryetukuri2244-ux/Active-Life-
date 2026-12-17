import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonService } from '../../services/common.service';
import { DoctorService, FALLBACK_MASTER_DATA } from '../../services/doctor.service';
import { DoctorProfileData, MasterDataResponse } from '../../core/models/doctor-api.models';
import { getTabSessionItem } from '../../core/utils/tab-session.util';

@Component({
  selector: 'app-hospital-doctors',
  templateUrl: './hospital-doctors.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterModule],
  styles: [`
    .hd-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1220px;
      margin: 0 auto;
      color: #0F172A;
    }

    .hd-admin-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      margin-bottom: 18px;
    }

    .hd-admin-title {
      font-size: 26px;
      font-weight: 700;
      margin: 0 0 4px 0;
      color: #0F172A !important;
      letter-spacing: -0.4px;
    }

    .hd-admin-subtitle {
      font-size: 13.5px;
      color: #64748B;
      margin: 0;
    }

    .hd-register-btn {
      background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
      color: #FFFFFF;
      border: none;
      border-radius: 12px;
      padding: 10px 18px;
      font-size: 13.5px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(2, 132, 199, 0.25);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .hd-register-btn:hover {
      color: #FFFFFF;
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(2, 132, 199, 0.32);
    }

    .hd-admin-stat-card {
      background: #FFFFFF;
      border-radius: 14px;
      border: 1px solid rgba(0, 0, 0, 0.09);
      padding: 20px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      height: 100%;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .hd-admin-stat-card:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(15, 23, 42, 0.07);
    }

    .hd-admin-stat-info {
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .hd-admin-label {
      font-size: 13.5px;
      font-weight: 500;
      color: #64748B;
      margin: 0;
    }

    .hd-admin-val {
      font-size: 26px;
      font-weight: 700;
      color: #1E293B;
      margin: 0;
      line-height: 1.25;
    }

    .hd-admin-icon-box {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #FFFFFF;
    }

    .hd-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 20px 22px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .hd-avatar {
      width: 58px;
      height: 58px;
      border-radius: 16px;
      background: #E0F2FE;
      color: #0369A1;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 18px;
      overflow: hidden;
      flex-shrink: 0;
    }

    .hd-status-badge {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .hd-st-approved { background: #DCFCE7; color: #15803D; }
    .hd-st-pending { background: #FEF3C7; color: #B45309; }
    .hd-st-review { background: #DBEAFE; color: #1D4ED8; }
    .hd-st-rejected { background: #FEE2E2; color: #DC2626; }

    .hd-stepper {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 10px 14px;
      margin-top: 12px;
    }

    .hd-step-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: #64748B;
    }

    .hd-step-item.done { color: #059669; }

    .hd-modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.58);
      backdrop-filter: blur(4px);
      z-index: 2050;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      overflow-y: auto;
    }

    @media (min-width: 992px) {
      .hd-modal-backdrop {
        padding: 24px 36px 24px 292px;
      }
    }

    .hd-modal-card {
      background: #FFFFFF;
      border-radius: 20px;
      width: 100%;
      max-width: 920px;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
    }

    .hd-modal-card.hd-modal-lookup {
      max-width: 620px;
    }

    .hd-hosp-wrap {
      position: relative;
      width: 100%;
    }

    .hd-hosp-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-align: left;
      cursor: pointer;
    }

    .hd-hosp-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      text-align: left;
      cursor: pointer;
    }

    .hd-hosp-menu {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      z-index: 60;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 12px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.14);
      padding: 8px;
    }

    .hd-hosp-list {
      max-height: 210px;
      overflow-y: auto;
      margin-top: 6px;
    }

    .hd-hosp-opt {
      width: 100%;
      text-align: left;
      border: 0;
      background: transparent;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 13px;
      color: #0F172A;
      cursor: pointer;
    }

    .hd-hosp-opt:hover {
      background: #EFF6FF;
      color: #0284C7;
    }

    .hd-hosp-opt.active {
      background: #E0F2FE;
      color: #0369A1;
      font-weight: 600;
    }

    .hd-label {
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 5px;
      display: block;
    }

    .hd-input {
      width: 100%;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 13.5px;
      color: #0F172A;
      outline: none;
    }

    .hd-input:focus {
      border-color: #0284C7;
      background: #FFFFFF;
    }

    .hd-input[readonly] {
      background: #F1F5F9;
      color: #64748B;
      cursor: not-allowed;
    }

    .hd-input.hd-invalid {
      border-color: #DC2626;
      background: #FEF2F2;
    }

    .hd-err {
      color: #DC2626;
      font-size: 11.5px;
      font-weight: 500;
      margin-top: 4px;
    }
  `]
})
export class HospitalDoctorsComponent implements OnInit {
  doctors: DoctorProfileData[] = [];
  masterData: MasterDataResponse = FALLBACK_MASTER_DATA;
  isLoading = true;
  errorMessage = '';
  successMessage = '';

  searchQuery = '';
  statusFilter: 'ALL' | 'APPROVED' | 'PENDING' | 'UNDER_REVIEW' | 'REJECTED' = 'ALL';

  qualificationsList = ['MBBS', 'MD', 'MS', 'DM', 'MCh', 'BDS', 'MDS', 'DNB', 'FRCS', 'PhD'];
  todayDate = new Date().toISOString().split('T')[0];

  // Modal state (Register OR Update)
  isModalOpen = false;
  modalMode: 'register' | 'edit' = 'register';
  isResubmitMode = false;
  registerStep: 'lookup' | 'form' = 'lookup';
  lookupRegNumber = '';
  isLookingUp = false;
  lookupErrorMsg = '';
  lookupStatusMsg = '';
  isExistingDoctorMatch = false;
  matchedDoctorId = 0;
  duplicateExistingDoctor: DoctorProfileData | null = null;
  showProfileExistsPopup = false;
  profileExistsMessage = '';
  existingProfilePhotoUrl = '';
  matchedDoctorDocs: any[] = [];
  selectedHospitalIds: number[] = [];
  activeFormDropdown: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospital' | null = null;
  dropdownSearch: Record<'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospital', string> = {
    gender: '',
    qualification: '',
    specialization: '',
    department: '',
    council: '',
    hospital: ''
  };
  editingDoctor: DoctorProfileData | null = null;
  doctorForm!: FormGroup;
  selectedModeIds: number[] = [];

  selectedPhotoFile: File | null = null;
  photoPreviewUrl = '';
  enlargedPhotoUrl = '';
  enlargedDoc: { url: string; safeUrl?: SafeResourceUrl; name: string; isPdf: boolean; isObjectUrl?: boolean } | null = null;
  removeExistingPhoto = false;
  selectedCertFiles: File[] = [];
  fileValidationError = '';
  photoErrorMsg = '';
  certErrorMsg = '';

  submitted = false;
  isSubmitting = false;
  modalErrorMsg = '';
  modalFieldErrors: Array<{ field: string; message: string }> = [];

  constructor(
    private fb: FormBuilder,
    private doctorService: DoctorService,
    public commonService: CommonService,
    private sanitizer: DomSanitizer,
    private elRef: ElementRef
  ) {}

  ngOnInit(): void {
    this.initDoctorForm();
    this.loadDoctorsAndMasterData();
  }

  private trimmedRequiredLengthValidator(min: number, max: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const raw = control.value;
      const trimmed = raw == null ? '' : String(raw).trim();
      if (!trimmed) {
        return { required: true };
      }
      if (trimmed.length < min) {
        return { minlength: { requiredLength: min, actualLength: trimmed.length } };
      }
      if (trimmed.length > max) {
        return { maxlength: { requiredLength: max, actualLength: trimmed.length } };
      }
      return null;
    };
  }

  private pastOrPresentDateValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const val = (control.value || '').toString().trim();
      if (!val) return null;
      return val > this.todayDate ? { futureDate: true } : null;
    };
  }

  private duplicateEmailValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const normalized = (control.value || '').toString().trim().toLowerCase();
      if (!normalized) return null;
      const activeId = this.modalMode === 'edit' ? Number(this.editingDoctor?.id || 0) : (this.isExistingDoctorMatch ? this.matchedDoctorId : 0);
      const duplicate = this.doctors.some(d => {
        if (activeId && Number(d.id) === activeId) return false;
        return (d.email || '').trim().toLowerCase() === normalized;
      });
      return duplicate ? { duplicateEmail: true } : null;
    };
  }

  private duplicateMobileValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const normalized = (control.value || '').toString().replace(/\D/g, '').slice(-10);
      if (normalized.length !== 10) return null;
      const activeId = this.modalMode === 'edit' ? Number(this.editingDoctor?.id || 0) : (this.isExistingDoctorMatch ? this.matchedDoctorId : 0);
      const duplicate = this.doctors.some(d => {
        if (activeId && Number(d.id) === activeId) return false;
        return (d.mobileNumber || '').replace(/\D/g, '').slice(-10) === normalized;
      });
      return duplicate ? { duplicateMobile: true } : null;
    };
  }

  private formatDateForInput(rawDate?: string | null): string {
    if (!rawDate) return '';
    const trimmed = String(rawDate).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) return trimmed.slice(0, 10);
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
      const [dd, mm, yyyy] = trimmed.split('-');
      return `${yyyy}-${mm}-${dd}`;
    }
    return trimmed;
  }

  private initDoctorForm(): void {
    this.doctorForm = this.fb.group({
      fullName: ['', [this.trimmedRequiredLengthValidator(3, 100)]],
      mobileNumber: ['', [Validators.required, Validators.pattern(/^\+91[6-9][0-9]{9}$/), this.duplicateMobileValidator()]],
      gender: ['MALE', [Validators.required]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100), this.duplicateEmailValidator()]],
      qualification: ['', [Validators.required]],
      specializationId: ['', [Validators.required]],
      departmentId: [''],
      professionalExperienceDate: ['', [Validators.required, this.pastOrPresentDateValidator()]],
      registrationNumber: ['', [this.trimmedRequiredLengthValidator(1, 50)]],
      registrationCouncil: ['', [this.trimmedRequiredLengthValidator(1, 100)]],
      hospitalName: ['', [Validators.maxLength(150)]],
      address: ['', [this.trimmedRequiredLengthValidator(10, 500)]],
      pinCode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
    });
  }

  isFieldInvalid(controlName: string): boolean {
    const ctrl = this.doctorForm?.get(controlName);
    return Boolean(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched || this.submitted));
  }

  getFieldError(controlName: string): string {
    const ctrl = this.doctorForm?.get(controlName);
    if (!ctrl || !ctrl.errors) return '';
    const e = ctrl.errors;
    if (e['required']) {
      switch (controlName) {
        case 'fullName': return 'Full name is required.';
        case 'mobileNumber': return 'Mobile number is required.';
        case 'gender': return 'Gender is required.';
        case 'email': return 'Email address is required.';
        case 'qualification': return 'Qualification is required.';
        case 'specializationId': return 'Please select a specialization.';
        case 'professionalExperienceDate': return 'Experience start date is required.';
        case 'registrationNumber': return 'Medical registration number is required.';
        case 'registrationCouncil': return 'Registration council is required.';
        case 'address': return 'Address is required.';
        case 'pinCode': return '6-digit PIN code is required.';
        default: return 'This field is required.';
      }
    }
    if (e['minlength']) {
      return `Must be at least ${e['minlength'].requiredLength} characters.`;
    }
    if (e['maxlength']) {
      return `Cannot exceed ${e['maxlength'].requiredLength} characters.`;
    }
    if (e['email']) {
      return 'Enter a valid email address.';
    }
    if (e['duplicateEmail']) {
      return 'This email address is already registered to another doctor.';
    }
    if (e['duplicateMobile']) {
      return 'This mobile number is already registered to another doctor.';
    }
    if (e['serverDuplicateEmail']) {
      return String(e['serverDuplicateEmail']);
    }
    if (e['serverDuplicateMobile']) {
      return String(e['serverDuplicateMobile']);
    }
    if (e['serverValidation']) {
      return String(e['serverValidation']);
    }
    if (e['futureDate']) {
      return 'Experience date cannot be in the future.';
    }
    if (e['pattern']) {
      if (controlName === 'mobileNumber') {
        return 'Enter valid 10-digit Indian mobile starting with 6–9 (+91XXXXXXXXXX).';
      }
      if (controlName === 'pinCode') {
        return 'PIN code must be exactly 6 digits.';
      }
    }
    return 'Invalid value.';
  }

  private canonicalServerField(field: unknown): 'email' | 'mobileNumber' | null {
    const normalized = String(field || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalized.includes('email')) return 'email';
    if (normalized.includes('mobile') || normalized.includes('phone') || normalized.includes('contactnumber')) {
      return 'mobileNumber';
    }
    return null;
  }

  private parseServerFieldErrors(errors: any): Array<{ field: string; message: string }> {
    if (!errors) return [];
    const entries: Array<{ field: unknown; message: unknown }> = [];
    if (Array.isArray(errors)) {
      errors.forEach(item => {
        if (item && typeof item === 'object') {
          entries.push({
            field: item.field || item.property || item.name || item.parameter,
            message: item.message || item.defaultMessage || item.error
          });
        } else if (typeof item === 'string') {
          entries.push({ field: this.canonicalServerField(item), message: item });
        }
      });
    } else if (typeof errors === 'object') {
      if (errors.field || errors.property || errors.parameter) {
        entries.push({
          field: errors.field || errors.property || errors.parameter,
          message: errors.message || errors.defaultMessage || errors.error
        });
      } else {
        Object.entries(errors).forEach(([field, value]: [string, any]) => {
          entries.push({
            field: value && typeof value === 'object' ? (value.field || value.property || field) : field,
            message: value && typeof value === 'object'
              ? (Array.isArray(value) ? value.join(', ') : (value.message || value.defaultMessage || value.error))
              : value
          });
        });
      }
    }

    return entries
      .map(entry => ({
        field: this.canonicalServerField(entry.field) || String(entry.field || 'request'),
        message: String(entry.message || 'The submitted value is invalid.')
      }))
      .filter(item => item.message !== '[object Object]');
  }

  private applyServerFieldErrors(errors: Array<{ field: string; message: string }>, responseMessage: string, status?: number): void {
    const mapped = [...errors];
    if (!mapped.some(item => this.canonicalServerField(item.field))) {
      const text = responseMessage || '';
      const lower = text.toLowerCase();
      if (lower.includes('email') && /(already|exist|duplicate|taken)/.test(lower)) {
        mapped.push({ field: 'email', message: text });
      } else if (/(mobile|phone|contact number)/.test(lower) && /(already|exist|duplicate|taken)/.test(lower)) {
        mapped.push({ field: 'mobileNumber', message: text });
      }
    }

    for (const item of mapped) {
      const field = this.canonicalServerField(item.field);
      if (!field) continue;
      const control = this.doctorForm.get(field);
      if (!control) continue;
      const duplicate = /(already|exist|duplicate|taken)/i.test(item.message) || status === 409;
      const errorKey = duplicate
        ? (field === 'email' ? 'serverDuplicateEmail' : 'serverDuplicateMobile')
        : 'serverValidation';
      control.setErrors({ ...(control.errors || {}), [errorKey]: item.message });
      control.markAsTouched();
    }
  }

  onMobileInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input || this.modalMode === 'edit') return;
    let val = input.value.replace(/[^\d+]/g, '');
    if (val.indexOf('+') > 0) {
      val = '+' + val.replace(/\+/g, '');
    }
    if (/^[6-9]\d{0,9}$/.test(val)) {
      val = '+91' + val;
    } else if (val.startsWith('+91')) {
      val = '+91' + val.slice(3).replace(/\D/g, '').slice(0, 10);
    } else {
      val = val.slice(0, 13);
    }
    input.value = val;
    this.doctorForm.get('mobileNumber')?.setValue(val, { emitEvent: false });
    this.doctorForm.get('mobileNumber')?.updateValueAndValidity();
  }

  onPinCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input) return;
    const digits = input.value.replace(/\D/g, '').slice(0, 6);
    input.value = digits;
    this.doctorForm.get('pinCode')?.setValue(digits, { emitEvent: false });
    this.doctorForm.get('pinCode')?.updateValueAndValidity();
  }

  async loadDoctorsAndMasterData(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    const [masterRes, listRes] = await Promise.all([
      this.doctorService.getAllMasterData(),
      this.doctorService.getDoctorsList()
    ]);

    if (masterRes.success && masterRes.data) {
      this.masterData = masterRes.data;
    }

    this.isLoading = false;
    if (!listRes.success) {
      this.errorMessage = listRes.message || 'Unable to retrieve hospital doctors.';
      this.doctors = [];
      return;
    }

    const rawList = Array.isArray(listRes.data) ? listRes.data : [];
    this.doctors = this.syncDoctorApprovalStatuses(rawList);
  }

  private syncDoctorApprovalStatuses(list: DoctorProfileData[]): DoctorProfileData[] {
    return list.map(doc => {
      const anyDoc = doc as any;
      const rawStatus = (
        doc.registrationStatus ||
        anyDoc.approvalStatus ||
        anyDoc.approval ||
        anyDoc.status ||
        ''
      ).toString().trim().toUpperCase();

      const finalStatus = rawStatus || (doc.isProfileVerified === true ? 'APPROVED' : 'PENDING');

      return {
        ...doc,
        registrationStatus: finalStatus,
        registrationStatusLabel: doc.registrationStatusLabel
      };
    });
  }

  get filteredDoctors(): DoctorProfileData[] {
    const q = (this.searchQuery || '').trim().toLowerCase();
    return this.doctors.filter(doc => {
      const st = (doc.registrationStatus || '').toUpperCase();
      if (this.statusFilter !== 'ALL' && st !== this.statusFilter) {
        return false;
      }
      if (!q) return true;
      const spec = this.getSpecName(doc).toLowerCase();
      return (
        (doc.fullName || '').toLowerCase().includes(q) ||
        (doc.email || '').toLowerCase().includes(q) ||
        (doc.mobileNumber || '').toLowerCase().includes(q) ||
        (doc.registrationNumber || '').toLowerCase().includes(q) ||
        spec.includes(q)
      );
    });
  }

  countByStatus(status: string): number {
    return this.doctors.filter(d => (d.registrationStatus || '').toUpperCase() === status).length;
  }

  getSpecName(doc: DoctorProfileData): string {
    if (!doc) return '—';
    const raw = doc.specialization as any;
    if (raw && typeof raw === 'object') return raw.categoryName || '—';
    return doc.specializationName || (typeof raw === 'string' ? raw : '') || '—';
  }

  getDeptName(doc: DoctorProfileData): string {
    if (!doc) return '';
    if (doc.department && typeof doc.department === 'object') return doc.department.categoryName || '';
    return doc.departmentName || '';
  }

  getModesText(doc: DoctorProfileData): string {
    if (!Array.isArray(doc.consultationModes) || doc.consultationModes.length === 0) return '—';
    return doc.consultationModes
      .map((m: any) => typeof m === 'string' ? m : (m.displayName || m.modeCode || ''))
      .filter(Boolean)
      .join(', ');
  }

  getStatusClass(status?: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'APPROVED') return 'hd-st-approved';
    if (s === 'REJECTED') return 'hd-st-rejected';
    if (s === 'UNDER_REVIEW') return 'hd-st-review';
    return 'hd-st-pending';
  }

  getDoctorStatusLabel(doc: DoctorProfileData): string {
    const status = (doc?.registrationStatus || '').toUpperCase();
    const apiLabel = String(doc?.registrationStatusLabel || '').trim();
    if (status === 'REJECTED') {
      return 'REJECTED';
    }
    if (apiLabel) {
      return apiLabel;
    }
    if (status === 'APPROVED') return 'Approved';
    if (status === 'UNDER_REVIEW') return 'Under admin review';
    if (status === 'PENDING' || status === 'SUBMITTED') return 'Profile Submitted!';
    return status || 'Profile Submitted!';
  }

  getInitials(name?: string): string {
    const clean = (name || '').replace(/^Dr\.?\s*/i, '').trim();
    if (!clean) return 'DR';
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase();
  }

  openRegisterModal(): void {
    this.modalMode = 'register';
    this.registerStep = 'lookup';
    this.lookupRegNumber = '';
    this.isLookingUp = false;
    this.lookupErrorMsg = '';
    this.lookupStatusMsg = '';
    this.isExistingDoctorMatch = false;
    this.matchedDoctorId = 0;
    this.duplicateExistingDoctor = null;
    this.showProfileExistsPopup = false;
    this.profileExistsMessage = '';
    this.existingProfilePhotoUrl = '';
    this.matchedDoctorDocs = [];
    this.activeFormDropdown = null;
    this.isResubmitMode = false;
    this.dropdownSearch = { gender: '', qualification: '', specialization: '', department: '', council: '', hospital: '' };
    this.editingDoctor = null;
    this.submitted = false;
    this.modalErrorMsg = '';
    this.modalFieldErrors = [];
    this.fileValidationError = '';
    this.photoErrorMsg = '';
    this.certErrorMsg = '';
    this.selectedPhotoFile = null;
    this.photoPreviewUrl = '';
    this.removeExistingPhoto = false;
    this.selectedCertFiles = [];
    this.selectedModeIds = this.masterData.consultationModes?.length ? [this.masterData.consultationModes[0].id] : [1];
    this.selectedHospitalIds = [];

    this.doctorForm.reset({
      fullName: '',
      mobileNumber: '+91',
      gender: 'MALE',
      email: '',
      qualification: '',
      specializationId: '',
      departmentId: '',
      professionalExperienceDate: '',
      registrationNumber: '',
      registrationCouncil: '',
      hospitalName: '',
      address: '',
      pinCode: ''
    });
    this.isModalOpen = true;
  }

  openEditModal(doc: DoctorProfileData, resubmit: boolean = false): void {
    this.modalMode = 'edit';
    this.isResubmitMode = resubmit || (doc.registrationStatus || '').toUpperCase() === 'REJECTED';
    this.registerStep = 'form';
    this.isExistingDoctorMatch = false;
    this.matchedDoctorId = 0;
    this.duplicateExistingDoctor = null;
    this.showProfileExistsPopup = false;
    this.profileExistsMessage = '';
    this.existingProfilePhotoUrl = doc.profilePhotoUrl ? this.commonService.formatMediaUrl(doc.profilePhotoUrl) : '';
    this.matchedDoctorDocs = this.extractExistingDoctorDocs(doc);
    this.activeFormDropdown = null;
    this.dropdownSearch = { gender: '', qualification: '', specialization: '', department: '', council: '', hospital: '' };
    this.lookupStatusMsg = '';
    this.lookupErrorMsg = '';
    this.editingDoctor = doc;
    this.submitted = false;
    this.modalErrorMsg = '';
    this.modalFieldErrors = [];
    this.fileValidationError = '';
    this.photoErrorMsg = '';
    this.certErrorMsg = '';
    this.selectedPhotoFile = null;
    this.removeExistingPhoto = false;
    this.photoPreviewUrl = doc.profilePhotoUrl ? this.commonService.formatMediaUrl(doc.profilePhotoUrl) : '';
    this.selectedCertFiles = [];

    const initialMapped = this.mapDoctorToFormValues(doc);
    this.selectedModeIds = initialMapped.modeIds;
    this.selectedHospitalIds = initialMapped.hospitalIds;
    this.doctorForm.reset(initialMapped.formValues);
    this.isModalOpen = true;

    if (doc.id) {
      void this.doctorService.getProfile(Number(doc.id)).then(profileRes => {
        if (!profileRes.success || !profileRes.data || this.editingDoctor?.id !== doc.id || !this.isModalOpen) {
          return;
        }
        const liveDoc = profileRes.data;
        const mergedDoc: DoctorProfileData = {
          ...doc,
          ...liveDoc,
          department: liveDoc.department ?? doc.department,
          departmentId: liveDoc.departmentId ?? doc.departmentId,
          departmentName: liveDoc.departmentName ?? doc.departmentName,
          specialization: liveDoc.specialization ?? doc.specialization,
          specializationId: liveDoc.specializationId ?? doc.specializationId,
          specializationName: liveDoc.specializationName ?? doc.specializationName,
          hospitals: (Array.isArray(liveDoc.hospitals) && liveDoc.hospitals.length > 0) ? liveDoc.hospitals : doc.hospitals,
          documents: (Array.isArray(liveDoc.documents) && liveDoc.documents.length > 0) ? liveDoc.documents : doc.documents
        };
        this.editingDoctor = mergedDoc;
        const docsFromLive = this.extractExistingDoctorDocs(mergedDoc);
        if (docsFromLive.length > 0) {
          this.matchedDoctorDocs = docsFromLive;
        }
        if (!this.photoPreviewUrl && mergedDoc.profilePhotoUrl) {
          this.photoPreviewUrl = this.commonService.formatMediaUrl(mergedDoc.profilePhotoUrl);
        }

        const liveMapped = this.mapDoctorToFormValues(mergedDoc);
        (Object.keys(liveMapped.formValues) as Array<keyof typeof liveMapped.formValues>).forEach(key => {
          const ctrl = this.doctorForm.get(key);
          const nextVal = liveMapped.formValues[key];
          if (ctrl && !ctrl.dirty && nextVal !== '' && nextVal !== null && nextVal !== undefined) {
            ctrl.setValue(nextVal, { emitEvent: false });
          }
        });
        if (liveMapped.hospitalIds.length > 0 && this.selectedHospitalIds.length === 0) {
          this.selectedHospitalIds = liveMapped.hospitalIds;
        }
        if (Array.isArray(mergedDoc.consultationModes) && mergedDoc.consultationModes.length > 0) {
          this.selectedModeIds = liveMapped.modeIds;
        }
      });
    }
  }

  private mapDoctorToFormValues(doc: DoctorProfileData): {
    formValues: {
      fullName: string;
      mobileNumber: string;
      gender: string;
      email: string;
      qualification: string;
      specializationId: number | string;
      departmentId: number | string;
      professionalExperienceDate: string;
      registrationNumber: string;
      registrationCouncil: string;
      hospitalName: string;
      address: string;
      pinCode: string;
    };
    modeIds: number[];
    hospitalIds: number[];
  } {
    const rawSpec = doc.specialization as any;
    let specId: number | string = doc.specializationId ?? (rawSpec && typeof rawSpec === 'object' ? rawSpec.id : '') ?? '';
    const specLabel = (
      (typeof rawSpec === 'object' ? (rawSpec?.categoryName || rawSpec?.name) : '') ||
      doc.specializationName ||
      (typeof rawSpec === 'string' ? rawSpec : '')
    ).toString().trim();
    if (!specId && specLabel && Array.isArray(this.masterData?.specializations)) {
      const matchedSpec = this.masterData.specializations.find(
        s => String(s.categoryName || '').trim().toLowerCase() === specLabel.toLowerCase()
      );
      if (matchedSpec?.id) specId = matchedSpec.id;
    }

    const rawDept = doc.department as any;
    let deptId: number | string = doc.departmentId ?? (rawDept && typeof rawDept === 'object' ? rawDept.id : '') ?? '';
    const deptLabel = (
      (typeof rawDept === 'object' ? (rawDept?.categoryName || rawDept?.name) : '') ||
      doc.departmentName ||
      (typeof rawDept === 'string' ? rawDept : '')
    ).toString().trim();
    if (!deptId && deptLabel && Array.isArray(this.masterData?.departments)) {
      const matchedDept = this.masterData.departments.find(
        d => String(d.categoryName || '').trim().toLowerCase() === deptLabel.toLowerCase()
      );
      if (matchedDept?.id) deptId = matchedDept.id;
    }

    const modeIds: number[] = [];
    if (Array.isArray(doc.consultationModes)) {
      doc.consultationModes.forEach((m: any) => {
        if (m && typeof m === 'object' && m.id) {
          modeIds.push(Number(m.id));
        } else if (typeof m === 'number' && m > 0) {
          modeIds.push(m);
        } else if (typeof m === 'string') {
          const upper = m.trim().toUpperCase();
          const found = this.masterData.consultationModes?.find(
            cm => cm.modeCode?.toUpperCase() === upper || cm.displayName?.toUpperCase() === upper || String(cm.id) === upper
          );
          if (found) modeIds.push(found.id);
        }
      });
    }

    const hospitalIds: number[] = [];
    if (Array.isArray(doc.hospitals)) {
      doc.hospitals.forEach(h => {
        if (h?.id && Number(h.id) > 0) hospitalIds.push(Number(h.id));
      });
    } else if (Array.isArray(doc.hospitalIds)) {
      doc.hospitalIds.forEach(id => {
        if (Number(id) > 0) hospitalIds.push(Number(id));
      });
    }

    let resolvedHospitalName =
      (Array.isArray(doc.hospitals) && doc.hospitals[0]?.hospitalName) ||
      doc.hospitalName ||
      '';
    if (!resolvedHospitalName && hospitalIds.length > 0 && Array.isArray(this.masterData?.hospitals)) {
      resolvedHospitalName = this.masterData.hospitals.find(h => Number(h.id) === hospitalIds[0])?.hospitalName || '';
    }
    if (resolvedHospitalName && hospitalIds.length === 0 && Array.isArray(this.masterData?.hospitals)) {
      const matchedHosp = this.masterData.hospitals.find(
        h => String(h.hospitalName || '').trim().toLowerCase() === resolvedHospitalName.trim().toLowerCase()
      );
      if (matchedHosp?.id) hospitalIds.push(Number(matchedHosp.id));
    }

    let mobileFormatted = (doc.mobileNumber || '').trim();
    if (mobileFormatted && !mobileFormatted.startsWith('+91')) {
      const digits = mobileFormatted.replace(/\D/g, '').slice(-10);
      mobileFormatted = digits ? `+91${digits}` : '';
    }

    const rawQual = (doc.qualification || '').trim();
    const matchedQual = this.activeQualificationsList.find(q => q.toLowerCase() === rawQual.toLowerCase()) || rawQual;

    const rawCouncil = (doc.registrationCouncil || '').trim();
    const matchedCouncil = this.masterData?.registrationCouncils?.find(
      c => c.toLowerCase() === rawCouncil.toLowerCase()
    ) || rawCouncil;

    const rawGender = (doc.gender || 'MALE').toString().trim().toUpperCase();
    const matchedGender = ['MALE', 'FEMALE', 'OTHER'].includes(rawGender) ? rawGender : 'MALE';

    return {
      formValues: {
        fullName: doc.fullName || '',
        mobileNumber: mobileFormatted,
        gender: matchedGender,
        email: doc.email || '',
        qualification: matchedQual,
        specializationId: specId || '',
        departmentId: deptId || '',
        professionalExperienceDate: this.formatDateForInput(doc.professionalExperienceDate),
        registrationNumber: doc.registrationNumber || '',
        registrationCouncil: matchedCouncil,
        hospitalName: resolvedHospitalName,
        address: doc.address || '',
        pinCode: doc.pinCode || ''
      },
      modeIds: modeIds.length ? modeIds : (this.masterData.consultationModes?.length ? [this.masterData.consultationModes[0].id] : [1]),
      hospitalIds
    };
  }

  openResubmitModal(doc: DoctorProfileData): void {
    this.openEditModal(doc, true);
  }

  openPhotoViewer(url: string): void {
    if (url) {
      this.enlargedPhotoUrl = url;
    }
  }

  closePhotoViewer(): void {
    this.enlargedPhotoUrl = '';
  }

  private openProfileExistsPopup(message: string, existingDoc?: DoctorProfileData | null): void {
    this.successMessage = '';
    this.duplicateExistingDoctor = existingDoc || null;
    this.profileExistsMessage = message;
    this.isModalOpen = false;
    this.showProfileExistsPopup = true;
  }

  closeProfileExistsPopup(): void {
    this.showProfileExistsPopup = false;
    this.profileExistsMessage = '';
  }

  openDuplicateDoctorEdit(): void {
    const doc = this.duplicateExistingDoctor;
    this.closeProfileExistsPopup();
    if (doc) {
      this.openEditModal(doc);
    }
  }

  private findExistingHospitalDoctor(regNo?: string, mobile?: string, doctorId?: number): DoctorProfileData | undefined {
    const cleanReg = String(regNo || '').trim().toLowerCase();
    const cleanMobile = String(mobile || '').replace(/\D/g, '').slice(-10);
    const idNum = Number(doctorId || 0);
    return this.doctors.find(d => {
      if (idNum > 0 && Number(d.id || 0) === idNum) return true;
      const dReg = String(d.registrationNumber || '').trim().toLowerCase();
      if (cleanReg && dReg && dReg === cleanReg) return true;
      const dMob = String(d.mobileNumber || '').replace(/\D/g, '').slice(-10);
      if (cleanMobile && dMob && dMob === cleanMobile) return true;
      return false;
    });
  }

  private isAlreadyLinkedToCurrentHospital(doc: DoctorProfileData | null | undefined, existingInList?: DoctorProfileData): boolean {
    if (existingInList) return true;
    if (!doc) return false;
    const curHospId = Number(getTabSessionItem('hospitalId') || 0);
    const curHospName = (getTabSessionItem('hospitalName') || '').trim().toLowerCase();
    if (curHospId > 0) {
      if (Number(doc.hospitalId || 0) === curHospId) return true;
      if (Array.isArray(doc.hospitalIds) && doc.hospitalIds.some(id => Number(id) === curHospId)) return true;
      if (Array.isArray(doc.hospitals) && doc.hospitals.some(h => Number(h?.id || 0) === curHospId)) return true;
    }
    if (curHospName && Array.isArray(doc.hospitals)) {
      if (doc.hospitals.some(h => String(h?.hospitalName || '').trim().toLowerCase() === curHospName)) return true;
    }
    return false;
  }

  async submitRegistrationLookup(): Promise<void> {
    this.lookupErrorMsg = '';
    this.lookupStatusMsg = '';
    this.duplicateExistingDoctor = null;
    const regNo = (this.lookupRegNumber || '').trim();
    if (!regNo) {
      this.lookupErrorMsg = 'Medical registration number is required.';
      return;
    }
    if (regNo.length > 50) {
      this.lookupErrorMsg = 'Registration number must be at most 50 characters.';
      return;
    }

    this.isLookingUp = true;
    const res = await this.doctorService.lookupDoctorByRegistration(regNo);
    this.isLookingUp = false;

    if (!res.success || !res.data) {
      this.lookupErrorMsg = res.message || 'Could not look up registration number. Please try again.';
      return;
    }

    if (res.data.exists && res.data.doctor) {
      const doc = res.data.doctor;
      this.isExistingDoctorMatch = true;
      this.matchedDoctorId = doc.id ? Number(doc.id) : 0;
      const linkedMatch = this.findExistingHospitalDoctor(doc.registrationNumber || regNo, doc.mobileNumber, this.matchedDoctorId);
      const isAlreadyLinked = this.isAlreadyLinkedToCurrentHospital(doc, linkedMatch);
      this.duplicateExistingDoctor = linkedMatch || (isAlreadyLinked ? doc : null);
      this.lookupStatusMsg = isAlreadyLinked
        ? `Doctor profile already exists under your hospital (${doc.registrationNumber || regNo}).`
        : 'Doctor profile found! Details have been auto-filled. Review and submit to link this doctor to your hospital.';

      const specId = (typeof doc.specialization === 'object' ? doc.specialization?.id : undefined) ?? doc.specializationId ?? '';
      const deptId = (typeof doc.department === 'object' ? doc.department?.id : undefined) ?? doc.departmentId ?? '';
      const modes = Array.isArray(doc.consultationModes)
        ? doc.consultationModes
            .map((m: any) => (typeof m === 'object' ? Number(m?.id) : Number(m)))
            .filter((n: number) => n > 0)
        : [];
      this.selectedModeIds = modes.length
        ? modes
        : (this.masterData.consultationModes?.length ? [this.masterData.consultationModes[0].id] : [1]);

      this.existingProfilePhotoUrl = doc.profilePhotoUrl ? this.commonService.formatMediaUrl(doc.profilePhotoUrl) : '';
      this.photoPreviewUrl = this.existingProfilePhotoUrl;
      this.matchedDoctorDocs = this.extractExistingDoctorDocs(doc);

      let mobileFormatted = (doc.mobileNumber || '').trim();
      if (mobileFormatted && !mobileFormatted.startsWith('+91')) {
        const digits = mobileFormatted.replace(/\D/g, '').slice(-10);
        mobileFormatted = digits ? `+91${digits}` : '+91';
      }

      this.doctorForm.reset({
        fullName: doc.fullName || '',
        mobileNumber: mobileFormatted || '+91',
        gender: doc.gender || 'MALE',
        email: doc.email || '',
        qualification: doc.qualification || '',
        specializationId: specId,
        departmentId: deptId,
        professionalExperienceDate: this.formatDateForInput(doc.professionalExperienceDate),
        registrationNumber: doc.registrationNumber || regNo,
        registrationCouncil: doc.registrationCouncil || '',
        hospitalName: doc.hospitalName || (Array.isArray(doc.hospitals) && doc.hospitals[0]?.hospitalName) || '',
        address: doc.address || '',
        pinCode: doc.pinCode || ''
      });
    } else {
      this.isExistingDoctorMatch = false;
      this.matchedDoctorId = 0;
      this.existingProfilePhotoUrl = '';
      this.matchedDoctorDocs = [];
      this.photoPreviewUrl = '';
      this.lookupStatusMsg = `No doctor found with registration number "${regNo}". Fill in the details below to register as a new doctor.`;
      this.doctorForm.patchValue({ registrationNumber: regNo });
    }

    this.submitted = false;
    this.modalErrorMsg = '';
    this.modalFieldErrors = [];
    this.registerStep = 'form';
  }

  backToLookupStep(): void {
    this.registerStep = 'lookup';
    this.lookupErrorMsg = '';
    this.modalErrorMsg = '';
    this.modalFieldErrors = [];
  }

  private extractExistingDoctorDocs(doc: any): Array<{ documentId?: any; documentName: string; documentUrl: string }> {
    if (!doc) return [];
    const list: Array<{ documentId?: any; documentName: string; documentUrl: string }> = [];
    if (Array.isArray(doc.documents) && doc.documents.length > 0) {
      doc.documents.forEach((d: any, idx: number) => {
        const rawUrl = typeof d === 'string'
          ? d
          : (d?.documentUrl || d?.url || d?.fileUrl || d?.documentPath || '');
        if (!rawUrl) return;
        const name = (typeof d === 'object' ? (d?.documentName || d?.name || d?.documentType) : '') ||
          String(rawUrl).split('/').pop()?.split('?')[0] ||
          `Document ${idx + 1}`;
        list.push({
          documentId: typeof d === 'object' ? d?.documentId : idx + 1,
          documentName: name,
          documentUrl: rawUrl
        });
      });
    } else if (Array.isArray(doc.documentUrls) && doc.documentUrls.length > 0) {
      doc.documentUrls.filter(Boolean).forEach((url: string, idx: number) => {
        list.push({
          documentId: idx + 1,
          documentName: String(url).split('/').pop()?.split('?')[0] || `Document ${idx + 1}`,
          documentUrl: url
        });
      });
    }
    return list;
  }

  openDocumentViewer(url: string, name?: string): void {
    if (!url) return;
    const isPdf = /\.pdf(\?|$)/i.test(url) || /\.pdf$/i.test(name || '');
    this.enlargedDoc = {
      url,
      safeUrl: isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : undefined,
      name: name || 'Document Preview',
      isPdf
    };
  }

  openLocalFileViewer(file: File): void {
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    this.enlargedDoc = {
      url: objUrl,
      safeUrl: isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(objUrl) : undefined,
      name: file.name || 'Document Preview',
      isPdf,
      isObjectUrl: true
    };
  }

  closeDocumentViewer(): void {
    if (this.enlargedDoc?.isObjectUrl && this.enlargedDoc.url) {
      URL.revokeObjectURL(this.enlargedDoc.url);
    }
    this.enlargedDoc = null;
  }

  get activeQualificationsList(): string[] {
    return (Array.isArray(this.masterData?.qualifications) && this.masterData.qualifications.length > 0)
      ? this.masterData.qualifications
      : this.qualificationsList;
  }

  get filteredGenders(): string[] {
    const q = (this.dropdownSearch.gender || '').trim().toLowerCase();
    const list = ['MALE', 'FEMALE', 'OTHER'];
    return q ? list.filter(g => g.toLowerCase().includes(q)) : list;
  }

  get filteredQualifications(): string[] {
    const q = (this.dropdownSearch.qualification || '').trim().toLowerCase();
    const list = this.activeQualificationsList;
    return q ? list.filter(item => item.toLowerCase().includes(q)) : list;
  }

  get filteredSpecializations(): Array<{ id: number; categoryName: string }> {
    const q = (this.dropdownSearch.specialization || '').trim().toLowerCase();
    const list = this.masterData?.specializations || [];
    return q ? list.filter(s => (s.categoryName || '').toLowerCase().includes(q)) : list;
  }

  get filteredDepartments(): Array<{ id: number; categoryName: string }> {
    const q = (this.dropdownSearch.department || '').trim().toLowerCase();
    const list = this.masterData?.departments || [];
    return q ? list.filter(d => (d.categoryName || '').toLowerCase().includes(q)) : list;
  }

  get filteredCouncils(): string[] {
    const q = (this.dropdownSearch.council || '').trim().toLowerCase();
    const list = this.masterData?.registrationCouncils || [];
    return q ? list.filter(c => String(c || '').toLowerCase().includes(q)) : list;
  }

  get filteredMasterHospitals(): Array<{ id: number; hospitalName: string; location?: string | null }> {
    const list = this.masterData?.hospitals || [];
    const q = (this.dropdownSearch.hospital || '').trim().toLowerCase();
    if (!q) return list;
    return list.filter(h => (h.hospitalName || '').toLowerCase().includes(q));
  }

  getSelectedSpecializationLabel(): string {
    const val = this.doctorForm?.get('specializationId')?.value;
    if (val === null || val === undefined || val === '') return '';
    const fromMaster = this.masterData?.specializations?.find(s => String(s.id) === String(val))?.categoryName;
    if (fromMaster) return fromMaster;
    const rawSpec = this.editingDoctor?.specialization as any;
    return (typeof rawSpec === 'object' ? (rawSpec?.categoryName || rawSpec?.name) : '') || this.editingDoctor?.specializationName || '';
  }

  getSelectedDepartmentLabel(): string {
    const val = this.doctorForm?.get('departmentId')?.value;
    if (val === null || val === undefined || val === '') return '';
    const fromMaster = this.masterData?.departments?.find(d => String(d.id) === String(val))?.categoryName;
    if (fromMaster) return fromMaster;
    const rawDept = this.editingDoctor?.department as any;
    return (typeof rawDept === 'object' ? (rawDept?.categoryName || rawDept?.name) : '') || this.editingDoctor?.departmentName || '';
  }

  toggleFormDropdown(
    key: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospital',
    event: Event
  ): void {
    event.stopPropagation();
    const next = this.activeFormDropdown === key ? null : key;
    if (this.activeFormDropdown && !next) {
      this.markDropdownControlTouched(this.activeFormDropdown);
    }
    this.activeFormDropdown = next;
    if (next) {
      this.dropdownSearch[next] = '';
    }
  }

  private markDropdownControlTouched(
    key: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospital'
  ): void {
    const controlMap: Record<typeof key, string> = {
      gender: 'gender',
      qualification: 'qualification',
      specialization: 'specializationId',
      department: 'departmentId',
      council: 'registrationCouncil',
      hospital: 'hospitalName'
    };
    this.doctorForm?.get(controlMap[key])?.markAsTouched();
  }

  selectFormDropdownOption(controlName: string, value: any): void {
    const ctrl = this.doctorForm?.get(controlName);
    ctrl?.setValue(value);
    ctrl?.markAsDirty();
    ctrl?.markAsTouched();
    this.activeFormDropdown = null;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (this.activeFormDropdown && (!target || !target.closest('.hd-hosp-wrap'))) {
      this.markDropdownControlTouched(this.activeFormDropdown);
      this.activeFormDropdown = null;
    }
  }

  closeModal(): void {
    if (this.isSubmitting) return;
    this.activeFormDropdown = null;
    this.isResubmitMode = false;
    this.isModalOpen = false;
  }

  toggleModeId(id: number): void {
    const idx = this.selectedModeIds.indexOf(id);
    if (idx > -1) {
      this.selectedModeIds.splice(idx, 1);
    } else {
      this.selectedModeIds.push(id);
    }
  }

  onPhotoSelected(event: any): void {
    this.fileValidationError = '';
    this.photoErrorMsg = '';
    const input = event?.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      this.photoErrorMsg = 'Profile photo must be JPEG or PNG.';
      this.fileValidationError = this.photoErrorMsg;
      if (input) input.value = '';
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      this.photoErrorMsg = 'Profile photo must be non-empty and under 10 MB.';
      this.fileValidationError = this.photoErrorMsg;
      if (input) input.value = '';
      return;
    }

    this.selectedPhotoFile = file;
    this.removeExistingPhoto = false;
    const reader = new FileReader();
    reader.onload = () => {
      this.photoPreviewUrl = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  onCertFilesSelected(event: any): void {
    this.fileValidationError = '';
    this.certErrorMsg = '';
    const input = event?.target as HTMLInputElement | null;
    const files: File[] = Array.from(input?.files || []);
    if (!files.length) return;

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    const maxSingle = 10 * 1024 * 1024;
    let totalBytes = this.selectedCertFiles.reduce((acc, f) => acc + f.size, 0) + (this.selectedPhotoFile?.size || 0);

    for (const f of files) {
      if (!allowed.includes(f.type)) {
        this.certErrorMsg = `Unsupported file "${f.name}". Allowed: PDF, JPEG, PNG.`;
        this.fileValidationError = this.certErrorMsg;
        if (input) input.value = '';
        return;
      }
      if (f.size === 0 || f.size > maxSingle) {
        this.certErrorMsg = `File "${f.name}" exceeds the 10 MB limit.`;
        this.fileValidationError = this.certErrorMsg;
        if (input) input.value = '';
        return;
      }
      totalBytes += f.size;
    }

    if (totalBytes > 50 * 1024 * 1024) {
      this.certErrorMsg = 'Total upload size exceeds 50 MB.';
      this.fileValidationError = this.certErrorMsg;
      if (input) input.value = '';
      return;
    }

    this.selectedCertFiles = [...this.selectedCertFiles, ...files];
    if (input) input.value = '';
  }

  removeCertFile(idx: number): void {
    this.selectedCertFiles.splice(idx, 1);
    if (this.modalMode === 'register' && !this.isExistingDoctorMatch && this.selectedCertFiles.length === 0 && this.submitted) {
      this.certErrorMsg = 'At least one certificate document (PDF/JPEG/PNG) is required.';
    }
  }

  async submitDoctorModal(): Promise<void> {
    this.submitted = true;
    this.modalErrorMsg = '';
    this.modalFieldErrors = [];
    this.fileValidationError = '';
    this.photoErrorMsg = '';
    this.certErrorMsg = '';
    this.doctorForm.markAllAsTouched();

    const hasValidPhoto = !!this.selectedPhotoFile || this.isExistingDoctorMatch;
    const hasValidDocs = this.selectedCertFiles.length > 0 || this.isExistingDoctorMatch;
    const missingModes = this.selectedModeIds.length === 0;
    const missingPhoto = this.modalMode === 'register' && !hasValidPhoto;
    const missingCerts = this.modalMode === 'register' && !hasValidDocs;

    if (missingPhoto) {
      this.photoErrorMsg = 'Profile photo (JPEG/PNG, max 10 MB) is required.';
    }
    if (missingCerts) {
      this.certErrorMsg = 'At least one certificate document (PDF/JPEG/PNG) is required.';
    }

    if (this.doctorForm.invalid || missingModes || missingPhoto || missingCerts) {
      this.modalErrorMsg = 'Please fix all highlighted required fields before submitting.';
      return;
    }

    const raw = this.doctorForm.getRawValue();
    if (raw.professionalExperienceDate > this.todayDate) {
      this.modalErrorMsg = 'Professional experience date cannot be in the future.';
      return;
    }

    let preCheckMobile = String(raw.mobileNumber || '').trim().replace(/\s+/g, '');
    if (!preCheckMobile.startsWith('+91')) {
      preCheckMobile = '+91' + preCheckMobile.replace(/^\+?91/, '');
    }
    if (this.modalMode === 'register') {
      const existingHospitalDoc =
        this.findExistingHospitalDoctor(raw.registrationNumber, preCheckMobile, this.matchedDoctorId) ||
        this.duplicateExistingDoctor;
      if (existingHospitalDoc) {
        const regLabel = String(raw.registrationNumber || existingHospitalDoc.registrationNumber || '').trim();
        this.openProfileExistsPopup(
          regLabel
            ? `Doctor profile already exists (Reg. No: ${regLabel}). This doctor is already registered under your hospital.`
            : 'Doctor profile already exists. This doctor is already registered under your hospital.',
          existingHospitalDoc
        );
        return;
      }
    }

    const formData = new FormData();
    if (this.modalMode === 'edit' && this.editingDoctor?.id) {
      formData.append('id', String(this.editingDoctor.id));
    }
    if (this.modalMode === 'edit' && this.isResubmitMode) {
      formData.append('registrationStatus', 'PENDING');
      formData.append('approvalStatus', 'PENDING');
    }

    formData.append('fullName', String(raw.fullName || '').trim());

    let formattedMobile = String(raw.mobileNumber || '').trim().replace(/\s+/g, '');
    if (!formattedMobile.startsWith('+91')) {
      formattedMobile = '+91' + formattedMobile.replace(/^\+?91/, '');
    }
    formData.append('mobileNumber', formattedMobile);

    formData.append('gender', String(raw.gender || 'MALE'));
    formData.append('email', String(raw.email || '').trim());
    formData.append('qualification', String(raw.qualification || '').trim());
    formData.append('specializationId', String(raw.specializationId || ''));
    if (raw.departmentId) {
      formData.append('departmentId', String(raw.departmentId));
    }
    formData.append('professionalExperienceDate', this.formatDateForInput(raw.professionalExperienceDate));
    formData.append('registrationNumber', String(raw.registrationNumber || '').trim());
    formData.append('registrationCouncil', String(raw.registrationCouncil || '').trim());
    const effectiveHospitalName = String(raw.hospitalName || '').trim();
    if (effectiveHospitalName) {
      formData.append('hospitalName', effectiveHospitalName);
      const matchedHosp = this.masterData?.hospitals?.find(
        h => String(h.hospitalName || '').trim().toLowerCase() === effectiveHospitalName.toLowerCase()
      );
      if (matchedHosp?.id) {
        formData.append('hospitalIds', String(matchedHosp.id));
      } else if (this.selectedHospitalIds.length > 0) {
        this.selectedHospitalIds.forEach(id => formData.append('hospitalIds', String(id)));
      }
    } else if (this.selectedHospitalIds.length > 0) {
      this.selectedHospitalIds.forEach(id => formData.append('hospitalIds', String(id)));
    }
    formData.append('address', String(raw.address || '').trim());
    formData.append('pinCode', String(raw.pinCode || '').trim());

    this.selectedModeIds.forEach(id => {
      formData.append('consultationModeIds', String(id));
      formData.append('consultationModes', String(id));
      const foundMode = this.masterData.consultationModes?.find(m => Number(m.id) === Number(id));
      if (foundMode?.modeCode) {
        formData.append('consultationModes', foundMode.modeCode);
      }
    });

    if (this.selectedPhotoFile) {
      formData.append('uploadPhoto', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('profilePhoto', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('photo', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('profileImage', this.selectedPhotoFile, this.selectedPhotoFile.name);
    } else if (this.modalMode === 'edit' && this.removeExistingPhoto) {
      formData.append('profilePhoto', 'null');
    }

    if (this.selectedCertFiles.length > 0) {
      this.selectedCertFiles.forEach(file => {
        formData.append('uploadFiles', file, file.name);
        formData.append('documents', file, file.name);
      });
    }

    this.isSubmitting = true;
    const res = this.modalMode === 'register'
      ? await this.doctorService.registerDoctor(formData)
      : await this.doctorService.updateProfile(formData);
    this.isSubmitting = false;

    const combinedResMsg = String(res.message || '');
    const isDuplicateResponse =
      this.modalMode === 'register' &&
      (res.status === 409 ||
        Boolean(res.data?.alreadyExists || res.data?.alreadyLinked) ||
        /(already\s*(exist|regist|link)|profile.*already|duplicate)/i.test(combinedResMsg));

    if (isDuplicateResponse) {
      const regLabel = String(raw.registrationNumber || '').trim();
      const dupDoc =
        this.findExistingHospitalDoctor(raw.registrationNumber, formattedMobile, this.matchedDoctorId) ||
        this.duplicateExistingDoctor;
      this.openProfileExistsPopup(
        combinedResMsg || (regLabel ? `Doctor profile already exists (Reg. No: ${regLabel}).` : 'Doctor profile already exists.'),
        dupDoc
      );
      return;
    }

    if (!res.success) {
      this.modalErrorMsg = res.message || `Request failed (${res.status || 'error'}).`;
      this.modalFieldErrors = this.parseServerFieldErrors(res.errors);
      this.applyServerFieldErrors(this.modalFieldErrors, res.message || '', res.status);
      return;
    }

    const isEditingRejectedDoctor =
      this.modalMode === 'edit' &&
      (this.isResubmitMode || String(this.editingDoctor?.registrationStatus || '').toUpperCase() === 'REJECTED');

    if (isEditingRejectedDoctor && this.editingDoctor) {
      const cleanMobile = (this.editingDoctor.mobileNumber || '').replace(/\D/g, '').slice(-10);
      this.doctorService.markDoctorResubmitted(this.editingDoctor.id, this.editingDoctor.mobileNumber);
      try {
        const pendingRaw = localStorage.getItem('pending_doctor_registrations');
        if (pendingRaw) {
          const list = JSON.parse(pendingRaw);
          if (Array.isArray(list)) {
            const updated = list.map((d: any) => {
              const dMob = (d?.phone || d?.mobileNumber || '').replace(/\D/g, '').slice(-10);
              if ((cleanMobile && dMob === cleanMobile) || String(d?.id || '') === String(this.editingDoctor?.id || '')) {
                return { ...d, status: 'Pending', registrationStatus: 'PENDING', approvalStatus: 'PENDING', notes: '' };
              }
              return d;
            });
            localStorage.setItem('pending_doctor_registrations', JSON.stringify(updated));
          }
        }
      } catch {}
    }

    const wasResubmit = isEditingRejectedDoctor;
    this.isModalOpen = false;
    this.isResubmitMode = false;
    this.successMessage = wasResubmit
      ? 'Doctor application resubmitted successfully for administrator review.'
      : (res.message || (this.modalMode === 'register' ? 'Doctor registered successfully.' : 'Doctor profile updated successfully.'));
    await this.loadDoctorsAndMasterData();
  }
}
