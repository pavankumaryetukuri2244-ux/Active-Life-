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

  getPatientMetaLine(patient: PatientDirectoryItem): string {
    const age = patient?.age ?? patient?.profile?.age;
    const gender = patient?.gender ?? patient?.profile?.gender;
    const bloodGroup = patient?.bloodGroup ?? patient?.profile?.bloodGroup;
    return [age ? `${age} yrs` : '', gender || '', bloodGroup || ''].filter(Boolean).join(' · ');
  }

  private getScopedRecordEntries(patient: PatientDirectoryItem): any[] {
    if (!patient) return [];
    const seen = new Set<string>();
    const combined: any[] = [];

    const patientMemberId =
      patient.patientId ??
      patient.memberId ??
      (patient as any).familyMemberId ??
      (patient as any).patientProfileId ??
      (patient as any).profileId;
    const patientNameLower = this.getPatientName(patient).trim().toLowerCase();

    const belongsToSelectedPatient = (entry: any): boolean => {
      const recMemberId =
        entry?.patientId ??
        entry?.memberId ??
        entry?.familyMemberId ??
        entry?.patientProfileId ??
        entry?.profileId ??
        entry?.patient?.id ??
        entry?.member?.id;
      if (patientMemberId != null && recMemberId != null) {
        return String(recMemberId) === String(patientMemberId);
      }
      const recName = String(
        entry?.patientName ||
        entry?.memberName ||
        entry?.familyMemberName ||
        entry?.patientFullName ||
        entry?.forPatient ||
        ''
      ).trim().toLowerCase();
      if (patientNameLower && recName) {
        return recName === patientNameLower;
      }
      return true;
    };

    const pushItem = (entry: any, sourceTag: string) => {
      if (!entry || typeof entry !== 'object' || !belongsToSelectedPatient(entry)) return;
      const dedupeKey = String(
        entry.recordId ??
        entry.appointmentId ??
        entry.id ??
        `${entry.appointmentDate || entry.date || entry.recordDate || entry.createdAt || ''}|${entry.reportName || entry.title || entry.categoryName || entry.category || entry.chiefComplaint || entry.diagnosisNotes || entry.notes || entry.description || ''}`
      );
      if (dedupeKey && seen.has(dedupeKey)) return;
      if (dedupeKey) seen.add(dedupeKey);
      combined.push({ ...entry, _sourceTag: sourceTag });
    };

    this.collectArrays(patient, ['prescriptions']).forEach(item => pushItem(item, 'prescription'));
    this.collectArrays(patient, ['medicalRecords', 'records', 'reports', 'labReports']).forEach(item => pushItem(item, 'medicalRecord'));
    this.collectArrays(patient, [
      'consultations', 'visits', 'consultationHistory', 'history', 'visitHistory', 'recentConsultations', 'appointments'
    ]).forEach(item => pushItem(item, 'consultation'));

    return combined;
  }

  getVisitsList(patient: PatientDirectoryItem): any[] {
    return this.getScopedRecordEntries(patient);
  }

  isPrescriptionRecord(visit: any): boolean {
    if (!visit || typeof visit !== 'object') return false;
    if (visit._sourceTag === 'prescription') return true;
    const typeText = String(visit.recordType || visit.type || '').trim().toUpperCase();
    if (typeText.includes('PRESCRIPTION')) return true;
    if (Array.isArray(visit.medicines) && visit.medicines.length > 0) return true;
    if (visit.medicineName) return true;
    return false;
  }

  getPrescriptionsList(patient: PatientDirectoryItem): any[] {
    return this.getScopedRecordEntries(patient).filter(v => this.isPrescriptionRecord(v));
  }

  getMedicalRecordsList(patient: PatientDirectoryItem): any[] {
    return this.getScopedRecordEntries(patient).filter(v => !this.isPrescriptionRecord(v));
  }

  getRecordCategory(visit: any): string {
    return String(visit?.categoryName || visit?.category || '').trim();
  }

  getRecordDescription(visit: any): string {
    const text =
      visit?.description ??
      visit?.notes ??
      visit?.diagnosisNotes ??
      visit?.chiefComplaint ??
      visit?.symptoms ??
      visit?.summary ??
      visit?.reason ??
      '';
    return String(text || '').trim();
  }

  getMedicinesList(visit: any): any[] {
    if (Array.isArray(visit?.medicines) && visit.medicines.length > 0) {
      return visit.medicines;
    }
    if (visit?.medicineName) {
      return [
        {
          medicineName: visit.medicineName,
          dosage: visit.dosage,
          frequency: visit.frequency,
          durationDays: visit.durationDays ?? visit.days,
          medicationForm: visit.medicationForm
        }
      ];
    }
    return [];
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

  getRecordFiles(visit: any): Array<{ url: string; name: string }> {
    if (!visit || typeof visit !== 'object') return [];
    const results: Array<{ url: string; name: string }> = [];
    const seenUrls = new Set<string>();

    const addFile = (raw: any) => {
      if (!raw) return;
      if (typeof raw === 'string') {
        const clean = raw.trim();
        if (clean && !seenUrls.has(clean)) {
          seenUrls.add(clean);
          results.push({ url: clean, name: clean.split('/').pop()?.split('?')[0] || 'Document' });
        }
        return;
      }
      const url = String(
        raw.url || raw.fileUrl || raw.documentUrl || raw.reportUrl || raw.filePath ||
        raw.documentPath || raw.downloadUrl || raw.path || raw.docUrl || raw.src || ''
      ).trim();
      const name = String(
        raw.fileName || raw.documentName || raw.reportName || raw.name || raw.title ||
        (url ? url.split('/').pop()?.split('?')[0] : '') || 'Document'
      ).trim();
      if (url && !seenUrls.has(url)) {
        seenUrls.add(url);
        results.push({ url, name });
      }
    };

    if (Array.isArray(visit.files)) visit.files.forEach(addFile);
    if (Array.isArray(visit.documents)) visit.documents.forEach(addFile);
    if (Array.isArray(visit.medicalDocuments)) visit.medicalDocuments.forEach(addFile);
    if (Array.isArray(visit.uploadDocuments)) visit.uploadDocuments.forEach(addFile);
    if (visit.url || visit.fileUrl || visit.documentUrl || visit.reportUrl || visit.filePath || visit.documentPath || visit.downloadUrl || visit.path || visit.docUrl || visit.src) {
      addFile(visit);
    }
    return results;
  }

  getDocumentsList(patient: PatientDirectoryItem): any[] {
    if (!patient) return [];
    const recordFileUrls = new Set<string>();
    this.getScopedRecordEntries(patient).forEach(entry => {
      this.getRecordFiles(entry).forEach(f => recordFileUrls.add(f.url));
    });

    const docs: any[] = [];
    const seen = new Set<string>();
    const addDoc = (doc: any) => {
      if (!doc) return;
      const url = typeof doc === 'string'
        ? doc
        : (doc.url || doc.fileUrl || doc.documentUrl || doc.reportUrl || doc.filePath ||
          doc.documentPath || doc.downloadUrl || doc.path || doc.docUrl || doc.src || '');
      const label = typeof doc === 'string' ? '' : (doc.reportName || doc.title || doc.name || doc.fileName || doc.category || '');
      if (url && !recordFileUrls.has(url) && !seen.has(url)) {
        seen.add(url);
        docs.push(typeof doc === 'string' ? { name: url.split('/').pop()?.split('?')[0] || 'Document', url } : { ...doc, url, reportName: label });
      }
    };

    this.collectArrays(patient, ['documents', 'medicalDocuments', 'uploadedDocuments', 'files']).forEach(addDoc);
    return docs;
  }

  getRecordTitle(visit: any): string {
    return (
      visit?.reportName ||
      visit?.title ||
      visit?.categoryName ||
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
    const desc = this.getRecordDescription(visit);
    if (desc) return desc;
    const meds = this.getMedicinesList(visit);
    if (meds.length > 0) {
      return meds.map(m => this.formatMedicineSummary(m)).filter(Boolean).join(', ');
    }
    return '';
  }

  getRecordCount(patient: PatientDirectoryItem): number {
    const medRecCount = this.getMedicalRecordsList(patient).length + this.getDocumentsList(patient).length;
    const hasRecordArrays =
      Array.isArray(patient?.medicalRecords) ||
      Array.isArray((patient as any)?.records) ||
      Array.isArray((patient as any)?.reports) ||
      Array.isArray((patient as any)?.labReports) ||
      Array.isArray(patient?.documents) ||
      Array.isArray((patient as any)?.medicalDocuments);
    if (hasRecordArrays) return medRecCount;
    if (typeof patient.recordCount === 'number') return patient.recordCount;
    if (typeof patient.totalVisits === 'number') return patient.totalVisits;
    return medRecCount;
  }

  selectPatient(patient: PatientDirectoryItem): void {
    this.selectedPatient = patient;
  }

  writePrescriptionFor(patient: PatientDirectoryItem): void {
    this.router.navigate(['/doctor/prescriptions'], {
      queryParams: {
        appointmentId: patient.appointmentId || '',
        patientName: this.getPatientName(patient),
        patientAge: patient.age || '',
        patientCode: this.getPatientCode(patient)
      }
    });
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
      name: name || 'Medical Document',
      isPdf
    };
  }

  closeDocumentViewer(): void {
    this.enlargedDoc = null;
  }
}
