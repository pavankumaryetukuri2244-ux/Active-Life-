import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import { DoctorProfileData, PatientDirectoryItem } from '../../core/models/doctor-api.models';

@Component({
  selector: 'app-hospital-patients',
  templateUrl: './hospital-patients.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .hp-pat-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      color: #0F172A;
    }

    .hp-pat-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 18px 20px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
      transition: all 0.15s ease;
    }

    .hp-pat-card:hover,
    .hp-pat-card.selected {
      border-color: #0284C7;
      box-shadow: 0 6px 18px rgba(2, 132, 199, 0.1);
    }

    .hp-pat-detail {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      position: sticky;
      top: 20px;
    }

    .hp-q-pill {
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
    }

    .hp-q-today { background: #DBEAFE; color: #1D4ED8; }
    .hp-q-scheduled { background: #FEF3C7; color: #B45309; }
    .hp-q-completed { background: #DCFCE7; color: #15803D; }

    .hp-doc-backdrop {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      left: 256px;
      z-index: 2200;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    :host-context(.closed-sidebar:not(.closed-sidebar-open):not(.closed-sidebar-md)) .hp-doc-backdrop {
      left: 76px;
    }

    @media (max-width: 991.98px) {
      .hp-doc-backdrop {
        left: 0 !important;
        padding: 12px;
      }
    }

    .hp-doc-modal {
      width: auto;
      max-width: min(960px, 100%);
      max-height: min(88vh, 100%);
      background: #FFFFFF;
      border-radius: 16px;
      padding: 14px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .hp-doc-modal.hp-doc-modal-pdf {
      width: min(960px, 100%);
      height: min(88vh, 100%);
    }

    .hp-doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      padding: 2px 4px 10px;
      flex-shrink: 0;
    }

    .hp-doc-title {
      min-width: 0;
      font-size: 14px;
      font-weight: 700;
      color: #0F172A;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .hp-doc-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: 0;
      background: #F1F5F9;
      color: #0F172A;
      font-size: 18px;
      line-height: 1;
      cursor: pointer;
      flex-shrink: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .hp-doc-close:hover {
      background: #E2E8F0;
    }

    .hp-doc-body {
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .hp-doc-frame {
      width: 100%;
      height: 100%;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      background: #F8FAFC;
    }

    .hp-doc-img {
      max-width: 100%;
      max-height: calc(88vh - 80px);
      width: auto;
      height: auto;
      object-fit: contain;
      border-radius: 10px;
      display: block;
    }
  `]
})
export class HospitalPatientsComponent implements OnInit, OnDestroy {
  doctors: DoctorProfileData[] = [];
  patients: PatientDirectoryItem[] = [];
  selectedPatient: PatientDirectoryItem | null = null;

  selectedDoctorId: string = '';
  searchQuery = '';
  queueFilter: 'ALL' | 'TODAY' | 'SCHEDULED' | 'COMPLETED' = 'ALL';

  isLoading = true;
  errorMsg = '';
  enlargedDoc: { url: string; safeUrl?: SafeResourceUrl; name: string; isPdf: boolean } | null = null;

  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  constructor(
    private doctorService: DoctorService,
    public commonService: CommonService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.searchSub = this.searchSubject
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.fetchPatients());

    this.loadDoctors();
    this.fetchPatients();
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  async loadDoctors(): Promise<void> {
    const res = await this.doctorService.getDoctorsList();
    if (res.success && Array.isArray(res.data)) {
      this.doctors = this.doctorService.filterApprovedDoctors(res.data);
    }
  }

  onSearchChange(val: string): void {
    this.searchSubject.next(val);
  }

  onDoctorFilterChange(): void {
    this.fetchPatients();
  }

  async fetchPatients(): Promise<void> {
    this.isLoading = true;
    this.errorMsg = '';

    const docIdNum = this.selectedDoctorId ? Number(this.selectedDoctorId) : null;
    const res = await this.doctorService.getConsultationPatients(this.searchQuery, docIdNum);
    this.isLoading = false;

    if (!res.success) {
      this.patients = [];
      this.selectedPatient = null;
      this.errorMsg = res.message || 'Failed to load hospital patients.';
      return;
    }

    this.patients = Array.isArray(res.data) ? res.data : [];
    if (this.doctors.length === 0 && this.patients.length > 0) {
      const seen = new Set<number>();
      const derived: DoctorProfileData[] = [];
      for (const p of this.patients) {
        const id = Number(p.doctorId);
        const name = (p.doctorName || '').trim();
        if (id > 0 && name && !seen.has(id)) {
          seen.add(id);
          derived.push({
            id,
            fullName: name,
            mobileNumber: '',
            gender: '',
            email: '',
            qualification: ''
          });
        }
      }
      if (derived.length > 0) {
        this.doctors = derived;
      }
    }
    const visible = this.filteredPatients;
    this.selectedPatient = visible.length ? visible[0] : null;
  }

  setQueueFilter(grp: 'ALL' | 'TODAY' | 'SCHEDULED' | 'COMPLETED'): void {
    this.queueFilter = grp;
    const visible = this.filteredPatients;
    if (!this.selectedPatient || !visible.includes(this.selectedPatient)) {
      this.selectedPatient = visible.length ? visible[0] : null;
    }
  }

  get filteredPatients(): PatientDirectoryItem[] {
    if (this.queueFilter === 'ALL') return this.patients;
    return this.patients.filter(p => {
      const qGroup = (p.queueGroup || '').trim().toUpperCase();
      const apptStatus = (p.appointmentStatus || '').trim().toUpperCase();
      if (this.queueFilter === 'SCHEDULED') {
        return qGroup === 'SCHEDULED' || apptStatus === 'SCHEDULED';
      }
      if (this.queueFilter === 'COMPLETED') {
        return qGroup === 'COMPLETED' || apptStatus === 'COMPLETED';
      }
      return qGroup === this.queueFilter || apptStatus === this.queueFilter;
    });
  }

  selectPatient(p: PatientDirectoryItem): void {
    this.selectedPatient = p;
  }

  getDisplayName(p: PatientDirectoryItem): string {
    return p?.patientName || p?.profile?.fullName || p?.fullName || p?.name || 'Patient';
  }

  getConditions(p: PatientDirectoryItem): string {
    const arr = p?.conditions ?? p?.profile?.medicalConditions ?? p?.chronicConditions;
    if (Array.isArray(arr)) return arr.length ? arr.join(', ') : 'None recorded';
    return arr ? String(arr) : 'None recorded';
  }

  getAllergies(p: PatientDirectoryItem): string {
    const arr = p?.profile?.allergies ?? p?.allergies;
    if (Array.isArray(arr)) return arr.length ? arr.join(', ') : 'None';
    return arr ? String(arr) : 'None';
  }

  getPatientRecords(p: PatientDirectoryItem | null): any[] {
    const records = Array.isArray(p?.medicalRecords) ? p!.medicalRecords : [];
    if (!p || records.length === 0) return [];

    const patientMemberId =
      p.patientId ??
      p.memberId ??
      (p as any).familyMemberId ??
      (p as any).patientProfileId ??
      (p as any).profileId ??
      (p.profile as any)?.id ??
      (p.profile as any)?.memberId;
    const patientName = this.getDisplayName(p).trim().toLowerCase();

    return records.filter((rec: any) => {
      if (!rec) return false;
      const recMemberId =
        rec.patientId ??
        rec.memberId ??
        rec.familyMemberId ??
        rec.patientProfileId ??
        rec.profileId ??
        rec.patient?.id ??
        rec.member?.id;
      if (patientMemberId != null && recMemberId != null) {
        return String(recMemberId) === String(patientMemberId);
      }
      const recPatientName = String(
        rec.patientName ||
        rec.memberName ||
        rec.familyMemberName ||
        rec.patientFullName ||
        rec.forPatient ||
        rec.member?.fullName ||
        rec.member?.name ||
        rec.patient?.fullName ||
        rec.patient?.name ||
        ''
      ).trim().toLowerCase();
      if (patientName && patientName !== 'patient' && recPatientName) {
        return recPatientName === patientName;
      }
      return true;
    });
  }

  isPrescriptionRecord(rec: any): boolean {
    if (!rec || typeof rec !== 'object') return false;
    const typeText = String(rec.recordType || rec.type || '').trim().toUpperCase();
    if (typeText.includes('PRESCRIPTION')) return true;
    if (Array.isArray(rec.medicines) && rec.medicines.length > 0) return true;
    return Boolean(rec.medicineName);
  }

  getPatientPrescriptions(p: PatientDirectoryItem | null): any[] {
    return this.getPatientRecords(p).filter(rec => this.isPrescriptionRecord(rec));
  }

  getPatientMedicalRecords(p: PatientDirectoryItem | null): any[] {
    return this.getPatientRecords(p).filter(rec => !this.isPrescriptionRecord(rec));
  }

  getRecordDescription(rec: any): string {
    return String(
      rec?.description ?? rec?.notes ?? rec?.diagnosisNotes ?? rec?.summary ?? ''
    ).trim();
  }

  formatMedicineSummary(med: any): string {
    const name = String(med?.medicineName || med?.name || '').trim();
    const form = String(med?.medicationForm || '').trim();
    const dosage = String(med?.dosage || '').trim();
    const freq = String(med?.frequency || '').trim();
    const daysNum = Number(med?.durationDays ?? med?.days ?? 0);
    const daysLabel = daysNum > 0 ? `${daysNum} day${daysNum === 1 ? '' : 's'}` : '';
    const title = form ? `${name} (${form})` : name;
    return [title, dosage, freq, daysLabel].filter(Boolean).join(' · ');
  }

  getQueueClass(group?: string): string {
    const g = (group || '').toUpperCase();
    if (g === 'COMPLETED') return 'hp-q-completed';
    if (g === 'SCHEDULED') return 'hp-q-scheduled';
    return 'hp-q-today';
  }

  async openDocumentViewer(url: string, name?: string): Promise<void> {
    if (!url) return;
    const formatted = this.commonService.formatMediaUrl(url);
    const resolved = (await this.doctorService.resolveAuthorizedMediaUrl(formatted)) || formatted;
    const mime = this.doctorService.getMediaMimeType(resolved);
    const isPdf = mime.includes('pdf') || /\.pdf(\?|$)/i.test(formatted) || /\.pdf$/i.test(name || '');
    this.enlargedDoc = {
      url: resolved,
      safeUrl: isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(resolved) : undefined,
      name: name || 'Document Preview',
      isPdf
    };
  }

  closeDocumentViewer(): void {
    this.enlargedDoc = null;
  }
}
