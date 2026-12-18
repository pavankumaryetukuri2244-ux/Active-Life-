import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { CommonService } from '../../services/common.service';
import { DoctorService, FALLBACK_MASTER_DATA } from '../../services/doctor.service';
import { DoctorProfileData, MasterDataResponse } from '../../core/models/doctor-api.models';
import {
  getTabSessionItem,
  removeTabSessionItem,
  setTabSessionItem
} from '../../core/utils/tab-session.util';

@Component({
  selector: 'app-doctor-profile',
  templateUrl: './doctor-profile.component.html',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  styles: [`
    .dpr-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1120px;
      margin: 0 auto;
      color: #0F172A;
    }

    .dpr-hero {
      background: linear-gradient(135deg, #0082B3 0%, #00A0D2 100%);
      border-radius: 18px;
      padding: 24px 28px;
      color: #FFFFFF;
      margin-bottom: 24px;
      box-shadow: 0 8px 24px rgba(0, 136, 186, 0.2);
    }

    .dpr-upload-box {
      width: 72px;
      height: 72px;
      min-width: 72px;
      min-height: 72px;
      max-width: 72px;
      max-height: 72px;
      box-sizing: border-box;
      overflow: hidden;
      border: 1.5px dashed rgba(255, 255, 255, 0.7);
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.2s ease;
      flex-shrink: 0;
    }

    .dpr-upload-box img {
      display: block;
      width: 100%;
      height: 100%;
      max-width: 100%;
      max-height: 100%;
      object-fit: cover;
    }

    .dpr-header-photo {
      display: block;
      width: 72px;
      height: 72px;
      max-width: 72px;
      max-height: 72px;
      object-fit: cover;
      border-radius: 12px;
    }

    .dpr-upload-box:hover {
      background: rgba(255, 255, 255, 0.2);
      border-color: #FFFFFF;
    }

    .dpr-avatar-wrap {
      position: relative;
      width: 72px;
      height: 72px;
      flex: 0 0 72px;
    }

    .dpr-photo-remove {
      position: absolute;
      top: -7px;
      right: -7px;
      width: 23px;
      height: 23px;
      border: 1px solid #FECACA;
      border-radius: 50%;
      background: #FFFFFF;
      color: #DC2626;
      font-size: 16px;
      line-height: 18px;
      font-weight: 700;
      padding: 0;
      z-index: 2;
      box-shadow: 0 1px 4px rgba(15, 23, 42, .2);
    }

    .dpr-section-header {
      font-size: 13px;
      font-weight: 700;
      color: #0082B3;
      letter-spacing: 0.5px;
      margin: 0 0 16px 0;
      text-transform: uppercase;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .dpr-modal-backdrop {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 2000;
      padding: 16px;
    }

    .dpr-modal-card {
      background: #FFFFFF;
      border-radius: 20px;
      max-width: 520px;
      width: 100%;
      padding: 34px 30px;
      text-align: center;
      box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
    }

    .dpr-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px 26px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      margin-bottom: 20px;
    }

    .dpr-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 6px;
      display: block;
    }

    .dpr-input {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 12px;
      padding: 11px 14px;
      font-size: 14px;
      color: #0F172A;
      outline: none;
    }

    .dpr-input:focus {
      border-color: #00A0D2;
      background: #FFFFFF;
    }

    .custom-select-wrapper {
      position: relative;
      width: 100%;
    }

    .custom-select-trigger {
      cursor: pointer;
      user-select: none;
      background: #F8FAFC;
      transition: all 0.15s ease;
      min-height: 45px;
    }

    .custom-select-trigger:hover {
      border-color: #CBD5E1;
      background: #FFFFFF;
    }

    .custom-select-trigger.active {
      border-color: #00A0D2 !important;
      background: #FFFFFF !important;
      box-shadow: 0 0 0 3px rgba(0, 160, 210, 0.15) !important;
    }

    .placeholder-text {
      color: #94A3B8;
    }

    .chevron-icon {
      color: #64748B;
      transition: transform 0.2s ease;
      flex-shrink: 0;
      margin-left: 8px;
    }

    .chevron-icon.rotated {
      transform: rotate(180deg);
    }

    /* FORCES DROPDOWN TO ALWAYS OPEN DOWNWARDS */
    .custom-dropdown-menu {
      position: absolute;
      top: calc(100% + 4px) !important;
      left: 0;
      right: 0;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14), 0 4px 10px rgba(15, 23, 42, 0.06);
      max-height: 250px;
      overflow-y: auto;
      z-index: 1050;
      padding: 6px 0;
      animation: slideDownFade 0.15s ease-out;
    }

    @keyframes slideDownFade {
      from {
        opacity: 0;
        transform: translateY(-5px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .custom-dropdown-item {
      padding: 10px 16px;
      font-size: 13.5px;
      color: #1E293B;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .custom-dropdown-item:hover {
      background-color: #F0F9FF;
      color: #0088BA;
    }

    .custom-dropdown-item.selected {
      background-color: #E0F2FE;
      color: #0088BA;
      font-weight: 600;
    }

    .dpr-mode-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      border-radius: 12px;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      font-size: 13.5px;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
    }

    .dpr-mode-chip.selected {
      background: #E0F2FE;
      border-color: #38BDF8;
      color: #0369A1;
    }

    .dpr-submit-btn {
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #0088BA 0%, #00A8E8 100%);
      color: #FFFFFF;
      padding: 13px 26px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0, 136, 186, 0.25);
    }

    .dpr-submit-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .dpr-photo-preview {
      width: 78px;
      height: 78px;
      max-width: 78px;
      max-height: 78px;
      flex: 0 0 78px;
      border-radius: 16px;
      object-fit: cover;
      border: 1px solid #E2E8F0;
      background: #F1F5F9;
    }

    .dpr-document-viewer {
      position: fixed;
      inset: 0;
      z-index: 2100;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(15, 23, 42, .72);
    }

    .dpr-document-viewer-card {
      width: min(1000px, 96vw);
      height: min(820px, 92vh);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border-radius: 16px;
      background: #FFFFFF;
      box-shadow: 0 24px 60px rgba(15, 23, 42, .3);
    }

    .dpr-document-viewer-body {
      min-height: 0;
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #F1F5F9;
    }

    .dpr-document-viewer-body iframe { width: 100%; height: 100%; border: 0; background: #FFFFFF; }
    .dpr-document-viewer-body img { max-width: 100%; max-height: 100%; object-fit: contain; }
  `]
})
export class DoctorProfileComponent implements OnInit {
  @ViewChild('headerPhotoInput') headerPhotoInput?: ElementRef<HTMLInputElement>;

  profileForm!: FormGroup;
  masterData: MasterDataResponse = FALLBACK_MASTER_DATA;
  existingProfile: DoctorProfileData | null = null;

  todayDate = new Date().toISOString().split('T')[0];
  isEditMode = false;
  isApprovedDoctor = false;
  isLoading = true;
  isSubmitting = false;
  isSubmittedModalOpen = false;

  errorMessage = '';
  successMessage = '';
  fieldErrors: Record<string, string> = {};

  selectedModes: string[] = ['VIDEO', 'AUDIO', 'OFFLINE'];
  selectedPhotoFile: File | null = null;
  photoPreviewUrl = '';
  photoError = '';
  removeExistingPhoto = false;

  selectedCertFiles: File[] = [];
  existingDocUrls: string[] = [];
  previewDocumentUrl: SafeResourceUrl | null = null;
  previewDocumentImageUrl: string | null = null;
  previewDocumentTitle = '';
  previewDocumentIsImage = false;
  private previewObjectUrl = '';
  certError = '';

  activeDropdown: string | null = null;

  @HostListener('document:click')
  onDocumentClick(): void {
    this.activeDropdown = null;
  }

  toggleDropdown(name: string, event: MouseEvent): void {
    event.stopPropagation();
    this.activeDropdown = this.activeDropdown === name ? null : name;
  }

  selectGender(gender: string): void {
    this.profileForm.get('gender')?.setValue(gender);
    this.profileForm.get('gender')?.markAsDirty();
    this.profileForm.get('gender')?.markAsTouched();
    this.activeDropdown = null;
  }

  selectQualification(qual: string): void {
    this.profileForm.get('qualification')?.setValue(qual);
    this.profileForm.get('qualification')?.markAsDirty();
    this.profileForm.get('qualification')?.markAsTouched();
    this.activeDropdown = null;
  }

  selectSpecialization(spec: { id: number; categoryName: string }): void {
    this.profileForm.get('specializationId')?.setValue(spec.id ? spec.id : '');
    this.profileForm.get('specializationId')?.markAsDirty();
    this.profileForm.get('specializationId')?.markAsTouched();
    this.activeDropdown = null;
  }

  selectDepartment(dept: { id: number; categoryName: string }): void {
    this.profileForm.get('departmentId')?.setValue(dept.id ? dept.id : '');
    this.profileForm.get('departmentId')?.markAsDirty();
    this.profileForm.get('departmentId')?.markAsTouched();
    this.activeDropdown = null;
  }

  selectCouncil(council: string): void {
    this.profileForm.get('registrationCouncil')?.setValue(council);
    this.profileForm.get('registrationCouncil')?.markAsDirty();
    this.profileForm.get('registrationCouncil')?.markAsTouched();
    this.activeDropdown = null;
  }

  getGenderLabel(): string {
    const val = this.profileForm?.get('gender')?.value;
    if (val === 'FEMALE') return 'Female';
    if (val === 'OTHER') return 'Other';
    return 'Male';
  }

  getQualificationLabel(): string {
    const val = this.profileForm?.get('qualification')?.value;
    return val || 'Select Qualification';
  }

  getSpecializationLabel(): string {
    const id = this.profileForm?.get('specializationId')?.value;
    if (!id) return 'Select Specialization';
    const found = this.masterData.specializations?.find(s => String(s.id) === String(id));
    return found ? found.categoryName : 'Select Specialization';
  }

  getDepartmentLabel(): string {
    const id = this.profileForm?.get('departmentId')?.value;
    if (!id) return 'Select Department';
    const found = this.masterData.departments?.find(d => String(d.id) === String(id));
    return found ? found.categoryName : 'Select Department';
  }

  getCouncilLabel(): string {
    const val = this.profileForm?.get('registrationCouncil')?.value;
    return val || 'Select Council';
  }

  constructor(
    private fb: FormBuilder,
    private doctorService: DoctorService,
    public commonService: CommonService,
    private sanitizer: DomSanitizer,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    const savedMobile = (getTabSessionItem('doctorMobile') || '').trim();
    const queryPhone = (this.route.snapshot.queryParamMap.get('phone') || '').trim();
    const phoneToUse = queryPhone || savedMobile;
    const forceEdit = this.route.snapshot.queryParamMap.get('mode') === 'edit';

    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      mobileNumber: [phoneToUse, [Validators.required, Validators.pattern(/^(\+91)?[6-9][0-9]{9}$/)]],
      gender: ['MALE', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      qualification: ['MBBS', [Validators.required]],
      specializationId: ['', [Validators.required]],
      departmentId: [''],
      professionalExperienceDate: ['', [Validators.required]],
      registrationNumber: ['', [Validators.required]],
      registrationCouncil: ['', [Validators.required]],
      hospitalName: ['', [Validators.required]],
      address: ['', [Validators.required]],
      pinCode: ['', [Validators.required, Validators.pattern(/^[0-9]{6}$/)]]
    });

    this.loadInitialData(forceEdit);
  }

  async loadInitialData(forceEdit: boolean): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    const [masterRes, profileRes] = await Promise.all([
      this.doctorService.getAllMasterData(),
      this.doctorService.getProfile()
    ]);

    if (masterRes?.data) {
      this.masterData = masterRes.data;
      if (!this.profileForm.get('qualification')?.value && this.masterData.qualifications?.length) {
        this.profileForm.get('qualification')?.setValue(this.masterData.qualifications[0]);
      }
    }

    const portalState = this.getStoredPortalState();
    const storedStatus = (portalState?.registrationStatus || '').toUpperCase();

    if (profileRes.success && profileRes.data) {
      this.existingProfile = profileRes.data;
      const regStatus = (profileRes.data.registrationStatus || '').toUpperCase();
      this.isApprovedDoctor =
        regStatus === 'APPROVED' ||
        Boolean(profileRes.data.isProfileVerified) ||
        storedStatus === 'APPROVED' ||
        Boolean(portalState?.isProfileVerified);
      this.isEditMode = forceEdit || this.isApprovedDoctor || (Boolean(regStatus) && regStatus !== 'NOT_REGISTERED');
      this.patchFormFromProfile(profileRes.data);
    } else {
      this.isApprovedDoctor = storedStatus === 'APPROVED' || Boolean(portalState?.isProfileVerified);
      this.isEditMode = forceEdit || this.isApprovedDoctor || (storedStatus !== '' && storedStatus !== 'NOT_REGISTERED');
    }

    this.isLoading = false;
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

  private patchFormFromProfile(profile: DoctorProfileData): void {
    const rawSpec = profile.specialization as any;
    const specObjName = (rawSpec && typeof rawSpec === 'object') ? (rawSpec.categoryName || rawSpec.name || '') : '';
    const specName = profile.specializationName || specObjName || (typeof rawSpec === 'string' ? rawSpec : '') || '';
    let resolvedSpecId: any = profile.specializationId ?? (rawSpec && typeof rawSpec === 'object' ? rawSpec.id : null);
    if ((resolvedSpecId == null || resolvedSpecId === '') && specName && this.masterData?.specializations?.length) {
      const matched = this.masterData.specializations.find(
        s => s.categoryName.toLowerCase() === specName.trim().toLowerCase()
      );
      if (matched) resolvedSpecId = matched.id;
    }

    const rawDept = (profile as any).department;
    const resolvedDeptId: any = profile.departmentId ?? (rawDept && typeof rawDept === 'object' ? rawDept.id : '');

    this.profileForm.patchValue({
      fullName: profile.fullName || '',
      mobileNumber: (profile.mobileNumber || getTabSessionItem('doctorMobile') || '').replace(/^\+?91\s*/, ''),
      gender: profile.gender || 'MALE',
      email: profile.email || '',
      qualification: profile.qualification || '',
      specializationId: resolvedSpecId || '',
      departmentId: resolvedDeptId || '',
      professionalExperienceDate: this.formatDateForInput(profile.professionalExperienceDate),
      registrationNumber: profile.registrationNumber || '',
      registrationCouncil: profile.registrationCouncil || '',
      hospitalName: profile.hospitalName || '',
      address: profile.address || '',
      pinCode: profile.pinCode || ''
    });

    if (Array.isArray(profile.consultationModes) && profile.consultationModes.length > 0) {
      this.selectedModes = profile.consultationModes
        .map((m: any) => typeof m === 'string' ? m : (m?.modeCode || m?.code || ''))
        .filter((m: string) => Boolean(m));
    }
    if (!this.selectedModes.length) {
      this.selectedModes = ['VIDEO'];
    }
    if (profile.profilePhotoUrl) {
      const formattedPhoto = this.commonService.formatMediaUrl(profile.profilePhotoUrl);
      this.photoPreviewUrl = formattedPhoto;
      void this.doctorService.resolveAuthorizedMediaUrl(formattedPhoto).then(resolved => {
        if (resolved && !this.selectedPhotoFile && !this.removeExistingPhoto) {
          this.photoPreviewUrl = resolved;
        }
      });
    }
    this.removeExistingPhoto = false;
    const documentUrls = [
      ...(Array.isArray(profile.documentUrls) ? profile.documentUrls : []),
      ...(Array.isArray(profile.documents) ? profile.documents.map((document: any) => document?.documentUrl || document?.url) : [])
    ].filter((url: any) => typeof url === 'string' && url.trim());
    this.existingDocUrls = [...new Set(documentUrls.map((url: string) => this.commonService.formatMediaUrl(url)))];
  }

  private getStoredPortalState(): any {
    try {
      const raw = getTabSessionItem('doctorPortalState');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  toggleConsultationMode(modeCode: string): void {
    const idx = this.selectedModes.indexOf(modeCode);
    if (idx > -1) {
      this.selectedModes.splice(idx, 1);
    } else {
      this.selectedModes.push(modeCode);
    }
  }

  isModeSelected(modeCode: string): boolean {
    return this.selectedModes.includes(modeCode);
  }

  onPhotoSelected(event: Event): void {
    this.photoError = '';
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;

    const maxBytes = 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      this.photoError = 'Profile photo exceeds the 2MB limit. Please choose a smaller image.';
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

  removeProfilePhotoImage(input?: HTMLInputElement): void {
    this.photoPreviewUrl = '';
    this.selectedPhotoFile = null;
    this.removeExistingPhoto = Boolean(this.existingProfile?.profilePhotoUrl);
    this.photoError = '';
    if (input) input.value = '';
    else if (this.headerPhotoInput) this.headerPhotoInput.nativeElement.value = '';
  }

  onCertificatesSelected(event: Event): void {
    this.certError = '';
    const input = event.target as HTMLInputElement | null;
    const files = Array.from(input?.files || []);
    if (files.length === 0) return;

    const maxBytes = 5 * 1024 * 1024;
    for (const file of files) {
      if (file.size > maxBytes) {
        this.certError = `File "${file.name}" exceeds the 5MB limit. Please compress and re-upload.`;
        if (input) input.value = '';
        return;
      }
    }

    this.selectedCertFiles = [...this.selectedCertFiles, ...files];
    if (input) input.value = '';
  }

  removeSelectedCert(index: number): void {
    this.selectedCertFiles.splice(index, 1);
  }

  async viewProfilePhoto(): Promise<void> {
    if (!this.photoPreviewUrl) return;
    this.closeDocumentPreview();
    this.previewDocumentTitle = 'Profile Photo';
    this.previewDocumentIsImage = true;
    const target = (this.photoPreviewUrl.startsWith('blob:') || this.photoPreviewUrl.startsWith('data:'))
      ? this.photoPreviewUrl
      : ((await this.doctorService.resolveAuthorizedMediaUrl(this.photoPreviewUrl)) || this.photoPreviewUrl);
    this.previewDocumentImageUrl = target;
    this.previewDocumentUrl = this.sanitizer.bypassSecurityTrustResourceUrl(target);
  }

  viewSelectedCert(file: File): void {
    this.closeDocumentPreview();
    const objectUrl = URL.createObjectURL(file);
    this.previewObjectUrl = objectUrl;
    this.previewDocumentTitle = file.name;
    this.previewDocumentIsImage = file.type.startsWith('image/');
    this.previewDocumentImageUrl = this.previewDocumentIsImage ? objectUrl : null;
    this.previewDocumentUrl = this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl);
  }

  async viewExistingDocument(url: string, index: number): Promise<void> {
    this.closeDocumentPreview();
    this.previewDocumentTitle = `Uploaded document ${index + 1}`;
    const formatted = this.commonService.formatMediaUrl(url);
    const resolved = (await this.doctorService.resolveAuthorizedMediaUrl(formatted)) || formatted;
    const mime = this.doctorService.getMediaMimeType(resolved);
    this.previewDocumentIsImage = mime ? mime.startsWith('image/') : /\.(png|jpe?g|gif|webp)(?:[?#]|$)/i.test(formatted);
    this.previewDocumentImageUrl = this.previewDocumentIsImage ? resolved : null;
    this.previewDocumentUrl = this.sanitizer.bypassSecurityTrustResourceUrl(resolved);
  }

  closeDocumentPreview(): void {
    this.previewDocumentUrl = null;
    this.previewDocumentImageUrl = null;
    if (this.previewObjectUrl) URL.revokeObjectURL(this.previewObjectUrl);
    this.previewObjectUrl = '';
  }

  async submitProfile(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';
    this.fieldErrors = {};
    this.profileForm.markAllAsTouched();

    if (this.profileForm.invalid) {
      this.errorMessage = 'Please complete all required medical registration fields accurately.';
      return;
    }

    const expDate = this.profileForm.value.professionalExperienceDate;
    if (expDate && expDate > this.todayDate) {
      this.fieldErrors['professionalExperienceDate'] = 'Professional experience date cannot be in the future.';
      this.errorMessage = 'Professional experience date cannot be in the future.';
      return;
    }

    if (!this.selectedModes || this.selectedModes.length === 0) {
      this.errorMessage = 'At least one consultation mode is required (e.g. Video Call, Audio Call, or Offline).';
      this.fieldErrors['consultationModeIds'] = 'At least one consultation mode is required';
      return;
    }

    this.isSubmitting = true;
    const raw = this.profileForm.value;
    const formData = new FormData();

    formData.append('fullName', String(raw.fullName || '').trim());

    // Format mobile number to match backend requirement: +91 followed by 10 digits starting with 6-9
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
    formData.append('professionalExperienceDate', String(raw.professionalExperienceDate || ''));
    formData.append('registrationNumber', String(raw.registrationNumber || '').trim());
    formData.append('registrationCouncil', String(raw.registrationCouncil || '').trim());
    formData.append('hospitalName', String(raw.hospitalName || '').trim());
    formData.append('address', String(raw.address || '').trim());
    formData.append('pinCode', String(raw.pinCode || '').trim());

    // Resolve consultationModeIds (numeric IDs required by backend validation)
    const selectedModeIds: number[] = [];
    this.selectedModes.forEach(modeVal => {
      const found = this.masterData.consultationModes?.find(
        m => String(m.id) === String(modeVal) || m.modeCode === modeVal || m.displayName === modeVal
      );
      if (found && found.id) {
        selectedModeIds.push(found.id);
      } else if (!isNaN(Number(modeVal))) {
        selectedModeIds.push(Number(modeVal));
      } else if (modeVal === 'VIDEO') {
        selectedModeIds.push(1);
      } else if (modeVal === 'AUDIO') {
        selectedModeIds.push(2);
      } else if (modeVal === 'OFFLINE') {
        selectedModeIds.push(3);
      }
    });

    if (selectedModeIds.length === 0) {
      selectedModeIds.push(1);
    }

    selectedModeIds.forEach(id => {
      formData.append('consultationModeIds', String(id));
      formData.append('consultationModes', String(id));
    });
    this.selectedModes.forEach(mode => formData.append('consultationModes', mode));

    if (this.selectedPhotoFile) {
      formData.append('uploadPhoto', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('profilePhoto', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('photo', this.selectedPhotoFile, this.selectedPhotoFile.name);
      formData.append('profileImage', this.selectedPhotoFile, this.selectedPhotoFile.name);
    } else if (this.removeExistingPhoto) {
      formData.append('profilePhoto', 'null');
    }
    this.selectedCertFiles.forEach(file => {
      formData.append('uploadFiles', file, file.name);
      formData.append('documents', file, file.name);
    });

    const result = (this.isEditMode || this.isApprovedDoctor)
      ? await this.doctorService.updateProfile(formData)
      : await this.doctorService.registerDoctor(formData);

    this.isSubmitting = false;

    if (!result.success) {
      this.errorMessage = result.message || 'Unable to submit doctor profile.';
      if (result.errors && typeof result.errors === 'object') {
        Object.keys(result.errors).forEach(key => {
          this.fieldErrors[key] = String(result.errors?.[key] || '');
        });
      }
      return;
    }

    if (this.isApprovedDoctor) {
      if (this.removeExistingPhoto && this.existingProfile) {
        this.existingProfile = { ...this.existingProfile, profilePhotoUrl: null };
      }
      const currentState = this.getStoredPortalState() || {};
      setTabSessionItem('doctorPortalState', JSON.stringify({
        ...currentState,
        registrationStatus: 'APPROVED',
        isProfileComplete: true,
        isProfileVerified: true
      }));

      try {
        const cleanMobile = (getTabSessionItem('doctorMobile') || String(raw.mobileNumber || '')).replace(/\D/g, '');
        if (cleanMobile) {
          const prevRaw = localStorage.getItem(`doctor_profile_${cleanMobile}`);
          const prevParsed = prevRaw ? JSON.parse(prevRaw) : {};
          localStorage.setItem(`doctor_profile_${cleanMobile}`, JSON.stringify({
            ...prevParsed,
            fullName: String(raw.fullName || '').trim(),
            hospitalName: String(raw.hospitalName || '').trim(),
            address: String(raw.address || '').trim(),
            pinCode: String(raw.pinCode || '').trim(),
            ...(this.removeExistingPhoto ? { profilePhotoUrl: null } : {})
          }));
        }
      } catch {
        // ignore storage error
      }

      this.successMessage = result.message || 'Doctor profile updated successfully.';
      this.removeExistingPhoto = false;
      this.selectedPhotoFile = null;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const nextStatus = 'PENDING';
    const currentState = this.getStoredPortalState() || {};
    setTabSessionItem('doctorPortalState', JSON.stringify({
      ...currentState,
      registrationStatus: nextStatus,
      isProfileComplete: true,
      isProfileVerified: false,
      title: 'Profile Pending',
      message: 'Your doctor profile has been submitted for administrator review and approval.'
    }));

    const mobDigits = (getTabSessionItem('doctorMobile') || String(raw.mobileNumber || '')).replace(/\D/g, '').slice(-10);
    this.doctorService.markDoctorResubmitted(this.existingProfile?.id, mobDigits);

    // Register into Admin Approvals queue so Admin sees this doctor immediately in Doctor Approvals
    try {
      const rawMobile = String(raw.mobileNumber || '').trim();
      const newPendingEntry = {
        id: 'REQ-' + (Date.now() % 10000),
        numericId: Date.now(),
        name: raw.fullName || 'Doctor Applicant',
        initial: (raw.fullName || 'D').trim().charAt(0).toUpperCase(),
        avatarBg: '#00A8E8',
        specialization: this.getSpecializationLabel(),
        experience: 'New Applicant',
        email: raw.email,
        phone: raw.mobileNumber,
        location: raw.address || raw.hospitalName || 'India',
        hospitalName: raw.hospitalName,
        qualification: raw.qualification,
        licenseNumber: raw.registrationNumber,
        registrationCouncil: raw.registrationCouncil,
        appliedDate: new Date().toLocaleDateString('en-GB'),
        status: 'Pending',
        registrationStatus: 'PENDING',
        approvalStatus: 'PENDING',
        verifiedDocsCount: 0,
        totalDocsCount: this.selectedCertFiles.length || 1,
        documents: this.selectedCertFiles.map((f, i) => ({
          name: f.name,
          type: 'Medical Certificate',
          status: 'Pending'
        }))
      };

      const existingRaw = localStorage.getItem('pending_doctor_registrations');
      const list = existingRaw ? JSON.parse(existingRaw) : [];
      list.unshift(newPendingEntry);
      localStorage.setItem('pending_doctor_registrations', JSON.stringify(list));
    } catch {
      // Ignore
    }

    this.successMessage = 'Doctor profile submitted for Administrator approval.';
    this.isSubmittedModalOpen = true;
  }

  goBackToAppointments(): void {
    this.router.navigate(['/doctor/appointments'], {
      queryParams: { tab: 'profile' }
    });
  }

  returnToLogin(): void {
    // Clear temporary registration session in this tab so doctor cannot enter workspace before Admin accepts
    removeTabSessionItem('isLoggedIn');
    removeTabSessionItem('accessToken');
    this.commonService.showAuth = true;
    this.router.navigate(['/pages/login-boxed'], {
      queryParams: {
        status: 'pending_approval'
      }
    });
  }
}
