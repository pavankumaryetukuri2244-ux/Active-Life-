import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import { PatientDirectoryItem } from '../../core/models/doctor-api.models';

@Component({
  selector: 'app-doctor-patients',
  templateUrl: './doctor-patients.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .dp-patients-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      color: #0F172A;
    }

    .dp-patients-title {
      font-size: 24px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
    }

    .dp-search-wrap {
      position: relative;
      margin-bottom: 22px;
      max-width: 520px;
    }

    .dp-search-icon {
      position: absolute;
      left: 16px;
      top: 50%;
      transform: translateY(-50%);
      color: #94A3B8;
      pointer-events: none;
    }

    .dp-search-input {
      width: 100%;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 12px 16px 12px 44px;
      font-size: 14.5px;
      color: #0F172A;
      outline: none;
    }

    .dp-search-input:focus {
      border-color: #00A0D2;
    }

    .dp-patient-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 20px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
    }

    .dp-patient-card:hover,
    .dp-patient-card.selected {
      border-color: #00A0D2;
      box-shadow: 0 6px 18px rgba(0, 160, 210, 0.1);
    }

    .dp-patient-avatar {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: #DBEAFE;
      color: #2563EB;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dp-record-pill {
      padding: 4px 10px;
      border-radius: 8px;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      font-size: 12px;
      font-weight: 600;
      color: #475569;
      white-space: nowrap;
    }

    .dp-conditions-bar {
      background: #F4F6F9;
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 13px;
      color: #475569;
      margin-top: 14px;
    }

    .dp-detail-panel {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      position: sticky;
      top: 20px;
    }

    .dp-doc-chip-btn {
      cursor: pointer;
      max-width: 100%;
      white-space: normal;
      text-align: left;
      word-break: break-word;
      transition: background 0.15s ease, border-color 0.15s ease;
    }

    .dp-doc-chip-btn:hover {
      background: #EFF6FF !important;
      border-color: #93C5FD !important;
    }

    .dp-doc-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 2050;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .dp-doc-modal {
      width: min(760px, 100%);
      max-height: min(88vh, 100%);
      background: #FFFFFF;
      border-radius: 16px;
      padding: 14px;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .dp-doc-modal.dp-doc-modal-pdf {
      width: min(960px, 100%);
      height: min(88vh, 100%);
    }

    .dp-doc-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      width: 100%;
      padding: 2px 4px 10px;
      flex-shrink: 0;
    }

    .dp-doc-title {
      min-width: 0;
      font-size: 14px;
      font-weight: 700;
      color: #0F172A;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .dp-doc-close {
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

    .dp-doc-close:hover {
      background: #E2E8F0;
    }

    .dp-doc-body {
      flex: 1 1 auto;
      min-height: 0;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .dp-doc-frame {
      width: 100%;
      height: 100%;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      background: #F8FAFC;
    }

    .dp-doc-img {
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
export class DoctorPatientsComponent implements OnInit, OnDestroy {
  searchQuery = '';
  patients: PatientDirectoryItem[] = [];
  selectedPatient: PatientDirectoryItem | null = null;
  enlargedDoc: { url: string; safeUrl?: SafeResourceUrl; name: string; isPdf: boolean } | null = null;
  isLoading = true;
  errorMessage = '';
  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  constructor(
    private router: Router,
    private doctorService: DoctorService,
    public commonService: CommonService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.searchSub = this.searchSubject
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(query => this.fetchPatients(query));

    this.fetchPatients('');
  }

  ngOnDestroy(): void {
    this.searchSub?.unsubscribe();
  }

  onSearchChanged(value: string): void {
    this.searchSubject.next(value);
  }

  async fetchPatients(search: string): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    try {
      const res = await this.doctorService.getConsultationPatients(search);
      this.isLoading = false;
      if (!res.success) {
        this.patients = [];
        this.selectedPatient = null;
        this.errorMessage = res.message || '';
        return;
      }

      this.patients = Array.isArray(res.data) ? res.data : [];
      if (this.selectedPatient) {
        const selectedKey = this.getPatientKey(this.selectedPatient);
        this.selectedPatient = this.patients.find(p => this.getPatientKey(p) === selectedKey) || this.patients[0] || null;
      } else {
        this.selectedPatient = this.patients[0] || null;
      }
    } catch (error: any) {
      this.isLoading = false;
      this.patients = [];
      this.selectedPatient = null;
      this.errorMessage = error?.error?.data?.message || error?.error?.message || '';
    }
  }

  private getPatientKey(p: any): string {
    return String(p?.patientId ?? p?.id ?? p?.userId ?? p?.memberId ?? p?.patientCode ?? this.getPatientName(p) ?? '');
  }

  private extractRawName(obj: any): string {
    if (!obj || typeof obj !== 'object') return '';
    const direct =
      obj.patientName ||
      obj.fullName ||
      obj.patientFullName ||
      obj.name ||
      obj.userName ||
      obj.username ||
      obj.displayName ||
      obj.memberName ||
      obj.familyMemberName ||
      '';
    if (direct && String(direct).trim()) return String(direct).trim();

    const first = (obj.firstName || obj.patientFirstName || '').trim();
    const last = (obj.lastName || obj.patientLastName || '').trim();
    if (first || last) return `${first} ${last}`.trim();

    const nestedCandidates = [obj.patient, obj.user, obj.member, obj.familyMember, obj.profile];
    for (const nested of nestedCandidates) {
      if (nested && typeof nested === 'object') {
        const nName = this.extractRawName(nested);
        if (nName) return nName;
      }
    }
    return '';
  }

  private collectArrays(obj: any, keys: string[]): any[] {
    const items: any[] = [];
    if (!obj || typeof obj !== 'object') return items;
    for (const k of keys) {
      if (Array.isArray(obj[k])) {
        items.push(...obj[k]);
      }
    }
    return items;
  }

  getPatientName(patient: PatientDirectoryItem): string {
    return this.extractRawName(patient);
  }

  getPatientCode(patient: PatientDirectoryItem): string {
    if (!patient) return '';
    if (patient.patientCode) return String(patient.patientCode);
    return '';
  }

  getConditionsText(patient: PatientDirectoryItem): string {
    const raw = patient?.chronicConditions ?? patient?.conditions ?? patient?.medicalConditions ?? patient?.['diagnosis'];
    if (Array.isArray(raw)) {
      const filtered = raw.map(x => String(x || '').trim()).filter(Boolean);
      return filtered.join(', ');
    }
    const str = raw ? String(raw).trim() : '';
    return str;
  }

  getAllergiesText(patient: PatientDirectoryItem): string {
    const raw = patient?.allergies;
    if (Array.isArray(raw)) {
      return raw.map(x => String(x || '').trim()).filter(Boolean).join(', ');
    }
    return raw ? String(raw).trim() : '';
  }

  getVisitsList(patient: PatientDirectoryItem): any[] {
    if (!patient) return [];
    const seen = new Set<string>();
    const combined: any[] = [];

    const pushItem = (entry: any) => {
      if (!entry || typeof entry !== 'object') return;
      const dedupeKey = String(
        entry.id ??
        entry.appointmentId ??
        entry.recordId ??
        `${entry.appointmentDate || entry.date || entry.recordDate || entry.createdAt || ''}|${entry.title || entry.reportName || entry.category || entry.chiefComplaint || entry.diagnosisNotes || entry.notes || ''}`
      );
      if (dedupeKey && seen.has(dedupeKey)) return;
      if (dedupeKey) seen.add(dedupeKey);
      combined.push(entry);
    };

    const consultationArrays = this.collectArrays(patient, [
      'consultations', 'visits', 'consultationHistory', 'history', 'visitHistory', 'recentConsultations', 'appointments'
    ]);
    consultationArrays.forEach(pushItem);

    const recordArrays = this.collectArrays(patient, [
      'records', 'medicalRecords', 'prescriptions', 'reports', 'labReports'
    ]);
    recordArrays.forEach(pushItem);

    return combined;
  }

  getDocumentsList(patient: PatientDirectoryItem): any[] {
    if (!patient) return [];
    const docs: any[] = [];
    const seen = new Set<string>();

    const addDoc = (doc: any) => {
      if (!doc) return;
      if (typeof doc === 'string') {
        if (!seen.has(doc)) {
          seen.add(doc);
          docs.push({ name: '', url: doc });
        }
        return;
      }
      const url = doc.url || doc.fileUrl || doc.documentUrl || doc.reportUrl || doc.filePath ||
        doc.documentPath || doc.downloadUrl || doc.path || doc.docUrl || doc.src || '';
      const label = doc.reportName || doc.title || doc.name || doc.fileName || doc.category || '';
      const key = url || `${label}_${docs.length}`;
      if (url && !seen.has(key)) {
        seen.add(key);
        docs.push({ ...doc, url, reportName: label });
      }
    };

    const directDocs = this.collectArrays(patient, [
      'documents', 'medicalDocuments', 'uploadedDocuments', 'files', 'reports'
    ]);
    directDocs.forEach(addDoc);

    this.getVisitsList(patient).forEach(v => {
      if (Array.isArray(v.documents)) v.documents.forEach(addDoc);
      if (Array.isArray(v.files)) v.files.forEach(addDoc);
      if (Array.isArray(v.medicalDocuments)) v.medicalDocuments.forEach(addDoc);
      if (Array.isArray(v.uploadDocuments)) v.uploadDocuments.forEach(addDoc);
      if (v.url || v.fileUrl || v.documentUrl || v.reportUrl || v.filePath || v.documentPath || v.downloadUrl || v.path || v.docUrl || v.src) addDoc(v);
    });

    return docs;
  }

  getRecordTitle(visit: any): string {
    return (
      visit?.reportName ||
      visit?.title ||
      visit?.category ||
      visit?.recordType ||
      visit?.type ||
      ''
    );
  }

  getRecordDate(visit: any): string {
    const rawDate =
      visit?.appointmentDate ||
      visit?.consultationDate ||
      visit?.recordDate ||
      visit?.visitDate ||
      visit?.date ||
      visit?.uploadedAt ||
      visit?.createdAt ||
      '';
    const cleanDate = rawDate ? String(rawDate).split('T')[0] : '';
    const time = visit?.appointmentTime || visit?.slotTime || '';
    return [cleanDate, time].filter(Boolean).join(' · ');
  }

  getRecordDetails(visit: any): string {
    const text =
      visit?.diagnosisNotes ||
      visit?.notes ||
      visit?.description ||
      visit?.chiefComplaint ||
      visit?.symptoms ||
      visit?.summary ||
      visit?.reason ||
      '';
    if (text) return String(text);

    if (Array.isArray(visit?.medicines) && visit.medicines.length > 0) {
      return visit.medicines
        .map((m: any) => [m.medicineName || m.name, m.dosage, m.frequency].filter(Boolean).join(' '))
        .filter(Boolean)
        .join(', ');
    }
    return '';
  }

  getRecordCount(patient: PatientDirectoryItem): number {
    const visitsLen = this.getVisitsList(patient).length;
    const docsLen = this.getDocumentsList(patient).length;
    const derivedCount = visitsLen || docsLen;
    if (typeof patient.recordCount === 'number') return patient.recordCount;
    if (typeof patient.totalVisits === 'number') return patient.totalVisits;
    return derivedCount;
  }

  selectPatient(patient: PatientDirectoryItem): void {
    this.selectedPatient = patient;
  }

  writePrescriptionFor(patient: PatientDirectoryItem): void {
    this.router.navigate(['/doctor/prescriptions'], {
      queryParams: {
        patientName: this.getPatientName(patient),
        patientAge: patient.age || '',
        patientCode: this.getPatientCode(patient)
      }
    });
  }

  openDocumentViewer(url: string, name?: string): void {
    if (!url) return;
    const isPdf = /\.pdf(\?|$)/i.test(url) || /\.pdf$/i.test(name || '');
    this.enlargedDoc = {
      url,
      safeUrl: isPdf ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : undefined,
      name: name || 'Medical Document',
      isPdf
    };
  }

  closeDocumentViewer(): void {
    this.enlargedDoc = null;
  }
}
