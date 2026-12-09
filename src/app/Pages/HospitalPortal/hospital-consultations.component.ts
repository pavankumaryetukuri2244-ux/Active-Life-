import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DoctorService } from '../../services/doctor.service';
import {
  ConsultationRecord,
  DoctorDashboardResponse,
  DoctorProfileData
} from '../../core/models/doctor-api.models';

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
  `]
})
export class HospitalConsultationsComponent implements OnInit {
  hospitalDoctors: DoctorProfileData[] = [];
  selectedDoctorId = '';
  searchQuery = '';
  statusFilter: 'ALL' | 'SCHEDULED' | 'COMPLETED' = 'ALL';

  dashboardData: DoctorDashboardResponse | null = null;
  todayAppointments: ConsultationRecord[] = [];
  isLoading = true;
  errorMsg = '';

  constructor(private doctorService: DoctorService) {}

  ngOnInit(): void {
    this.loadConsultations();
  }

  async loadConsultations(): Promise<void> {
    this.isLoading = true;
    this.errorMsg = '';

    const docIdNum = this.selectedDoctorId ? Number(this.selectedDoctorId) : null;

    const [docsRes, dashRes, todayRes] = await Promise.all([
      this.hospitalDoctors.length
        ? Promise.resolve({ success: true, data: this.hospitalDoctors })
        : this.doctorService.getDoctorsList(),
      this.doctorService.getConsultationsDashboard(docIdNum),
      this.doctorService.getTodayConsultations(docIdNum)
    ]);

    if (docsRes.success && Array.isArray(docsRes.data)) {
      this.hospitalDoctors = docsRes.data;
    }

    if (dashRes.success && dashRes.data) {
      this.dashboardData = dashRes.data;
    } else if (dashRes.message) {
      this.errorMsg = dashRes.message;
    }

    if (todayRes.success && Array.isArray(todayRes.data)) {
      this.todayAppointments = todayRes.data;
    } else {
      this.todayAppointments = [];
      if (!this.errorMsg && todayRes.message) {
        this.errorMsg = todayRes.message;
      }
    }

    this.isLoading = false;
  }

  onDoctorChange(): void {
    this.loadConsultations();
  }

  get filteredAppointments(): ConsultationRecord[] {
    const q = (this.searchQuery || '').trim().toLowerCase();
    return this.todayAppointments.filter(appt => {
      const st = (appt.status || '').toUpperCase();
      if (this.statusFilter === 'SCHEDULED' && st === 'COMPLETED') {
        return false;
      }
      if (this.statusFilter === 'COMPLETED' && st !== 'COMPLETED') {
        return false;
      }
      if (!q) return true;
      return (
        (appt.patientName || '').toLowerCase().includes(q) ||
        (appt.doctorName || '').toLowerCase().includes(q) ||
        (appt.chiefComplaint || '').toLowerCase().includes(q)
      );
    });
  }
}
