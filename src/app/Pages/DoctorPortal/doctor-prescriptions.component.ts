import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { ActiveConsultationCallService } from '../../services/active-consultation-call.service';
import { getTabSessionItem } from '../../core/utils/tab-session.util';
import {
  ConsultationRecord,
  PrescriptionMedicineInput
} from '../../core/models/doctor-api.models';

export interface MedicineFormRow {
  medicineName: string;
  frequency: string;
  dosage: string;
  durationDays: number;
  medicationForm: string;
}

@Component({
  selector: 'app-doctor-prescriptions',
  templateUrl: './doctor-prescriptions.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .dx-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1200px;
      margin: 0 auto;
      padding: 4px 16px 40px;
      color: #0F172A;
    }

    .dx-hero {
      background: linear-gradient(135deg, #FFFFFF 0%, #F0F7FF 52%, #EEF2FF 100%);
      border: 1px solid #DBEAFE;
      border-radius: 20px;
      padding: 20px 24px;
      margin-bottom: 20px;
      box-shadow: 0 4px 18px rgba(37, 99, 235, 0.06);
    }

    .dx-hero-icon {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      background: linear-gradient(135deg, #2563EB 0%, #6366F1 100%);
      color: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 6px 14px rgba(37, 99, 235, 0.22);
    }

    .dx-hero-title {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 3px 0;
      color: #0F172A !important;
      letter-spacing: -0.3px;
    }

    .dx-hero-sub {
      font-size: 13.5px;
      margin: 0;
      color: #64748B;
    }

    .dx-back-btn {
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      color: #334155;
      border-radius: 11px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
      transition: all 0.15s ease;
    }

    .dx-back-btn:hover {
      background: #F8FAFC;
      border-color: #94A3B8;
      color: #0F172A;
    }

    .dx-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 20px 24px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.035);
      margin-bottom: 18px;
    }

    .dx-patient-card {
      background: linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%);
      border: 1px solid #E2E8F0;
    }

    .dx-section-head {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #F1F5F9;
    }

    .dx-section-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dx-section-title {
      font-size: 15.5px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
    }

    .dx-avatar {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: #EFF6FF;
      border: 1px solid #DBEAFE;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dx-patient-name {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
      line-height: 1.3;
    }

    .dx-patient-sub {
      font-size: 13px;
      color: #64748B;
      margin-top: 3px;
    }

    .dx-med-card {
      border-left: 4px solid #3B82F6;
    }

    .dx-med-title {
      font-size: 15px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .dx-med-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: #EFF6FF;
      color: #2563EB;
      font-size: 12.5px;
      font-weight: 700;
    }

    .dx-field-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 6px;
      display: block;
    }

    .dx-input {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 10px 13px;
      font-size: 13.5px;
      color: #0F172A;
      outline: none;
      transition: all 0.15s ease;
      box-sizing: border-box;
    }

    .dx-input:hover {
      border-color: #CBD5E1;
    }

    .dx-input:focus {
      border-color: #3B82F6;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
    }

    .dx-input::placeholder {
      color: #94A3B8;
    }

    .dx-upload-box {
      border: 1.5px dashed #CBD5E1;
      border-radius: 12px;
      background: #F8FAFC;
      padding: 14px 16px;
      transition: border-color 0.15s ease, background 0.15s ease;
    }

    .dx-upload-box:hover {
      border-color: #60A5FA;
      background: #F0F9FF;
    }

    .dx-add-med-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 20px;
      border-radius: 12px;
      border: 1.5px dashed #3B82F6;
      background: #EFF6FF;
      color: #1D4ED8;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .dx-add-med-btn:hover {
      background: #DBEAFE;
      border-color: #2563EB;
    }

    .dx-save-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 26px;
      border: none;
      border-radius: 12px;
      background: linear-gradient(135deg, #2563EB 0%, #6366F1 100%);
      color: #FFFFFF;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.25);
      transition: all 0.15s ease;
    }

    .dx-save-btn:hover:not(:disabled) {
      filter: brightness(1.05);
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.32);
    }

    .dx-save-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .dx-remove-btn {
      background: transparent;
      border: none;
      color: #EF4444;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      border-radius: 8px;
      transition: background 0.15s ease;
    }

    .dx-remove-btn:hover {
      background: #FEE2E2;
    }

    .dx-sdd {
      position: relative;
    }

    .dx-sdd-trigger {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 10px 13px;
      font-size: 13.5px;
      color: #0F172A;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      cursor: pointer;
      text-align: left;
      transition: all 0.15s ease;
    }

    .dx-sdd-trigger:hover {
      border-color: #CBD5E1;
    }

    .dx-sdd-trigger:focus,
    .dx-sdd-trigger.open {
      border-color: #3B82F6;
      background: #FFFFFF;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
      outline: none;
    }

    .dx-sdd-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      z-index: 1080;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
      overflow: hidden;
    }

    .dx-sdd-search-wrap {
      padding: 8px;
      border-bottom: 1px solid #F1F5F9;
      background: #F8FAFC;
    }

    .dx-sdd-search {
      width: 100%;
      border: 1px solid #CBD5E1;
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 13px;
      outline: none;
      background: #FFFFFF;
      color: #0F172A;
      box-sizing: border-box;
    }

    .dx-sdd-search:focus {
      border-color: #3B82F6;
      box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.12);
    }

    .dx-sdd-list {
      max-height: 220px;
      overflow-y: auto;
      padding: 4px;
    }

    .dx-sdd-item {
      width: 100%;
      border: none;
      background: transparent;
      text-align: left;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 13.5px;
      color: #1E293B;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .dx-sdd-item:hover {
      background: #F1F5F9;
    }

    .dx-sdd-item.selected {
      background: #EFF6FF;
      color: #1D4ED8;
      font-weight: 600;
    }

    .dx-sdd-empty {
      padding: 12px;
      text-align: center;
      font-size: 13px;
      color: #94A3B8;
    }

    .dx-action-footer {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 14px 20px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.035);
    }

    /* Compact drawer styling when embedded beside active video call */
    .dx-page--embedded {
      max-width: 100%;
      padding: 0 4px 16px;
    }

    .dx-page--embedded .dx-hero {
      padding: 12px 14px;
      border-radius: 14px;
      margin-bottom: 12px;
    }

    .dx-page--embedded .dx-hero-icon {
      width: 36px;
      height: 36px;
      border-radius: 10px;
    }

    .dx-page--embedded .dx-hero-title {
      font-size: 16px;
      margin-bottom: 1px;
    }

    .dx-page--embedded .dx-hero-sub {
      font-size: 12px;
    }

    .dx-page--embedded .dx-back-btn {
      padding: 6px 10px;
      font-size: 12px;
      border-radius: 9px;
    }

    .dx-page--embedded .dx-card {
      padding: 12px 14px;
      border-radius: 14px;
      margin-bottom: 12px !important;
    }

    .dx-page--embedded .dx-section-head {
      margin-bottom: 10px;
      padding-bottom: 8px;
    }

    .dx-page--embedded .dx-section-icon {
      width: 28px;
      height: 28px;
      border-radius: 8px;
    }

    .dx-page--embedded .dx-section-title {
      font-size: 14px;
    }

    .dx-page--embedded .dx-avatar {
      width: 36px;
      height: 36px;
      border-radius: 10px;
    }

    .dx-page--embedded .dx-patient-name {
      font-size: 14.5px;
    }

    .dx-page--embedded .dx-patient-sub {
      font-size: 12px;
    }

    .dx-page--embedded .dx-field-label {
      font-size: 11.5px;
      margin-bottom: 4px;
    }

    .dx-page--embedded .dx-input,
    .dx-page--embedded .dx-sdd-trigger {
      padding: 7px 10px;
      font-size: 12.5px;
      border-radius: 8px;
    }

    .dx-page--embedded .dx-action-footer {
      padding: 10px 12px;
      border-radius: 12px;
      gap: 8px !important;
    }

    .dx-page--embedded .dx-add-med-btn,
    .dx-page--embedded .dx-save-btn {
      padding: 8px 14px;
      font-size: 12.5px;
      border-radius: 10px;
    }

    .dx-page--embedded .col-md-4,
    .dx-page--embedded .col-lg-6,
    .dx-page--embedded .col-lg-4 {
      flex: 0 0 100%;
      max-width: 100%;
    }
  `]
})
export class DoctorPrescriptionsComponent implements OnInit {
  @Input() embeddedInCall = false;
  @Input() embeddedInModal = false;
  @Input() initialAppointment: ConsultationRecord | null = null;
  @Output() backToVideo = new EventEmitter<void>();
  @Output() prescriptionSaved = new EventEmitter<void>();

  appointmentsQueue: ConsultationRecord[] = [];

  selectedAppointmentId: number | string = '';
  patientName = '';
  patientAge: string | number = '';
  patientCode = '';
  consultationDate = '';

  category = '';
  reportName = '';
  hospitalName = '';
  description = '';
  attachedFiles: Array<{ fileName: string; dataUrl: string }> = [];

  categoryOptions: string[] = [];
  frequencyOptions: string[] = [];
  medicationFormOptions: string[] = [];
  hospitalOptions: string[] = [];

  medicines: MedicineFormRow[] = [
    {
      medicineName: '',
      frequency: '',
      dosage: '',
      durationDays: 5,
      medicationForm: ''
    }
  ];

  isLoading = true;
  isSubmitting = false;
  saveNotice = '';
  saveError = '';

  activeDropdown: string | null = null;
  dropdownSearch: Record<string, string> = {};

  @HostListener('document:click')
  closeDropdowns(): void {
    this.activeDropdown = null;
  }

  toggleDropdown(key: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdown = this.activeDropdown === key ? null : key;
    if (this.activeDropdown) {
      this.dropdownSearch[key] = '';
    }
  }

  filterOptions(options: string[], key: string): string[] {
    const q = (this.dropdownSearch[key] || '').trim().toLowerCase();
    if (!q) return options;
    return options.filter(opt => opt.toLowerCase().includes(q));
  }

  get filteredAppointmentsQueue(): ConsultationRecord[] {
    const q = (this.dropdownSearch['patientQueue'] || '').trim().toLowerCase();
    if (!q) return this.appointmentsQueue;
    return this.appointmentsQueue.filter(apt => {
      const label = `${apt.patientName || apt.fullName || 'Patient'} ${apt.appointmentTime || apt.slotTime || ''}`.toLowerCase();
      return label.includes(q);
    });
  }

  getSelectedQueueLabel(): string {
    const match = this.appointmentsQueue.find(
      apt => String(apt.appointmentId || apt.id) === String(this.selectedAppointmentId)
    );
    if (!match) return 'Select patient';
    const name = match.patientName || match.fullName || 'Patient';
    const time = match.appointmentTime || match.slotTime || '';
    return time ? `${name} (${time})` : name;
  }

  selectQueueAppointment(apt: ConsultationRecord, event: Event): void {
    event.stopPropagation();
    this.selectedAppointmentId = apt.appointmentId || apt.id || '';
    this.onAppointmentSelectionChange();
    this.activeDropdown = null;
  }

  selectCategoryOption(value: string, event: Event): void {
    event.stopPropagation();
    this.category = value;
    this.activeDropdown = null;
  }

  selectHospitalOption(value: string, event: Event): void {
    event.stopPropagation();
    this.hospitalName = value;
    this.activeDropdown = null;
  }

  selectMedicineFrequency(index: number, value: string, event: Event): void {
    event.stopPropagation();
    if (this.medicines[index]) {
      this.medicines[index].frequency = value;
    }
    this.activeDropdown = null;
  }

  selectMedicineForm(index: number, value: string, event: Event): void {
    event.stopPropagation();
    if (this.medicines[index]) {
      this.medicines[index].medicationForm = value;
    }
    this.activeDropdown = null;
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private doctorService: DoctorService,
    private callService: ActiveConsultationCallService
  ) {}

  ngOnInit(): void {
    const cleanMobile = (getTabSessionItem('doctorMobile') || '').replace(/\D/g, '');
    const localApproval =
      localStorage.getItem(`doctor_approved_${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_91${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_+91${cleanMobile}`);

    let rawState: any = null;
    try { rawState = JSON.parse(getTabSessionItem('doctorPortalState') || '{}'); } catch {}
    const isApproved = (rawState?.registrationStatus || '').toUpperCase() === 'APPROVED' || rawState?.isProfileVerified || localApproval === 'APPROVED';

    const todayStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    this.consultationDate = todayStr;

    this.route.queryParams.subscribe(params => {
      if (params['appointmentId']) {
        this.selectedAppointmentId = params['appointmentId'];
      }
      if (params['patientName']) {
        this.patientName = String(params['patientName']);
      }
      if (params['patientAge']) {
        this.patientAge = params['patientAge'];
      }
      if (params['patientCode']) {
        this.patientCode = String(params['patientCode']);
      }
      if (params['consultationDate']) {
        this.consultationDate = String(params['consultationDate']);
      }
    });

    if (this.initialAppointment) {
      this.selectedAppointmentId = this.initialAppointment.appointmentId || this.initialAppointment.id || '';
      this.patientName = this.initialAppointment.patientName || this.initialAppointment.fullName || '';
      this.patientAge = this.initialAppointment.age || '';
      this.patientCode = this.initialAppointment.patientCode || (this.initialAppointment.patientId ? `PAT-${this.initialAppointment.patientId}` : '');
      if (this.initialAppointment.appointmentDate) {
        this.consultationDate = this.initialAppointment.appointmentDate;
      }
    }

    if (!this.selectedAppointmentId && this.callService.isActive && this.callService.activeAppointmentId) {
      this.selectedAppointmentId = this.callService.activeAppointmentId;
      const liveItem = this.callService.activeItem;
      const liveView = this.callService.activeView;
      if (!this.patientName) {
        this.patientName = liveItem?.patientName || liveItem?.fullName || liveView?.patientName || '';
      }
      if (!this.patientAge && liveItem?.age) {
        this.patientAge = liveItem.age;
      }
      if (!this.patientCode && (liveItem?.patientCode || liveItem?.patientId)) {
        this.patientCode = liveItem.patientCode || `PAT-${liveItem.patientId}`;
      }
      if (liveItem?.appointmentDate) {
        this.consultationDate = liveItem.appointmentDate;
      }
    }

    this.loadPrescriptionContext();
    this.loadMasterOptions();
  }

  async loadMasterOptions(): Promise<void> {
    const [masterRes, profileRes] = await Promise.all([
      this.doctorService.getPrescriptionMasterData(),
      this.doctorService.getProfile()
    ]);

    const rawFreq = Array.isArray(masterRes.data?.frequencies) ? masterRes.data!.frequencies : [];
    this.frequencyOptions = rawFreq
      .map(item => (typeof item === 'string' ? item : item?.name || ''))
      .map(v => v.trim())
      .filter(Boolean);

    const rawForms = Array.isArray(masterRes.data?.medicationForms) ? masterRes.data!.medicationForms : [];
    this.medicationFormOptions = rawForms
      .map(item => (typeof item === 'string' ? item : item?.name || ''))
      .map(v => v.trim())
      .filter(Boolean);

    this.categoryOptions = Array.isArray(masterRes.data?.categories) ? masterRes.data!.categories : [];

    const hospSet = new Set<string>();
    const profileHospitals = Array.isArray(profileRes?.data?.hospitals) ? profileRes.data!.hospitals : [];
    for (const h of profileHospitals) {
      const name = String(h?.hospitalName || '').trim();
      if (name) hospSet.add(name);
    }
    if (profileRes?.data?.hospitalName?.trim()) {
      hospSet.add(profileRes.data.hospitalName.trim());
    }
    const masterHospitals = Array.isArray(masterRes.data?.hospitals) ? masterRes.data!.hospitals : [];
    for (const h of masterHospitals) {
      const name = String(h?.hospitalName || '').trim();
      if (name) hospSet.add(name);
    }
    this.hospitalOptions = Array.from(hospSet);
  }

  async loadPrescriptionContext(): Promise<void> {
    this.isLoading = true;
    const todayRes = await this.doctorService.getTodayConsultations();

    if (todayRes.success && Array.isArray(todayRes.data) && todayRes.data.length > 0) {
      this.appointmentsQueue = this.callService.sortConsultationsNewestFirst(todayRes.data);
      if (!this.selectedAppointmentId) {
        const first = this.appointmentsQueue[0];
        this.selectedAppointmentId = first.appointmentId || first.id || '';
        this.syncPatientFromSelectedAppointment();
      }
    } else {
      const dashRes = await this.doctorService.getConsultationsDashboard();
      if (dashRes.success && dashRes.data) {
        const merged = [
          ...(Array.isArray(dashRes.data.upcoming) ? dashRes.data.upcoming : []),
          ...(Array.isArray(dashRes.data.completed) ? dashRes.data.completed : [])
        ];
        if (merged.length > 0) {
          this.appointmentsQueue = this.callService.sortConsultationsNewestFirst(merged);
          if (!this.selectedAppointmentId) {
            const first = this.appointmentsQueue[0];
            this.selectedAppointmentId = first.appointmentId || first.id || '';
            this.syncPatientFromSelectedAppointment();
          }
        }
      }
    }

    this.isLoading = false;
  }

  onAppointmentSelectionChange(): void {
    this.syncPatientFromSelectedAppointment();
  }

  private syncPatientFromSelectedAppointment(): void {
    const match = this.appointmentsQueue.find(
      item => String(item.appointmentId || item.id) === String(this.selectedAppointmentId)
    );
    if (match) {
      this.patientName = match.patientName || match.fullName || 'Patient';
      this.patientAge = match.age || '';
      this.patientCode = match.patientCode || (match.patientId ? `PAT-${match.patientId}` : '');
      if (match.appointmentDate) {
        this.consultationDate = match.appointmentDate;
      }
    }
  }

  addMedicine(): void {
    this.medicines.push({
      medicineName: '',
      frequency: '',
      dosage: '',
      durationDays: 5,
      medicationForm: ''
    });
  }

  removeMedicine(index: number): void {
    if (this.medicines.length > 1) {
      this.medicines.splice(index, 1);
    }
  }

  async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';
    this.saveError = '';

    if (!files.length) return;
    if (files.length > 4) {
      this.saveError = 'You can upload 1 to 4 files.';
      return;
    }

    const allowedTypes = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/jpg']);
    const allowedExt = /\.(pdf|png|jpe?g)$/i;
    for (const file of files) {
      if ((!allowedTypes.has(file.type) && !allowedExt.test(file.name)) || file.size > 10 * 1024 * 1024) {
        this.saveError = `${file.name} must be a PDF, PNG, or JPEG file 10 MB or smaller.`;
        return;
      }
    }

    try {
      const encoded = await Promise.all(
        files.map(file => new Promise<{ fileName: string; dataUrl: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === 'string'
            ? resolve({ fileName: file.name, dataUrl: reader.result })
            : reject(new Error('Unable to read file.'));
          reader.onerror = () => reject(new Error('Unable to read file.'));
          reader.readAsDataURL(file);
        }))
      );
      this.attachedFiles = encoded;
    } catch (err: any) {
      this.saveError = err?.message || 'Unable to read selected files.';
    }
  }

  removeAttachedFile(index: number): void {
    this.attachedFiles.splice(index, 1);
  }

  private generateDigitalPrescriptionDataUrl(): string {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, 600, 800);

        ctx.fillStyle = '#00A36C';
        ctx.fillRect(0, 0, 600, 80);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('HealthDoctor Digital Prescription', 30, 48);

        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(`Patient: ${this.patientName} (${this.patientCode})`, 30, 120);
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#64748B';
        if (this.patientAge) {
          ctx.fillText(`Age: ${this.patientAge}`, 30, 145);
        }
        ctx.fillText(`Consultation: ${this.consultationDate}`, 380, 145);

        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(30, 165);
        ctx.lineTo(570, 165);
        ctx.stroke();

        ctx.fillStyle = '#00A36C';
        ctx.font = 'bold 28px serif';
        ctx.fillText('Rx', 30, 205);

        let y = 240;
        this.medicines.forEach((med, idx) => {
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 15px sans-serif';
          ctx.fillText(`${idx + 1}. ${med.medicineName || 'Medicine'}`, 30, y);
          ctx.font = '13px sans-serif';
          ctx.fillStyle = '#475569';
          const details = [
            med.medicationForm ? `Form: ${med.medicationForm}` : '',
            med.dosage ? `Dosage: ${med.dosage}` : '',
            med.frequency ? `Frequency: ${med.frequency}` : '',
            `Duration: ${med.durationDays || 1} day(s)`
          ].filter(Boolean).join(' | ');
          ctx.fillText(`   ${details}`, 30, y + 20);
          y += 46;
        });

        return canvas.toDataURL('image/png');
      }
    } catch {
      // fallback
    }
    return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  }

  async savePrescription(): Promise<void> {
    this.saveNotice = '';
    this.saveError = '';

    const appointmentIdNum = Number(this.selectedAppointmentId);
    if (!Number.isInteger(appointmentIdNum) || appointmentIdNum <= 0) {
      this.saveError = 'Appointment id is required.';
      return;
    }

    if (!this.medicines.length) {
      this.saveError = 'At least one medicine is required.';
      return;
    }

    for (const m of this.medicines) {
      if (!m.medicineName.trim()) {
        this.saveError = 'Medicine name is required.';
        return;
      }
      if (m.medicineName.trim().length > 255) {
        this.saveError = 'Medicine name cannot exceed 255 characters.';
        return;
      }
      if (!m.frequency.trim()) {
        this.saveError = 'Frequency is required.';
        return;
      }
      if (m.frequency.trim().length > 100) {
        this.saveError = 'Frequency cannot exceed 100 characters.';
        return;
      }
      if (!Number.isInteger(Number(m.durationDays)) || Number(m.durationDays) < 1) {
        this.saveError = 'Duration must be at least 1 day.';
        return;
      }
      if (m.dosage && m.dosage.trim().length > 100) {
        this.saveError = 'Dosage cannot exceed 100 characters.';
        return;
      }
      if (m.medicationForm && m.medicationForm.trim().length > 50) {
        this.saveError = 'Medication form cannot exceed 50 characters.';
        return;
      }
    }

    const mappedMedicines: PrescriptionMedicineInput[] = this.medicines.map(m => ({
      medicineName: m.medicineName.trim(),
      frequency: m.frequency.trim(),
      dosage: m.dosage.trim() || undefined,
      durationDays: Math.max(1, Number(m.durationDays) || 1),
      medicationForm: m.medicationForm.trim() || undefined
    }));

    const uploadDocuments = this.attachedFiles.length > 0
      ? this.attachedFiles.slice(0, 4)
      : [
          {
            fileName: `prescription-${appointmentIdNum}.png`,
            dataUrl: this.generateDigitalPrescriptionDataUrl()
          }
        ];

    this.isSubmitting = true;
    const res = await this.doctorService.addPrescription({
      appointmentId: appointmentIdNum,
      category: this.category.trim() || undefined,
      reportName: this.reportName.trim() || undefined,
      hospitalName: this.hospitalName.trim() || undefined,
      description: this.description.trim() || undefined,
      medicines: mappedMedicines,
      uploadDocuments
    });
    this.isSubmitting = false;

    if (!res.success) {
      this.saveError = res.message || 'Failed to save prescription.';
      return;
    }

    this.saveNotice = res.message || 'Prescription saved successfully.';
    this.prescriptionSaved.emit();
  }

  backToQueue(): void {
    if (this.embeddedInCall) {
      this.backToVideo.emit();
      return;
    }
    this.router.navigate(['/doctor/consult']);
  }
}
