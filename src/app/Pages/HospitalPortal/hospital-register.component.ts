import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { WebapiService } from '../../services/webapi.service';
import { DoctorService } from '../../services/doctor.service';

@Component({
  selector: 'app-hospital-register',
  templateUrl: './hospital-register.component.html',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  styles: [`
    .hr-bg {
      min-height: 100vh;
      background: linear-gradient(135deg, #0369A1 0%, #0284C7 52%, #0EA5E9 100%);
      padding: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      box-sizing: border-box;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .hr-bg-photo {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      filter: blur(6px);
      transform: scale(1.04);
      pointer-events: none;
      z-index: 0;
    }

    .hr-bg-tint {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.52);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      pointer-events: none;
      z-index: 0;
    }

    .hr-container {
      width: 100%;
      max-width: 740px;
      margin: 0 auto;
      position: relative;
      z-index: 1;
    }

    .hr-card {
      background: #FFFFFF;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.35);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      max-height: calc(100vh - 32px);
    }

    .hr-hero {
      background: linear-gradient(135deg, #0369A1 0%, #0284C7 55%, #0EA5E9 100%);
      color: #FFFFFF;
      padding: 16px 24px;
      flex-shrink: 0;
    }

    .hr-hero h1 {
      color: #FFFFFF !important;
    }

    .hr-step-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 12px;
    }

    .hr-step-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      color: rgba(255, 255, 255, 0.85);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    .hr-step-pill.active {
      background: #FFFFFF;
      color: #0369A1;
      border-color: #FFFFFF;
    }

    .hr-step-pill.completed {
      background: rgba(16, 185, 129, 0.24);
      color: #ECFDF5;
      border-color: rgba(167, 243, 208, 0.5);
    }

    .hr-body {
      padding: 18px 24px;
      overflow-y: auto;
      flex: 1;
      min-height: 0;
      scrollbar-width: thin;
      scrollbar-color: #0284C7 #F1F5F9;
    }

    .hr-body::-webkit-scrollbar {
      width: 6px;
    }
    .hr-body::-webkit-scrollbar-track {
      background: #F1F5F9;
    }
    .hr-body::-webkit-scrollbar-thumb {
      background: #0284C7;
      border-radius: 4px;
    }

    .hr-section-title {
      font-size: 12px;
      font-weight: 700;
      color: #0284C7;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin: 0 0 10px 0;
      padding-bottom: 5px;
      border-bottom: 1px solid #E2E8F0;
    }

    .hr-label {
      font-size: 12px;
      font-weight: 600;
      color: #334155;
      margin-bottom: 4px;
      display: block;
    }

    .hr-input {
      width: 100%;
      height: 38px;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 8px;
      padding: 7px 11px;
      font-size: 13px;
      color: #0F172A;
      outline: none;
      transition: all 0.15s ease;
    }

    .hr-input:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
    }

    .hr-err {
      font-size: 11px;
      color: #DC2626;
      margin-top: 3px;
      font-weight: 500;
    }

    .hr-btn-primary {
      background: linear-gradient(135deg, #0284C7 0%, #0369A1 100%);
      color: #FFFFFF;
      border: none;
      border-radius: 10px;
      padding: 9px 20px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(2, 132, 199, 0.25);
    }

    .hr-btn-primary:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .hr-hosp-dropdown {
      position: relative;
      width: 100%;
    }

    .hr-hosp-trigger {
      width: 100%;
      height: 38px;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 8px;
      padding: 7px 11px;
      font-size: 13px;
      color: #0F172A;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }

    .hr-hosp-trigger.open,
    .hr-hosp-trigger:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.14);
      outline: none;
    }

    .hr-hosp-panel {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      right: 0;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.16);
      z-index: 40;
      overflow: hidden;
    }

    .hr-hosp-search-wrap {
      padding: 8px;
      border-bottom: 1px solid #E2E8F0;
      background: #F8FAFC;
    }

    .hr-hosp-list {
      max-height: 220px;
      overflow-y: auto;
      padding: 4px;
    }

    .hr-hosp-opt {
      width: 100%;
      border: 0;
      background: transparent;
      text-align: left;
      padding: 8px 10px;
      border-radius: 7px;
      font-size: 13px;
      color: #0F172A;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .hr-hosp-opt:hover {
      background: #EFF6FF;
      color: #0369A1;
    }

    .hr-hosp-opt.active {
      background: #E0F2FE;
      color: #0369A1;
      font-weight: 600;
    }

    @media (max-width: 576px) {
      .hr-hero, .hr-body {
        padding: 14px 16px;
      }
    }
  `]
})
export class HospitalRegisterComponent implements OnInit {
  currentStep = 1;
  registerForm!: FormGroup;
  isSubmitting = false;
  errorMessage = '';
  serverFieldErrors: Array<{ field: string; message: string }> = [];
  registrationSuccessData: any = null;
  showPassword = false;
  showConfirmPassword = false;
  masterHospitals: Array<{ id: number; hospitalName: string; location?: string | null }> = [];
  isLoadingHospitals = false;
  hospitalLoadError = '';
  isHospitalDropdownOpen = false;
  hospitalSearchTerm = '';

  isHospitalTypeDropdownOpen = false;
  hospitalTypeSearchTerm = '';

  hospitalTypes: Array<{ id: number; name: string }> = [
    { id: 1, name: 'Multi-Specialty Hospital' },
    { id: 2, name: 'Specialty Clinic / Nursing Home' },
    { id: 3, name: 'Diagnostic & Medical Center' },
    { id: 4, name: 'Maternity & Children Hospital' },
    { id: 5, name: 'Super-Specialty Hospital' }
  ];

  currentYear = new Date().getFullYear();

  constructor(
    private fb: FormBuilder,
    private webApiService: WebapiService,
    private doctorService: DoctorService,
    private router: Router,
    private elRef: ElementRef
  ) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (this.isHospitalDropdownOpen && !this.elRef.nativeElement.querySelector('.hr-hosp-dropdown')?.contains(event.target as Node)) {
      this.isHospitalDropdownOpen = false;
      this.registerForm.get('hospitalDetails.name')?.markAsTouched();
    }
    if (this.isHospitalTypeDropdownOpen && !this.elRef.nativeElement.querySelector('.hr-type-dropdown')?.contains(event.target as Node)) {
      this.isHospitalTypeDropdownOpen = false;
      this.registerForm.get('hospitalDetails.typeId')?.markAsTouched();
    }
  }

  get filteredHospitalTypes(): Array<{ id: number; name: string }> {
    const q = (this.hospitalTypeSearchTerm || '').trim().toLowerCase();
    if (!q) return this.hospitalTypes;
    return this.hospitalTypes.filter(t => (t.name || '').toLowerCase().includes(q));
  }

  get selectedHospitalTypeLabel(): string {
    const rawId = this.registerForm?.get('hospitalDetails.typeId')?.value;
    if (rawId === null || rawId === undefined || rawId === '') return '';
    return this.hospitalTypes.find(t => String(t.id) === String(rawId))?.name || '';
  }

  toggleHospitalTypeDropdown(): void {
    this.isHospitalDropdownOpen = false;
    this.isHospitalTypeDropdownOpen = !this.isHospitalTypeDropdownOpen;
    if (this.isHospitalTypeDropdownOpen) {
      this.hospitalTypeSearchTerm = '';
    } else {
      this.registerForm.get('hospitalDetails.typeId')?.markAsTouched();
    }
  }

  selectHospitalType(item: { id: number; name: string }): void {
    this.registerForm.get('hospitalDetails.typeId')?.setValue(item.id);
    this.registerForm.get('hospitalDetails.typeId')?.markAsDirty();
    this.registerForm.get('hospitalDetails.typeId')?.markAsTouched();
    this.isHospitalTypeDropdownOpen = false;
    this.hospitalTypeSearchTerm = '';
  }

  get filteredMasterHospitals(): Array<{ id: number; hospitalName: string; location?: string | null }> {
    const q = (this.hospitalSearchTerm || '').trim().toLowerCase();
    if (!q) return this.masterHospitals;
    return this.masterHospitals.filter(h => (h.hospitalName || '').toLowerCase().includes(q));
  }

  get selectedHospitalName(): string {
    return String(this.registerForm?.get('hospitalDetails.name')?.value || '').trim();
  }

  toggleHospitalDropdown(): void {
    if (this.isLoadingHospitals && !this.masterHospitals.length) return;
    this.isHospitalTypeDropdownOpen = false;
    this.isHospitalDropdownOpen = !this.isHospitalDropdownOpen;
    if (this.isHospitalDropdownOpen) {
      this.hospitalSearchTerm = '';
    } else {
      this.registerForm.get('hospitalDetails.name')?.markAsTouched();
    }
  }

  selectMasterHospital(hospitalName: string): void {
    this.registerForm.get('hospitalDetails.name')?.setValue(hospitalName);
    this.registerForm.get('hospitalDetails.name')?.markAsDirty();
    this.registerForm.get('hospitalDetails.name')?.markAsTouched();
    this.isHospitalDropdownOpen = false;
    this.hospitalSearchTerm = '';
  }

  ngOnInit(): void {
    this.registerForm = this.fb.group({
      hospitalDetails: this.fb.group({
        name: ['', [Validators.required, Validators.pattern(/\S/)]],
        registrationNumber: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)]],
        typeId: [null, [Validators.required, Validators.min(1)]],
        yearOfEstablishment: ['', [Validators.required, Validators.pattern(/^\s*-?[0-9]+\s*$/)]]
      }),
      address: this.fb.group({
        line1: ['', [Validators.required, Validators.pattern(/\S/)]],
        line2: [''],
        landmark: [''],
        city: ['', [Validators.required, Validators.pattern(/\S/)]],
        district: ['', [Validators.required, Validators.pattern(/\S/)]],
        state: ['', [Validators.required, Validators.pattern(/\S/)]],
        country: ['India', [Validators.required, Validators.pattern(/\S/)]],
        postalCode: ['', [Validators.required, Validators.maxLength(20), Validators.pattern(/\S/)]]
      }),
      contact: this.fb.group({
        primaryPhone: ['', [Validators.required, Validators.pattern(/^\s*\+?[0-9]{7,15}\s*$/)]],
        secondaryPhone: ['', [Validators.pattern(/^(\s*\+?[0-9]{7,15}\s*)?$/)]],
        email: ['', [Validators.required, Validators.email]],
        website: ['', [Validators.maxLength(200)]],
        emergencyContact: ['', [Validators.pattern(/^(\s*\+?[0-9]{7,15}\s*)?$/)]]
      }),
      license: this.fb.group({
        licenseNumber: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)]],
        validFrom: ['', [Validators.required]],
        validTo: [''],
        licenseExpiry: ['', [Validators.required]],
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
        employeeCode: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(/\S/)]],
        name: ['', [Validators.required, Validators.pattern(/\S/)]],
        phone: ['', [Validators.required, Validators.pattern(/^\s*\+?[0-9]{7,15}\s*$/)]],
        email: ['', [Validators.required, Validators.email]],
        designation: ['', [Validators.maxLength(100)]],
        password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(64)]],
        confirmPassword: ['', [Validators.required]]
      }),
      termsAccepted: [true, [Validators.requiredTrue]]
    });
    this.loadMasterHospitals();
    this.loadMasterHospitalTypes();
  }

  async loadMasterHospitalTypes(): Promise<void> {
    const res = await this.doctorService.getMasterDataHospitalTypes();
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      this.hospitalTypes = res.data;
    }
  }

  async loadMasterHospitals(): Promise<void> {
    this.isLoadingHospitals = true;
    this.hospitalLoadError = '';
    const res = await this.doctorService.getMasterDataHospitals();
    this.isLoadingHospitals = false;
    if (res.success && Array.isArray(res.data)) {
      this.masterHospitals = res.data.filter(h => !!h?.hospitalName);
    } else {
      this.masterHospitals = [];
      this.hospitalLoadError = res.status === 401
        ? 'Unable to load hospital names due to authorization restrictions. Please try again.'
        : (res.message || 'Unable to load hospital names.');
    }
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  onLicenseFilePicked(event: any): void {
    const file = event?.target?.files?.[0];
    if (file) {
      this.registerForm.get('license.documentPath')?.setValue(`/docs/${file.name}`);
    }
  }

  goToStep(step: number): void {
    if (step < this.currentStep) {
      this.errorMessage = '';
      this.currentStep = step;
      return;
    }
    if (step === 2 && this.validateStep1()) {
      this.currentStep = 2;
    } else if (step === 3 && this.validateStep1() && this.validateStep2()) {
      this.currentStep = 3;
    }
  }

  nextStep(): void {
    this.errorMessage = '';
    if (this.currentStep === 1 && this.validateStep1()) {
      this.currentStep = 2;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (this.currentStep === 2 && this.validateStep2()) {
      this.currentStep = 3;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  prevStep(): void {
    this.errorMessage = '';
    if (this.currentStep > 1) {
      this.currentStep--;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private validateStep1(): boolean {
    const hd = this.registerForm.get('hospitalDetails') as FormGroup;
    const addr = this.registerForm.get('address') as FormGroup;
    hd.markAllAsTouched();
    addr.markAllAsTouched();
    if (hd.invalid || addr.invalid) {
      this.errorMessage = 'Please complete all required Hospital Details and Address fields.';
      return false;
    }
    return true;
  }

  private validateStep2(): boolean {
    const contact = this.registerForm.get('contact') as FormGroup;
    const license = this.registerForm.get('license') as FormGroup;
    contact.markAllAsTouched();
    license.markAllAsTouched();

    if (contact.invalid || license.invalid) {
      this.errorMessage = 'Please complete all required Contact and License fields accurately.';
      return false;
    }

    const validFrom = license.get('validFrom')?.value;
    const validTo = license.get('validTo')?.value;
    const expiry = license.get('licenseExpiry')?.value;
    const today = this.getTodayDate();
    if (expiry && expiry <= today) {
      this.errorMessage = 'License expiry date must be in the future.';
      return false;
    }
    const effectiveEnd = validTo || expiry;
    if (validFrom && effectiveEnd && effectiveEnd < validFrom) {
      this.errorMessage = 'Effective license end date must be on or after the Valid From date.';
      return false;
    }
    return true;
  }

  get passwordMismatch(): boolean {
    const pwd = this.registerForm.get('admin.password')?.value || '';
    const confirm = this.registerForm.get('admin.confirmPassword')?.value || '';
    return Boolean(confirm) && pwd !== confirm;
  }

  submitHospitalRegistration(): void {
    this.errorMessage = '';
    this.serverFieldErrors = [];
    this.registerForm.markAllAsTouched();

    if (!this.validateStep1() || !this.validateStep2()) {
      return;
    }

    const adminGroup = this.registerForm.get('admin') as FormGroup;
    const statutoryGroup = this.registerForm.get('statutory') as FormGroup;
    const termsCtrl = this.registerForm.get('termsAccepted');

    if (adminGroup.invalid || statutoryGroup.invalid) {
      this.errorMessage = 'Please fix the highlighted fields in Statutory or Admin Account details.';
      return;
    }

    const pwd = String(adminGroup.get('password')?.value || '');
    const confirm = String(adminGroup.get('confirmPassword')?.value || '');
    if (pwd !== confirm) {
      this.errorMessage = 'Admin Password and Confirm Password must match.';
      return;
    }

    if (!termsCtrl?.value) {
      this.errorMessage = 'You must accept the terms and conditions to register the hospital.';
      return;
    }

    const raw = this.registerForm.getRawValue();

    const contactPayload: any = {
      primaryPhone: String(raw.contact.primaryPhone || '').trim(),
      email: String(raw.contact.email || '').trim().toLowerCase()
    };
    if (raw.contact.secondaryPhone?.trim()) contactPayload.secondaryPhone = raw.contact.secondaryPhone.trim();
    if (raw.contact.website?.trim()) contactPayload.website = raw.contact.website.trim();
    if (raw.contact.emergencyContact?.trim()) contactPayload.emergencyContact = raw.contact.emergencyContact.trim();

    const licensePayload: any = {
      licenseNumber: String(raw.license.licenseNumber || '').trim(),
      validFrom: String(raw.license.validFrom || '').trim(),
      licenseExpiry: String(raw.license.licenseExpiry || '').trim()
    };
    if (raw.license.validTo?.trim()) licensePayload.validTo = raw.license.validTo.trim();
    if (raw.license.documentPath?.trim()) licensePayload.documentPath = raw.license.documentPath.trim();

    const statutoryPayload: any = {};
    if (raw.statutory.gstin?.trim()) statutoryPayload.gstin = raw.statutory.gstin.trim().toUpperCase();
    if (raw.statutory.pan?.trim()) statutoryPayload.pan = raw.statutory.pan.trim().toUpperCase();
    if (raw.statutory.bankAccountHolder?.trim()) statutoryPayload.bankAccountHolder = raw.statutory.bankAccountHolder.trim();
    if (raw.statutory.bankAccountNumber?.trim()) statutoryPayload.bankAccountNumber = raw.statutory.bankAccountNumber.trim();
    if (raw.statutory.ifsc?.trim()) statutoryPayload.ifsc = raw.statutory.ifsc.trim().toUpperCase();

    const payload: any = {
      hospitalDetails: {
        name: String(raw.hospitalDetails.name || '').trim(),
        registrationNumber: String(raw.hospitalDetails.registrationNumber || '').trim(),
        typeId: Number(raw.hospitalDetails.typeId),
        yearOfEstablishment: Number(raw.hospitalDetails.yearOfEstablishment)
      },
      address: {
        line1: String(raw.address.line1 || '').trim(),
        ...(raw.address.line2?.trim() ? { line2: raw.address.line2.trim() } : {}),
        ...(raw.address.landmark?.trim() ? { landmark: raw.address.landmark.trim() } : {}),
        city: String(raw.address.city || '').trim(),
        district: String(raw.address.district || '').trim(),
        state: String(raw.address.state || '').trim(),
        country: String(raw.address.country || 'India').trim(),
        postalCode: String(raw.address.postalCode || '').trim()
      },
      contact: contactPayload,
      license: licensePayload,
      ...(Object.keys(statutoryPayload).length > 0 ? { statutory: statutoryPayload } : {}),
      admin: {
        employeeCode: String(raw.admin.employeeCode || '').trim(),
        name: String(raw.admin.name || '').trim(),
        phone: String(raw.admin.phone || '').trim(),
        email: String(raw.admin.email || '').trim().toLowerCase(),
        ...(raw.admin.designation?.trim() ? { designation: raw.admin.designation.trim() } : {}),
        password: pwd,
        confirmPassword: confirm
      },
      termsAccepted: true
    };

    this.isSubmitting = true;
    this.webApiService.RegisterHospital(payload).subscribe({
      next: (res: any) => {
        this.isSubmitting = false;
        const data = res?.data || res;
        if (!res || res.success === false) {
          this.errorMessage = res?.message || 'Hospital registration failed. Please review your details.';
          return;
        }

        const cachedProfile = {
          hospitalId: data?.hospitalId,
          employeeId: data?.employeeId,
          operationalStatus: data?.operationalStatus || 'ACTIVE',
          hospitalDetails: payload.hospitalDetails,
          address: payload.address,
          contact: payload.contact,
          license: payload.license,
          statutory: statutoryPayload,
          admin: {
            employeeCode: payload.admin.employeeCode,
            name: payload.admin.name,
            phone: payload.admin.phone,
            email: payload.admin.email,
            designation: payload.admin.designation || ''
          }
        };

        try {
          if (data?.hospitalId) {
            localStorage.setItem(`hospital_profile_${data.hospitalId}`, JSON.stringify(cachedProfile));
          }
          localStorage.setItem(`hospital_profile_${payload.admin.phone}`, JSON.stringify(cachedProfile));
          localStorage.setItem(`hospital_profile_+91${payload.admin.phone}`, JSON.stringify(cachedProfile));
        } catch {}

        this.registrationSuccessData = {
          hospitalId: data?.hospitalId,
          hospitalName: data?.hospitalName || payload.hospitalDetails.name,
          registrationNumber: data?.registrationNumber || payload.hospitalDetails.registrationNumber,
          operationalStatus: data?.operationalStatus || 'ACTIVE',
          employeeId: data?.employeeId,
          adminPhone: payload.admin.phone,
          registrationMessage:
            data?.registrationMessage ||
            res?.message ||
            'Hospital registered successfully. Admin can now login with mobile and password.'
        };
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (err: any) => {
        this.isSubmitting = false;
        const body = err?.error;
        this.errorMessage = body?.message || err?.message || 'Hospital registration failed. Please verify your inputs.';
        if (body?.validationErrors && typeof body.validationErrors === 'object') {
          this.serverFieldErrors = Object.entries(body.validationErrors).map(([field, msg]) => ({
            field,
            message: String(msg)
          }));
        } else if (body?.errors && typeof body.errors === 'object') {
          this.serverFieldErrors = Object.entries(body.errors).map(([field, msg]) => ({
            field,
            message: String(msg)
          }));
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  proceedToHospitalLogin(): void {
    const phone = this.registrationSuccessData?.adminPhone || this.registerForm.get('admin.phone')?.value || '';
    this.router.navigate(['/pages/login-boxed'], {
      queryParams: {
        portal: 'hospital',
        ...(phone ? { phone } : {})
      }
    });
  }
}
