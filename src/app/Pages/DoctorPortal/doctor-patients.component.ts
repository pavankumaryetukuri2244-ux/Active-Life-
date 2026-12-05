import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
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
  `]
})
export class DoctorPatientsComponent implements OnInit, OnDestroy {
  searchQuery = '';
  patients: PatientDirectoryItem[] = [];
  selectedPatient: PatientDirectoryItem | null = null;
  isLoading = true;
  errorMessage = '';
  private consultationPool: any[] = [];

  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  constructor(
    private router: Router,
    private doctorService: DoctorService,
    public commonService: CommonService
  ) {}

  ngOnInit(): void {
    const cleanMobile = (localStorage.getItem('doctorMobile') || '').replace(/\D/g, '');
    const localApproval =
      localStorage.getItem(`doctor_approved_${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_91${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_+91${cleanMobile}`);

    let rawState: any = null;
    try { rawState = JSON.parse(localStorage.getItem('doctorPortalState') || '{}'); } catch {}
    const isApproved = (rawState?.registrationStatus || '').toUpperCase() === 'APPROVED' || rawState?.isProfileVerified || localApproval === 'APPROVED';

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

    const [res, dashRes, todayRes] = await Promise.all([
      this.doctorService.getConsultationPatients(search),
      this.doctorService.getConsultationsDashboard(),
      this.doctorService.getTodayConsultations()
    ]);
    this.isLoading = false;

    const dashItems = [
      ...(Array.isArray(dashRes?.data?.upcoming) ? dashRes.data!.upcoming : []),
      ...(Array.isArray(dashRes?.data?.completed) ? dashRes.data!.completed : []),
      ...(Array.isArray(todayRes?.data) ? todayRes.data : [])
    ];
    this.consultationPool = dashItems;

    if (!res.success && dashItems.length === 0) {
      this.patients = [];
      this.selectedPatient = null;
      this.errorMessage = res.message || 'Failed to load patients directory.';
      return;
    }

    const rawPatients: PatientDirectoryItem[] = Array.isArray(res.data) ? res.data : [];
    const enriched = rawPatients.map(p => this.enrichPatientRecord(p, dashItems));

    // If patients directory API returned empty, fallback to unique patients from consultations
    const finalPatients = enriched.length > 0 ? enriched : this.derivePatientsFromConsultations(dashItems, search);
    this.patients = finalPatients;

    if (this.patients.length > 0) {
      if (this.selectedPatient) {
        const selectedKey = this.getPatientKey(this.selectedPatient);
        const stillExists = this.patients.find(p => this.getPatientKey(p) === selectedKey);
        this.selectedPatient = stillExists || this.patients[0];
      } else {
        this.selectedPatient = this.patients[0];
      }
    } else {
      this.selectedPatient = null;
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

  private matchesPatient(patient: PatientDirectoryItem, consult: any): boolean {
    if (!patient || !consult) return false;
    const pId = patient.patientId ?? patient.id ?? patient.userId ?? patient.memberId;
    const cId = consult.patientId ?? consult.userId ?? consult.memberId ?? consult.patient?.id;
    if (pId != null && cId != null && String(pId) === String(cId)) return true;

    const pCode = (patient.patientCode || '').trim().toLowerCase();
    const cCode = (consult.patientCode || '').trim().toLowerCase();
    if (pCode && cCode && pCode === cCode) return true;

    const pMobile = String(patient.mobileNumber || patient.phone || '').replace(/\D/g, '').slice(-10);
    const cMobile = String(consult.mobileNumber || consult.phone || consult.patientPhone || '').replace(/\D/g, '').slice(-10);
    if (pMobile && cMobile && pMobile === cMobile) return true;

    const pName = this.extractRawName(patient).toLowerCase();
    const cName = this.extractRawName(consult).toLowerCase();
    if (pName && cName && pName === cName) return true;

    return false;
  }

  private enrichPatientRecord(patient: PatientDirectoryItem, dashItems: any[]): PatientDirectoryItem {
    const matchingConsults = dashItems.filter(c => this.matchesPatient(patient, c));
    const firstMatch = matchingConsults[0];

    let resolvedName = this.extractRawName(patient);
    if (!resolvedName) {
      const fromNestedVisits = this.collectArrays(patient, [
        'consultations', 'visits', 'records', 'medicalRecords', 'consultationHistory', 'history', 'visitHistory', 'appointments', 'prescriptions'
      ]);
      for (const v of fromNestedVisits) {
        const vn = this.extractRawName(v);
        if (vn) {
          resolvedName = vn;
          break;
        }
      }
    }
    if (!resolvedName && firstMatch) {
      resolvedName = this.extractRawName(firstMatch);
    }

    const nestedObj = patient['patient'] || patient['user'] || patient['member'] || patient['profile'] || {};
    const mergedPatientId = patient.patientId ?? patient.id ?? patient.userId ?? patient.memberId ?? firstMatch?.patientId ?? nestedObj.id;

    return {
      ...patient,
      patientId: mergedPatientId,
      patientCode: patient.patientCode || firstMatch?.patientCode || nestedObj.patientCode,
      fullName: resolvedName || patient.fullName || patient.name || '',
      mobileNumber: patient.mobileNumber || patient.phone || nestedObj.mobileNumber || nestedObj.phone || firstMatch?.mobileNumber,
      email: patient.email || nestedObj.email || firstMatch?.email,
      age: patient.age ?? nestedObj.age ?? firstMatch?.age,
      gender: patient.gender || nestedObj.gender || firstMatch?.gender,
      bloodGroup: patient.bloodGroup || nestedObj.bloodGroup || firstMatch?.bloodGroup,
      _matchedConsultations: matchingConsults
    };
  }

  private derivePatientsFromConsultations(consults: any[], search: string): PatientDirectoryItem[] {
    const map = new Map<string, PatientDirectoryItem>();
    for (const c of consults) {
      const name = this.extractRawName(c);
      const id = c.patientId ?? c.userId ?? c.memberId ?? c.id;
      const key = id != null ? `id_${id}` : `name_${name || Math.random()}`;
      if (!map.has(key)) {
        map.set(key, {
          id,
          patientId: c.patientId ?? id,
          patientCode: c.patientCode,
          fullName: name || 'Patient',
          patientName: name || 'Patient',
          age: c.age,
          gender: c.gender,
          bloodGroup: c.bloodGroup,
          chronicConditions: c.chronicConditions,
          allergies: c.allergies,
          lastVisitDate: c.appointmentDate,
          consultations: [c],
          documents: Array.isArray(c.documents) ? [...c.documents] : []
        });
      } else {
        const existing = map.get(key)!;
        existing.consultations!.push(c);
        if (Array.isArray(c.documents)) {
          existing.documents = [...(existing.documents || []), ...c.documents];
        }
      }
    }
    let list = Array.from(map.values());
    const q = (search || '').trim().toLowerCase();
    if (q) {
      list = list.filter(p => this.getPatientName(p).toLowerCase().includes(q));
    }
    return list;
  }

  getPatientName(patient: PatientDirectoryItem): string {
    return this.extractRawName(patient) || 'Patient';
  }

  getPatientCode(patient: PatientDirectoryItem): string {
    if (!patient) return '';
    if (patient.patientCode) return String(patient.patientCode);
    const idVal = patient.patientId ?? patient.id ?? patient.userId ?? patient.memberId;
    return idVal != null && String(idVal).trim() !== '' ? `PAT-${idVal}` : '';
  }

  getConditionsText(patient: PatientDirectoryItem): string {
    const raw = patient?.chronicConditions ?? patient?.conditions ?? patient?.medicalConditions ?? patient?.['diagnosis'];
    if (Array.isArray(raw)) {
      const filtered = raw.map(x => String(x || '').trim()).filter(Boolean);
      return filtered.length > 0 ? filtered.join(', ') : 'None recorded';
    }
    const str = raw ? String(raw).trim() : '';
    return str || 'None recorded';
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

    const pushItem = (entry: any, defaultType: string) => {
      if (!entry || typeof entry !== 'object') return;
      const dedupeKey = String(
        entry.id ??
        entry.appointmentId ??
        entry.recordId ??
        `${entry.appointmentDate || entry.date || entry.recordDate || entry.createdAt || ''}|${entry.title || entry.reportName || entry.category || entry.chiefComplaint || entry.diagnosisNotes || entry.notes || ''}`
      );
      if (dedupeKey && seen.has(dedupeKey)) return;
      if (dedupeKey) seen.add(dedupeKey);
      combined.push({
        ...entry,
        _recordType: entry.recordType || entry.type || defaultType
      });
    };

    const consultationArrays = this.collectArrays(patient, [
      'consultations', 'visits', 'consultationHistory', 'history', 'visitHistory', 'recentConsultations', 'appointments', '_matchedConsultations'
    ]);
    consultationArrays.forEach(item => pushItem(item, 'Consultation'));

    const recordArrays = this.collectArrays(patient, [
      'records', 'medicalRecords', 'prescriptions', 'reports', 'labReports'
    ]);
    recordArrays.forEach(item => pushItem(item, 'Medical Record'));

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
          docs.push({ name: 'Medical Document', url: doc });
        }
        return;
      }
      const url = doc.url || doc.fileUrl || doc.documentUrl || doc.reportUrl || doc.filePath || '';
      const label = doc.reportName || doc.title || doc.name || doc.fileName || doc.category || 'Document';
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
      if (Array.isArray(v.uploadDocuments)) v.uploadDocuments.forEach(addDoc);
      if (v.url || v.fileUrl || v.documentUrl || v.reportUrl) addDoc(v);
    });

    return docs;
  }

  getRecordTitle(visit: any): string {
    return (
      visit?.reportName ||
      visit?.title ||
      visit?.category ||
      visit?.recordType ||
      visit?._recordType ||
      (visit?.consultationMode ? `${visit.consultationMode} Consultation` : '') ||
      'Consultation Record'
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
    if (typeof patient.recordCount === 'number') return Math.max(patient.recordCount, derivedCount);
    if (typeof patient.totalVisits === 'number') return Math.max(patient.totalVisits, derivedCount);
    return derivedCount;
  }

  selectPatient(patient: PatientDirectoryItem): void {
    this.selectedPatient = patient;
  }
}
