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
      max-width: 1200px;
      margin: 0 auto;
      padding: 4px 16px 40px;
      color: #0F172A;
    }

    .dc-hero {
      background: #0284C7;
      border-radius: 16px;
      padding: 20px 24px;
      color: #FFFFFF;
      margin-bottom: 24px;
      box-shadow: 0 4px 14px rgba(2, 132, 199, 0.18);
    }

    .dc-hero-title {
      font-size: 22px;
      font-weight: 700;
      margin: 0 0 4px 0;
      color: #FFFFFF;
      letter-spacing: -0.2px;
      line-height: 1.25;
    }

    .dc-hero-sub {
      font-size: 13.5px;
      opacity: 0.92;
      margin: 0;
      color: #E0F2FE;
      line-height: 1.3;
    }

    .dc-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 18px 20px 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* Inner Patient Box matching Figma */
    .dc-patient-box {
      background: #F0F9FF;
      border: 1px solid #E0F2FE;
      border-radius: 14px;
      padding: 14px 16px;
      margin-bottom: 16px;
    }

    .dc-avatar {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #DBEAFE;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .dc-patient-name {
      font-size: 16px;
      font-weight: 700;
      color: #0F172A;
      margin: 0 0 2px 0;
      line-height: 1.3;
    }

    .dc-patient-sub {
      font-size: 13px;
      color: #64748B;
      margin: 0;
      line-height: 1.3;
    }

    .dc-mode-badge {
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
      line-height: 1.4;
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
      margin-top: 12px;
      padding-top: 10px;
      border-top: 1px solid rgba(224, 242, 254, 0.85);
      font-size: 13px;
      color: #64748B;
      line-height: 1.4;
    }

    .dc-complaint-text {
      color: #1E293B;
      font-weight: 600;
    }

    /* Notes Area */
    .dc-notes-section {
      margin-bottom: 16px;
      flex-grow: 1;
    }

    .dc-label {
      font-size: 13px;
      font-weight: 600;
      color: #0F172A;
      margin-bottom: 8px;
      display: block;
    }

    .dc-notes-area {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 12px;
      padding: 12px 14px;
      font-size: 13.5px;
      color: #0F172A;
      resize: none;
      min-height: 88px;
      outline: none;
      transition: border-color 0.15s ease;
      box-sizing: border-box;
      font-family: inherit;
    }

    .dc-notes-area:focus {
      border-color: #0284C7;
      background: #FFFFFF;
      box-shadow: 0 0 0 2px rgba(2, 132, 199, 0.12);
    }

    .dc-notes-area::placeholder {
      color: #94A3B8;
    }

    /* Action Buttons */
    .dc-actions-wrapper {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: auto;
    }

    .dc-btn-rx {
      width: 100%;
      height: 44px;
      border: none;
      border-radius: 12px;
      background: #D1FAE5;
      color: #047857;
      padding: 0 16px;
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
      height: 42px;
      border: none;
      border-radius: 12px;
      padding: 0 12px;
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
