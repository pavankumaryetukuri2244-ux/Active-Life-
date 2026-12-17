import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { getTabSessionItem } from '../../core/utils/tab-session.util';
import {
  ConsultationRecord,
  PrescriptionMedicineInput
} from '../../core/models/doctor-api.models';

export interface MedicineFormRow {
  medicineName: string;
  dosage: string;
  days: number;
  timing: 'Before food' | 'After food';
  specialInstructions: string;
}

@Component({
  selector: 'app-doctor-prescriptions',
  templateUrl: './doctor-prescriptions.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .dx-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 16px 40px;
      color: #0F172A;
    }

    .dx-hero {
      background: linear-gradient(135deg, #00A36C 0%, #00875A 100%);
      border-radius: 18px;
      padding: 24px 28px;
      color: #FFFFFF;
      margin-bottom: 24px;
      box-shadow: 0 8px 24px rgba(0, 163, 108, 0.2);
    }

    .dx-hero-title {
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 4px 0;
      color: #FFFFFF;
      letter-spacing: -0.2px;
    }

    .dx-hero-sub {
      font-size: 14px;
      opacity: 0.92;
      margin: 0;
      color: #E6F7F0;
    }

    .dx-back-btn {
      background: rgba(255, 255, 255, 0.18);
      border: 1px solid rgba(255, 255, 255, 0.35);
      color: #FFFFFF;
      border-radius: 10px;
      padding: 8px 16px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
      transition: background 0.15s ease;
    }

    .dx-back-btn:hover {
      background: rgba(255, 255, 255, 0.28);
      color: #FFFFFF;
    }

    .dx-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 22px 24px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      margin-bottom: 20px;
    }

    .dx-avatar {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #EFF6FF;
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

    .dx-med-title {
      font-size: 16px;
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
      width: 24px;
      height: 24px;
      border-radius: 6px;
      background: #E6F7F0;
      color: #00A36C;
      font-size: 12px;
      font-weight: 700;
    }

    .dx-field-label {
      font-size: 13px;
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
      padding: 10px 14px;
      font-size: 14px;
      color: #0F172A;
      outline: none;
      transition: all 0.15s ease;
      box-sizing: border-box;
    }

    .dx-input:focus {
      border-color: #00A36C;
      background: #FFFFFF;
      box-shadow: 0 0 0 2px rgba(0, 163, 108, 0.12);
    }

    .dx-input::placeholder {
      color: #94A3B8;
    }

    .dx-timing-btn {
      flex: 1 1 0;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      color: #64748B;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
      text-align: center;
      white-space: nowrap;
    }

    .dx-timing-btn.active {
      background: #D1FAE5;
      border-color: #86EFAC;
      color: #047857;
      font-weight: 700;
    }

    .dx-add-med-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 22px;
      border-radius: 12px;
      border: 1.5px dashed #0284C7;
      background: #F0F9FF;
      color: #0284C7;
      font-size: 14.5px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .dx-add-med-btn:hover {
      background: #E0F2FE;
      border-color: #0369A1;
    }

    .dx-save-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 13px 28px;
      border: none;
      border-radius: 12px;
      background: linear-gradient(135deg, #00A36C 0%, #00875A 100%);
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0, 163, 108, 0.25);
      transition: all 0.15s ease;
    }

    .dx-save-btn:hover:not(:disabled) {
      background: linear-gradient(135deg, #008F5E 0%, #00764E 100%);
      box-shadow: 0 6px 18px rgba(0, 163, 108, 0.35);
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
      border-radius: 6px;
      transition: background 0.15s ease;
    }

    .dx-remove-btn:hover {
      background: #FEE2E2;
    }
  `]
})
export class DoctorPrescriptionsComponent implements OnInit {
  appointmentsQueue: ConsultationRecord[] = [];

  selectedAppointmentId: number | string = '';
  patientName = '';
  patientAge: string | number = '';
  patientCode = '';
  consultationDate = '';

  medicines: MedicineFormRow[] = [
    {
      medicineName: '',
      dosage: '1-0-1',
      days: 5,
      timing: 'After food',
      specialInstructions: ''
    }
  ];

  isLoading = true;
  isSubmitting = false;
  saveNotice = '';
  saveError = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private doctorService: DoctorService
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

    this.loadPrescriptionContext();
  }

  async loadPrescriptionContext(): Promise<void> {
    this.isLoading = true;
    const todayRes = await this.doctorService.getTodayConsultations();

    if (todayRes.success && Array.isArray(todayRes.data) && todayRes.data.length > 0) {
      this.appointmentsQueue = todayRes.data;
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
          this.appointmentsQueue = merged;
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
      dosage: '1-0-1',
      days: 5,
      timing: 'After food',
      specialInstructions: ''
    });
  }

  removeMedicine(index: number): void {
    if (this.medicines.length > 1) {
      this.medicines.splice(index, 1);
    }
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
        ctx.fillText(`Age: ${this.patientAge} | Appt ID: #${this.selectedAppointmentId}`, 30, 145);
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
          ctx.fillText(`   Dosage: ${med.dosage || '-'} | Days: ${med.days || 1} | Timing: ${med.timing}`, 30, y + 20);
          if (med.specialInstructions) {
            ctx.fillStyle = '#047857';
            ctx.fillText(`   Instructions: ${med.specialInstructions}`, 30, y + 38);
            y += 58;
          } else {
            y += 42;
          }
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
    if (!appointmentIdNum) {
      this.saveError = 'Please select or provide a valid appointment ID before saving.';
      return;
    }

    const validMeds = this.medicines.every(
      m => m.medicineName.trim().length > 0 && m.dosage.trim().length > 0 && Number(m.days) >= 1
    );
    if (!validMeds) {
      this.saveError = 'Please fill in Medicine Name, Dosage, and Days (>= 1) for each medicine.';
      return;
    }

    const mappedMedicines: PrescriptionMedicineInput[] = this.medicines.map(m => {
      let freq = 'Twice Daily';
      const dLower = (m.dosage || '').toLowerCase();
      if (dLower === '1-1-1' || dLower.includes('thrice') || dLower.includes('three')) {
        freq = 'Thrice Daily';
      } else if (dLower === '1-0-0' || dLower === '0-1-0' || dLower === '0-0-1' || dLower.includes('once') || dLower.includes('one')) {
        freq = 'Once Daily';
      } else if (dLower.includes('sos') || dLower.includes('needed')) {
        freq = 'As Needed';
      }

      return {
        medicineName: m.medicineName.trim(),
        dosage: m.dosage.trim(),
        days: Math.max(1, Number(m.days) || 1),
        durationDays: Math.max(1, Number(m.days) || 1),
        frequency: freq,
        timing: m.timing,
        specialInstructions: m.specialInstructions ? m.specialInstructions.trim() : undefined,
        instructions: m.specialInstructions ? m.specialInstructions.trim() : undefined
      };
    });

    const digitalSlip = this.generateDigitalPrescriptionDataUrl();

    this.isSubmitting = true;
    const res = await this.doctorService.addPrescription({
      appointmentId: appointmentIdNum,
      medicines: mappedMedicines,
      uploadDocuments: [
        {
          fileName: `prescription-${appointmentIdNum}.png`,
          dataUrl: digitalSlip
        }
      ]
    });
    this.isSubmitting = false;

    if (!res.success) {
      this.saveError = res.message || 'Failed to save prescription.';
      return;
    }

    this.saveNotice = res.message || 'Prescription saved and uploaded successfully.';
  }

  backToQueue(): void {
    this.router.navigate(['/doctor/consult']);
  }
}
