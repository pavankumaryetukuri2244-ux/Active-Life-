import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import { ConsultationRecord } from '../../core/models/doctor-api.models';

export interface ConsultationViewItem extends ConsultationRecord {
  localState: 'Waiting' | 'Active' | 'Paused' | 'Completed';
  notesDraft: string;
}

@Component({
  selector: 'app-doctor-consult',
  templateUrl: './doctor-consult.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .dc-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 16px 40px;
      color: #0F172A;
    }

    .dc-hero {
      background: #0284C7;
      border-radius: 18px;
      padding: 22px 26px;
      color: #FFFFFF;
      margin-bottom: 24px;
      box-shadow: 0 6px 20px rgba(2, 132, 199, 0.2);
    }

    .dc-hero-title {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 4px 0;
      color: #FFFFFF;
      letter-spacing: -0.2px;
    }

    .dc-hero-sub {
      font-size: 13.5px;
      opacity: 0.92;
      margin: 0;
      color: #E0F2FE;
    }

    .dc-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .dc-avatar {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: #EFF6FF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dc-patient-name {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
      line-height: 1.25;
    }

    .dc-patient-sub {
      font-size: 13px;
      color: #64748B;
      margin-top: 2px;
    }

    .dc-mode-badge {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }

    .dc-mode-online {
      background: #DBEAFE;
      color: #1D4ED8;
    }

    .dc-mode-inperson {
      background: #FEF3C7;
      color: #B45309;
    }

    .dc-complaint {
      font-size: 13.5px;
      color: #64748B;
      font-weight: 500;
    }

    .dc-complaint-text {
      color: #334155;
      font-weight: 500;
    }

    .dc-label {
      font-size: 13px;
      font-weight: 600;
      color: #0F172A;
      margin-bottom: 6px;
    }

    .dc-notes-area {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 13.5px;
      color: #0F172A;
      resize: vertical;
      min-height: 85px;
      outline: none;
      transition: border-color 0.15s ease;
      box-sizing: border-box;
    }

    .dc-notes-area:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.12);
    }

    .dc-btn-rx {
      width: 100%;
      border: none;
      border-radius: 12px;
      background: #D1FAE5;
      color: #047857;
      padding: 11px 16px;
      font-size: 14px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      transition: background 0.15s ease;
    }

    .dc-btn-rx:hover {
      background: #A7F3D0;
    }

    .dc-action-btn {
      flex: 1 1 0;
      border: none;
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 13.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      cursor: pointer;
      transition: opacity 0.15s ease;
    }

    .dc-action-btn:hover {
      opacity: 0.9;
    }

    .dc-btn-start {
      background: #10B981;
      color: #FFFFFF;
    }

    .dc-btn-pause {
      background: #FEF3C7;
      color: #D97706;
    }

    .dc-btn-end {
      background: #FEE2E2;
      color: #DC2626;
    }
  `]
})
export class DoctorConsultComponent implements OnInit {
  queue: ConsultationViewItem[] = [];
  isLoading = true;
  errorMessage = '';
  statusToast = '';

  constructor(
    private router: Router,
    public commonService: CommonService,
    private doctorService: DoctorService
  ) {}

  ngOnInit(): void {
    this.loadTodayQueue();
  }

  async loadTodayQueue(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';

    const res = await this.doctorService.getTodayConsultations();
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      this.queue = res.data.map(item => this.mapToViewItem(item));
      this.isLoading = false;
      return;
    }

    const dashRes = await this.doctorService.getConsultationsDashboard();
    if (dashRes.success && dashRes.data) {
      const merged = [
        ...(Array.isArray(dashRes.data.upcoming) ? dashRes.data.upcoming : []),
        ...(Array.isArray(dashRes.data.completed) ? dashRes.data.completed : [])
      ];
      if (merged.length > 0) {
        this.queue = merged.map(item => this.mapToViewItem(item));
        this.isLoading = false;
        return;
      }
    }

    // Default Figma demo cards from prototype
    this.queue = [
      {
        appointmentId: 101,
        patientName: 'Ramesh Kumar',
        age: 45,
        consultationMode: 'Online',
        appointmentTime: '10:00 AM',
        chiefComplaint: 'Chest pain, shortness of breath',
        localState: 'Active',
        notesDraft: ''
      },
      {
        appointmentId: 102,
        patientName: 'Sunita Devi',
        age: 38,
        consultationMode: 'In-person',
        appointmentTime: '10:15 AM',
        chiefComplaint: 'Follow up for hypertension',
        localState: 'Waiting',
        notesDraft: ''
      }
    ];

    this.isLoading = false;
  }

  private mapToViewItem(item: ConsultationRecord): ConsultationViewItem {
    const statusUpper = (item.status || '').toUpperCase();
    const localState: ConsultationViewItem['localState'] =
      statusUpper === 'COMPLETED' ? 'Completed' : statusUpper === 'ACTIVE' ? 'Active' : 'Waiting';
    return {
      ...item,
      localState,
      notesDraft: item.diagnosisNotes || ''
    };
  }

  isOnlineMode(item: ConsultationViewItem): boolean {
    const mode = (item.consultationMode || item.mode || '').toUpperCase();
    return mode !== 'OFFLINE' && mode !== 'IN-PERSON' && mode !== 'IN_PERSON';
  }

  updateSessionState(item: ConsultationViewItem, nextState: 'Active' | 'Paused' | 'Completed'): void {
    item.localState = nextState;
    const actionLabel = nextState === 'Active' ? 'started' : nextState === 'Paused' ? 'paused' : 'ended';
    const displayName = item.patientName || item.fullName || 'patient';
    this.statusToast = `Consultation session with ${displayName} ${actionLabel}.`;
    setTimeout(() => {
      this.statusToast = '';
    }, 3000);
  }

  openAddPrescription(item: ConsultationViewItem): void {
    this.router.navigate(['/doctor/prescriptions'], {
      queryParams: {
        appointmentId: item.appointmentId || item.id || '',
        patientName: item.patientName || item.fullName || '',
        patientAge: item.age || '',
        patientCode: item.patientCode || (item.patientId ? `PAT-${item.patientId}` : ''),
        diagnosisNotes: item.notesDraft || ''
      }
    });
  }
}
