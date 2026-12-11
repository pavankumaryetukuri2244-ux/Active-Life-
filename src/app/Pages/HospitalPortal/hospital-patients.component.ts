import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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

  private searchSubject = new Subject<string>();
  private searchSub?: Subscription;

  constructor(
    private doctorService: DoctorService,
    public commonService: CommonService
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

  get filteredPatients(): PatientDirectoryItem[] {
    if (this.queueFilter === 'ALL') return this.patients;
    return this.patients.filter(p => (p.queueGroup || '').toUpperCase() === this.queueFilter);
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

  getQueueClass(group?: string): string {
    const g = (group || '').toUpperCase();
    if (g === 'COMPLETED') return 'hp-q-completed';
    if (g === 'SCHEDULED') return 'hp-q-scheduled';
    return 'hp-q-today';
  }
}
