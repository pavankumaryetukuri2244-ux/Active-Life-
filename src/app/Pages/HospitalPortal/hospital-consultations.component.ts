import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DoctorService } from '../../services/doctor.service';
import { WebapiService } from '../../services/webapi.service';
import { getTabSessionItem } from '../../core/utils/tab-session.util';
import {
  ConsultationRecord,
  DoctorDashboardResponse,
  DoctorProfileData,
  PrescriptionMedicineInput
} from '../../core/models/doctor-api.models';

interface HospitalPrescriptionMedicine {
  medicineName: string;
  dosage: string;
  frequency: string;
  durationDays: number;
  medicationForm: string;
}

@Component({
  selector: 'app-hospital-consultations',
  templateUrl: './hospital-consultations.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .hc-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      color: #0F172A;
    }

    .hc-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 22px 24px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .hc-stat-box {
      border-radius: 14px;
      padding: 16px 18px;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .hc-stat-label {
      font-size: 12px;
      font-weight: 600;
      color: #64748B;
      margin-bottom: 4px;
    }

    .hc-stat-val {
      font-size: 24px;
      font-weight: 700;
      color: #0F172A;
      line-height: 1.2;
    }

    .hc-queue-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .hc-queue-title {
      font-size: 16.5px;
      font-weight: 700;
      margin: 0;
      color: #0F172A;
    }

    .hc-queue-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }

    .hc-seg-group {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
    }

    .hc-seg-btn {
      border: none;
      background: transparent;
      color: #475569;
      font-size: 12.5px;
      font-weight: 600;
      height: 28px;
      padding: 0 11px;
      border-radius: 7px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }

    .hc-seg-btn:hover {
      color: #0F172A;
      background: #E2E8F0;
    }

    .hc-seg-btn.active {
      background: #0F172A;
      color: #FFFFFF;
    }

    .hc-seg-btn--primary.active {
      background: #2563EB;
      color: #FFFFFF;
    }

    .hc-queue-search {
      width: 220px;
      height: 36px;
      border-radius: 10px;
      padding: 6px 12px;
      border-color: #E2E8F0;
      font-size: 13px;
    }

    .hc-appt-table-wrap {
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      overflow-x: auto;
      background: #FFFFFF;
    }

    .hc-appt-table {
      --bs-table-bg: #FFFFFF;
      --bs-table-accent-bg: #FFFFFF;
      --bs-table-hover-bg: #F8FAFC;
      --bs-table-hover-color: #0F172A;
      --bs-table-border-color: #F1F5F9;
      font-size: 14px;
      margin-bottom: 0;
      width: 100%;
    }

    .hc-appt-table thead th {
      background-color: #F8FAFC !important;
      color: #475569 !important;
      border-bottom: 1px solid #E2E8F0 !important;
      font-size: 13px;
      font-weight: 700;
      padding: 13px 16px;
      letter-spacing: 0.1px;
      white-space: nowrap;
      vertical-align: middle;
    }

    .hc-appt-table tbody tr {
      background-color: #FFFFFF !important;
      transition: background-color 0.15s ease;
    }

    .hc-appt-table tbody tr:hover > td {
      background-color: #F8FAFC !important;
      box-shadow: none !important;
    }

    .hc-appt-table tbody td {
      background-color: transparent !important;
      border-bottom: 1px solid #F1F5F9 !important;
      font-size: 14px;
      font-weight: 500;
      color: #1E293B;
      padding: 14px 16px;
      vertical-align: middle;
    }

    .hc-appt-table tbody td.hc-appt-complaint {
      font-size: 13.5px;
      font-weight: 500;
      color: #475569;
      min-width: 140px;
      max-width: 240px;
    }

    .hc-mode-pill {
      display: inline-block;
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 9px;
      border-radius: 7px;
      background: #F1F5F9;
      color: #334155;
      letter-spacing: 0.2px;
    }

    .hc-rx-btn {
      border-radius: 8px;
      font-size: 12.5px;
      font-weight: 600;
      padding: 5px 12px;
    }

    .hc-appt-table tbody tr:last-child td {
      border-bottom: none !important;
    }

    .hc-status-pill {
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

    .hc-status-pill--completed {
      background: #ECFDF5;
      color: #047857;
      border: 1px solid #D1FAE5;
    }

    .hc-rx-backdrop {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 256px;
      z-index: 2200;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    :host-context(.closed-sidebar:not(.closed-sidebar-open):not(.closed-sidebar-md)) .hc-rx-backdrop {
      left: 76px;
    }

    @media (max-width: 991.98px) {
      .hc-rx-backdrop {
        left: 0 !important;
        padding: 12px;
      }
    }

    .hc-rx-modal {
      width: 100%;
      max-width: 620px;
      max-height: min(86vh, 680px);
      background: #FFFFFF;
      border-radius: 16px;
      box-shadow: 0 24px 60px rgba(15, 23, 42, 0.28);
      border: 1px solid #E2E8F0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .hc-rx-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 20px;
      border-bottom: 1px solid #E2E8F0;
      background: #FFFFFF;
      flex-shrink: 0;
    }

    .hc-rx-meta-pills {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-top: 6px;
    }

    .hc-rx-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12.5px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      line-height: 1.3;
    }

    .hc-rx-pill-label {
      font-weight: 500;
      opacity: 0.8;
    }

    .hc-rx-pill--patient {
      background: #EFF6FF;
      color: #1D4ED8;
      border: 1px solid #BFDBFE;
    }

    .hc-rx-pill--doctor {
      background: #ECFDF5;
      color: #047857;
      border: 1px solid #A7F3D0;
    }

    .hc-rx-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      padding: 16px 20px;
    }

    .hc-rx-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 12px 20px;
      border-top: 1px solid #E2E8F0;
      background: #F8FAFC;
      flex-shrink: 0;
    }
  `]
})
export class HospitalConsultationsComponent implements OnInit {
  hospitalDoctors: DoctorProfileData[] = [];
  selectedDoctorId = '';
  searchQuery = '';
  statusFilter: 'ALL' | 'SCHEDULED' | 'COMPLETED' = 'ALL';
  dateScope: 'ALL' | 'TODAY' | 'PREVIOUS' = 'ALL';

  dashboardData: DoctorDashboardResponse | null = null;
  todayAppointments: ConsultationRecord[] = [];
  previousAppointments: ConsultationRecord[] = [];
  isLoading = true;
  errorMsg = '';
  prescriptionNotice = '';
  prescriptionModalOpen = false;
  prescriptionSubmitting = false;
  prescriptionError = '';
  frequencyOptions: string[] = [];
  categoryOptions: string[] = [];
  medicationFormOptions: string[] = [];
  hospitalOptions: string[] = [];
  prescriptionAppointment: ConsultationRecord | null = null;
  prescriptionDoctorId = 0;
  prescriptionCategory = '';
  prescriptionReportName = '';
  prescriptionDescription = '';
  prescriptionHospitalName = '';
  prescriptionMedicines: HospitalPrescriptionMedicine[] = [this.newPrescriptionMedicine()];
  prescriptionFiles: File[] = [];

  constructor(
    private doctorService: DoctorService,
    private webApiService: WebapiService
  ) {}

  ngOnInit(): void {
    this.loadConsultations();
    this.loadPrescriptionMasterOptions();
    this.loadRegisteredHospitalOptions();
  }

  private addHospitalOption(set: Set<string>, rawName: any, adminName: string): void {
    const clean = String(rawName || '').trim();
    if (!clean || (adminName && clean.toLowerCase() === adminName.toLowerCase())) {
      return;
    }
    set.add(clean);
  }

  async loadRegisteredHospitalOptions(): Promise<void> {
    const set = new Set<string>();
    const adminName = (getTabSessionItem('hospitalAdminName') || '').trim();
    this.addHospitalOption(set, getTabSessionItem('hospitalName'), adminName);

    try {
      const state = JSON.parse(getTabSessionItem('hospitalPortalState') || '{}');
      this.addHospitalOption(set, state?.hospitalName, adminName);
      this.addHospitalOption(set, state?.hospitalProfile?.hospitalDetails?.name, adminName);
      this.addHospitalOption(set, state?.hospitalProfile?.hospitalDetails?.hospitalName, adminName);
    } catch {}

    try {
      const res: any = await firstValueFrom(this.webApiService.GetHospitalAdminProfile());
      const data = res?.data ?? res;
      const profile = data?.hospitalProfile || data?.hospitalAdminProfile || data?.profile || data?.hospital || data;
      const resolvedAdmin = (profile?.admin?.name || profile?.admin?.adminName || adminName).trim();
      const apiSet = new Set<string>();
      this.addHospitalOption(apiSet, profile?.hospitalDetails?.name, resolvedAdmin);
      this.addHospitalOption(apiSet, profile?.hospitalDetails?.hospitalName, resolvedAdmin);
      this.addHospitalOption(apiSet, profile?.hospital?.name, resolvedAdmin);
      this.addHospitalOption(apiSet, profile?.hospital?.hospitalName, resolvedAdmin);
      this.addHospitalOption(apiSet, profile?.hospitalName, resolvedAdmin);
      this.addHospitalOption(apiSet, data?.hospitalName, resolvedAdmin);
      if (apiSet.size > 0) {
        this.hospitalOptions = Array.from(apiSet);
        return;
      }
    } catch {}

    this.hospitalOptions = Array.from(set);
  }

  private newPrescriptionMedicine(): HospitalPrescriptionMedicine {
    return { medicineName: '', dosage: '', frequency: '', durationDays: 1, medicationForm: '' };
  }

  async loadPrescriptionMasterOptions(): Promise<void> {
    const result = await this.doctorService.getPrescriptionMasterData();
    const values = Array.isArray(result.data?.frequencies) ? result.data!.frequencies : [];
    this.frequencyOptions = values
      .map(item => typeof item === 'string' ? item : item?.name || '')
      .map(value => value.trim())
      .filter(Boolean);
    const rawForms = Array.isArray(result.data?.medicationForms) ? result.data!.medicationForms : [];
    this.medicationFormOptions = rawForms
      .map(item => typeof item === 'string' ? item : item?.name || '')
      .map(value => value.trim())
      .filter(Boolean);
    this.categoryOptions = Array.isArray(result.data?.categories) ? result.data!.categories : [];
  }

  openPrescription(appt: ConsultationRecord): void {
    this.prescriptionNotice = '';
    this.prescriptionError = '';
    const appointmentId = Number(appt.appointmentId);
    const doctorId = Number(appt.doctorId || this.selectedDoctorId);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
      this.prescriptionError = 'This appointment does not include a valid appointment ID from the backend.';
      return;
    }
    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      this.prescriptionError = 'A hospital doctor ID is required. Select the doctor before writing a prescription.';
      return;
    }

    this.prescriptionAppointment = appt;
    this.prescriptionDoctorId = doctorId;
    this.prescriptionCategory = '';
    this.prescriptionReportName = '';
    this.prescriptionHospitalName = '';
    this.prescriptionDescription = '';
    this.prescriptionMedicines = [this.newPrescriptionMedicine()];
    this.prescriptionFiles = [];
    if (!this.categoryOptions.length || !this.frequencyOptions.length || !this.medicationFormOptions.length) {
      void this.loadPrescriptionMasterOptions();
    }
    void this.loadRegisteredHospitalOptions();
    this.prescriptionModalOpen = true;
  }

  closePrescription(): void {
    if (this.prescriptionSubmitting) return;
    this.prescriptionModalOpen = false;
    this.prescriptionAppointment = null;
    this.prescriptionFiles = [];
    this.prescriptionError = '';
  }

  addPrescriptionMedicine(): void {
    this.prescriptionMedicines.push(this.newPrescriptionMedicine());
  }

  removePrescriptionMedicine(index: number): void {
    if (this.prescriptionMedicines.length > 1) this.prescriptionMedicines.splice(index, 1);
  }

  onPrescriptionFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    input.value = '';
    this.prescriptionError = '';

    if (files.length < 1 || files.length > 4) {
      this.prescriptionFiles = [];
      this.prescriptionError = 'Attach between 1 and 4 PDF, PNG, or JPEG files.';
      return;
    }

    const allowedTypes = new Set(['application/pdf', 'image/png', 'image/jpeg']);
    const allowedExtensions = /\.(pdf|png|jpe?g)$/i;
    const invalidFile = files.find(file =>
      (!allowedTypes.has(file.type) && !allowedExtensions.test(file.name)) || file.size > 10 * 1024 * 1024
    );
    if (invalidFile) {
      this.prescriptionFiles = [];
      this.prescriptionError = `${invalidFile.name} must be a PDF, PNG, or JPEG file no larger than 10 MB.`;
      return;
    }
    this.prescriptionFiles = files;
  }

  private fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read file.'));
      reader.onerror = () => reject(new Error('Unable to read file.'));
      reader.readAsDataURL(file);
    });
  }

  async submitHospitalPrescription(): Promise<void> {
    this.prescriptionError = '';
    const appointmentId = Number(this.prescriptionAppointment?.appointmentId);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0 || this.prescriptionDoctorId <= 0) {
      this.prescriptionError = 'A valid appointment and hospital doctor are required.';
      return;
    }
    if (!this.frequencyOptions.length) {
      this.prescriptionError = 'Prescription frequency master data is unavailable. Please try again later.';
      return;
    }
    const validMedicines = this.prescriptionMedicines.length > 0 && this.prescriptionMedicines.every(medicine =>
      medicine.medicineName.trim().length > 0 &&
      Number.isInteger(Number(medicine.durationDays)) && Number(medicine.durationDays) >= 1 &&
      this.frequencyOptions.includes(medicine.frequency)
    );
    if (!validMedicines) {
      this.prescriptionError = 'Enter each medicine name, select a master frequency, and provide a duration of at least 1 day.';
      return;
    }
    if (this.prescriptionFiles.length < 1 || this.prescriptionFiles.length > 4) {
      this.prescriptionError = 'Attach between 1 and 4 PDF, PNG, or JPEG files.';
      return;
    }

    this.prescriptionSubmitting = true;
    try {
      const uploadDocuments = await Promise.all(this.prescriptionFiles.map(async file => ({
        fileName: file.name,
        dataUrl: await this.fileToDataUrl(file)
      })));
      const medicines: PrescriptionMedicineInput[] = this.prescriptionMedicines.map(medicine => ({
        medicineName: medicine.medicineName.trim(),
        frequency: medicine.frequency,
        dosage: medicine.dosage.trim() || undefined,
        durationDays: Number(medicine.durationDays),
        medicationForm: medicine.medicationForm.trim() || undefined
      }));
      const result = await this.doctorService.addPrescription({
        appointmentId,
        doctorId: this.prescriptionDoctorId,
        category: this.prescriptionCategory.trim() || undefined,
        reportName: this.prescriptionReportName.trim() || undefined,
        hospitalName: this.prescriptionHospitalName.trim() || undefined,
        description: this.prescriptionDescription.trim() || undefined,
        medicines,
        uploadDocuments
      });

      if (!result.success) {
        this.prescriptionError = result.message || '';
        return;
      }
      this.prescriptionNotice = result.message || 'Prescription saved.';
      this.prescriptionModalOpen = false;
      await this.loadConsultations();
    } catch (error: any) {
      this.prescriptionError = error?.error?.data?.message || error?.error?.message || error?.message || '';
    } finally {
      this.prescriptionSubmitting = false;
    }
  }

  async loadConsultations(): Promise<void> {
    this.isLoading = true;
    this.errorMsg = '';

    const docIdNum = this.selectedDoctorId ? Number(this.selectedDoctorId) : null;

    const [docsRes, dashRes, todayRes, prevRes] = await Promise.all([
      this.hospitalDoctors.length
        ? Promise.resolve({ success: true, data: this.hospitalDoctors })
        : this.doctorService.getDoctorsList(),
      this.doctorService.getConsultationsDashboard(docIdNum),
      this.doctorService.getTodayConsultations(docIdNum),
      this.doctorService.getPreviousConsultations(docIdNum)
    ]);

    if (docsRes.success && Array.isArray(docsRes.data)) {
      this.hospitalDoctors = this.doctorService.filterApprovedDoctors(docsRes.data);
    }

    if (dashRes.success && dashRes.data) {
      this.dashboardData = dashRes.data;
    } else if (dashRes.message) {
      this.errorMsg = dashRes.message;
    }

    if (todayRes.success && Array.isArray(todayRes.data) && todayRes.data.length > 0) {
      this.todayAppointments = todayRes.data;
    } else if (dashRes.success && dashRes.data && (dashRes.data.upcoming?.length || dashRes.data.completed?.length)) {
      this.todayAppointments = [
        ...(Array.isArray(dashRes.data.upcoming) ? dashRes.data.upcoming : []),
        ...(Array.isArray(dashRes.data.completed) ? dashRes.data.completed : [])
      ];
    } else {
      this.todayAppointments = [];
      if (!this.errorMsg && !todayRes.success && todayRes.message) {
        this.errorMsg = todayRes.message;
      }
    }

    const todayIds = new Set(
      this.todayAppointments.map(a => Number(a.appointmentId || a.id || 0)).filter(id => id > 0)
    );
    const prevList = Array.isArray(prevRes?.data) ? prevRes.data : [];
    this.previousAppointments = prevList.filter(a => {
      const id = Number(a.appointmentId || a.id || 0);
      return !(id > 0 && todayIds.has(id));
    });

    this.isLoading = false;
  }

  formatDateTime(appt: ConsultationRecord): string {
    const rawDate = String(appt.appointmentDate || '').trim();
    let dateLabel = rawDate;
    if (/^\d{4}-\d{2}-\d{2}/.test(rawDate)) {
      const parsed = Date.parse(rawDate.slice(0, 10) + 'T00:00:00');
      if (!Number.isNaN(parsed)) {
        dateLabel = new Date(parsed).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        });
      }
    }
    const timeLabel = String(appt.appointmentTime || appt.slotTime || '').trim();
    if (dateLabel && timeLabel) return `${dateLabel} • ${timeLabel}`;
    return dateLabel || timeLabel || '—';
  }

  onDoctorChange(): void {
    this.loadConsultations();
  }

  get filteredAppointments(): ConsultationRecord[] {
    const q = (this.searchQuery || '').trim().toLowerCase();
    const source =
      this.dateScope === 'TODAY'
        ? this.todayAppointments
        : this.dateScope === 'PREVIOUS'
          ? this.previousAppointments
          : [...this.todayAppointments, ...this.previousAppointments];

    return source.filter(appt => {
      const st = (appt.status || '').toUpperCase();
      if (this.statusFilter === 'SCHEDULED' && st === 'COMPLETED') {
        return false;
      }
      if (this.statusFilter === 'COMPLETED' && st !== 'COMPLETED') {
        return false;
      }
      if (!q) return true;
      return (
        (appt.patientName || appt.fullName || '').toLowerCase().includes(q) ||
        (appt.doctorName || '').toLowerCase().includes(q) ||
        (appt.chiefComplaint || appt.symptoms || '').toLowerCase().includes(q)
      );
    });
  }
}
