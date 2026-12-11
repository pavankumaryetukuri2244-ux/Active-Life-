import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DoctorService } from '../../services/doctor.service';
import { DoctorProfileData, SlotConfigInfo } from '../../core/models/doctor-api.models';

interface WeeklySessionDraft {
  startTime: string;
  endTime: string;
  hospitalId: number | null;
}

interface WeeklyDayDraft {
  day: string;
  label: string;
  open: boolean;
  sessions: WeeklySessionDraft[];
  saving: boolean;
  error: string;
}

const WEEK_DAYS = [
  { day: 'MONDAY', label: 'Monday' },
  { day: 'TUESDAY', label: 'Tuesday' },
  { day: 'WEDNESDAY', label: 'Wednesday' },
  { day: 'THURSDAY', label: 'Thursday' },
  { day: 'FRIDAY', label: 'Friday' },
  { day: 'SATURDAY', label: 'Saturday' },
  { day: 'SUNDAY', label: 'Sunday' }
];

@Component({
  selector: 'app-hospital-weekly-schedule',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hospital-weekly-schedule.component.html',
  styles: [`
    .hws-page { color: #0F172A; }
    .hws-card { background: #FFF; border: 1px solid #E2E8F0; border-radius: 16px; padding: 20px 22px; box-shadow: 0 2px 10px rgba(15,23,42,.04); }
    .hws-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 24px; }
    .hws-doctor-field { flex: 1 1 420px; max-width: 640px; }
    .hws-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .hws-empty { min-height: 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .hws-day { border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px; background: #FFF; }
    .hws-input { width: 100%; border: 1px solid #CBD5E1; border-radius: 9px; background: #F8FAFC; padding: 8px 10px; color: #0F172A; }
    .hws-input:focus { outline: 0; border-color: #0284C7; background: #FFF; }
    @media (max-width: 575px) { .hws-card { padding: 16px; } .hws-actions { width: 100%; } .hws-actions button { flex: 1 1 auto; } }
  `]
})
export class HospitalWeeklyScheduleComponent implements OnInit {
  doctors: DoctorProfileData[] = [];
  slotDurationOptions: Array<{ id: number; durationMinutes: number; displayName: string }> = [];
  selectedDoctorId = '';
  slotDurationId: number | '' = '';
  consultationFee: number | null = null;
  isSlotConfigured = false;
  isLoadingSlotConfig = false;
  isSavingSlotConfig = false;
  slotConfigError = '';
  slotConfigMessage = '';
  slotDurationLoadError = '';
  days: WeeklyDayDraft[] = WEEK_DAYS.map(item => ({ ...item, open: false, sessions: [], saving: false, error: '' }));
  hospitals: Array<{ id: number; hospitalName: string }> = [];
  offlineAppointments = false;
  isLoadingDoctors = true;
  isLoadingSchedule = false;
  errorMessage = '';
  successMessage = '';

  constructor(private doctorService: DoctorService) {}

  get selectedDoctorName(): string {
    return this.doctors.find(doctor => String(doctor.id) === this.selectedDoctorId)?.fullName || 'selected doctor';
  }

  ngOnInit(): void {
    this.loadDoctors();
    this.loadSlotDurationOptions();
  }

  async loadDoctors(): Promise<void> {
    this.isLoadingDoctors = true;
    this.errorMessage = '';
    const result = await this.doctorService.getDoctorsList();
    this.doctors = result.success && Array.isArray(result.data) ? result.data : [];
    this.isLoadingDoctors = false;
    if (!result.success) {
      this.errorMessage = result.message || 'Could not load hospital doctors.';
      return;
    }
    if (this.doctors.length === 1) {
      this.selectedDoctorId = String(this.doctors[0].id);
      await Promise.all([this.loadSchedule(), this.loadSlotConfiguration()]);
    }
  }

  async onDoctorChange(): Promise<void> {
    this.successMessage = '';
    this.errorMessage = '';
    this.days = WEEK_DAYS.map(item => ({ ...item, open: false, sessions: [], saving: false, error: '' }));
    this.hospitals = [];
    this.slotDurationId = '';
    this.consultationFee = null;
    this.isSlotConfigured = false;
    this.slotConfigError = '';
    this.slotConfigMessage = '';
    if (this.selectedDoctorId) await Promise.all([this.loadSchedule(), this.loadSlotConfiguration()]);
  }

  async loadSlotDurationOptions(): Promise<void> {
    this.slotDurationLoadError = '';
    const result = await this.doctorService.getSlotDurationOptions();
    this.slotDurationOptions = result.success && Array.isArray(result.data) ? result.data : [];
    if (!result.success || this.slotDurationOptions.length === 0) {
      this.slotDurationLoadError = result.message || 'Slot durations could not be loaded from master data.';
    }
  }

  async loadSlotConfiguration(): Promise<void> {
    const doctorId = Number(this.selectedDoctorId);
    if (!Number.isInteger(doctorId) || doctorId <= 0) return;
    this.isLoadingSlotConfig = true;
    this.slotConfigError = '';
    this.slotConfigMessage = '';
    const result = await this.doctorService.getSlotConfiguration(doctorId);
    this.isLoadingSlotConfig = false;
    if (!result.success || !result.data) {
      this.isSlotConfigured = false;
      this.slotDurationId = '';
      this.consultationFee = null;
      this.slotConfigError = result.message || 'Could not load this doctor’s slot configuration.';
      return;
    }

    const config = result.data as SlotConfigInfo & { slotDurationId?: number; fee?: number };
    const durationId = Number(config.slotDuration?.id ?? config.slotDurationId ?? 0);
    this.slotDurationId = durationId > 0 ? durationId : '';
    this.consultationFee = config.consultationFee ?? config.fee ?? null;
    this.isSlotConfigured = Boolean(config.isConfigured ?? (durationId > 0 && this.consultationFee != null));
  }

  async saveSlotConfiguration(): Promise<void> {
    const doctorId = Number(this.selectedDoctorId);
    const durationId = Number(this.slotDurationId);
    const fee = Number(this.consultationFee);
    this.slotConfigError = '';
    this.slotConfigMessage = '';

    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      this.slotConfigError = 'Select a hospital doctor first.';
      return;
    }
    if (!this.slotDurationOptions.some(option => option.id === durationId)) {
      this.slotConfigError = 'Choose a slot duration from the available master data.';
      return;
    }
    if (!Number.isFinite(fee) || fee < 0) {
      this.slotConfigError = 'Consultation fee must be 0 or greater.';
      return;
    }

    this.isSavingSlotConfig = true;
    const result = await this.doctorService.updateSlotConfiguration(durationId, fee, doctorId);
    this.isSavingSlotConfig = false;
    if (!result.success) {
      this.slotConfigError = result.message || 'Could not save slot configuration.';
      return;
    }

    await this.loadSlotConfiguration();
    if (!this.slotConfigError) {
      this.slotConfigMessage = result.message || 'Slot configuration saved.';
      this.isSlotConfigured = true;
    }
  }

  async loadSchedule(): Promise<void> {
    const doctorId = Number(this.selectedDoctorId);
    if (!Number.isInteger(doctorId) || doctorId <= 0) return;
    this.isLoadingSchedule = true;
    this.errorMessage = '';
    this.successMessage = '';
    const result = await this.doctorService.getWeeklySchedule(doctorId);
    this.isLoadingSchedule = false;
    if (!result.success || !result.data) {
      this.errorMessage = result.message || 'Could not load the weekly schedule.';
      return;
    }

    const response: any = result.data;
    this.offlineAppointments = Boolean(response.offlineAppointments);
    this.hospitals = Array.isArray(response.hospitals)
      ? response.hospitals.map((hospital: any) => ({
          id: Number(hospital.id),
          hospitalName: String(hospital.hospitalName || hospital.name || `Hospital #${hospital.id}`)
        })).filter((hospital: any) => hospital.id > 0)
      : [];
    const serverDays = new Map<string, any>();
    (Array.isArray(response.days) ? response.days : []).forEach((day: any) => {
      serverDays.set(String(day?.day || '').toUpperCase(), day);
    });
    this.days = WEEK_DAYS.map(definition => {
      const day: any = serverDays.get(definition.day) || {};
      const sessions = Array.isArray(day.sessions) ? day.sessions.slice(0, 3).map((session: any) => ({
        startTime: this.formatTime(session.startTime),
        endTime: this.formatTime(session.endTime),
        hospitalId: session.hospitalId != null ? Number(session.hospitalId) : null
      })) : [];
      return { ...definition, open: Boolean(day.open), sessions, saving: false, error: '' };
    });
  }

  private formatTime(value: any): string {
    if (typeof value === 'string') return value.slice(0, 5);
    if (value && typeof value === 'object') {
      return `${String(value.hour ?? 0).padStart(2, '0')}:${String(value.minute ?? 0).padStart(2, '0')}`;
    }
    return '';
  }

  addSession(day: WeeklyDayDraft): void {
    day.error = '';
    if (day.sessions.length >= 3) {
      day.error = 'A day can have no more than three sessions.';
      return;
    }
    day.open = true;
    day.sessions.push({ startTime: '', endTime: '', hospitalId: null });
  }

  removeSession(day: WeeklyDayDraft, index: number): void {
    day.sessions.splice(index, 1);
    day.error = '';
  }

  async saveDay(day: WeeklyDayDraft): Promise<void> {
    day.error = '';
    this.errorMessage = '';
    this.successMessage = '';
    const doctorId = Number(this.selectedDoctorId);
    if (!Number.isInteger(doctorId) || doctorId <= 0) {
      day.error = 'Select a hospital doctor first.';
      return;
    }

    if (day.open) {
      if (day.sessions.length < 1 || day.sessions.length > 3) {
        day.error = 'An open day needs one to three sessions.';
        return;
      }
      const invalid = day.sessions.some(session =>
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(session.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(session.endTime) ||
        this.toMinutes(session.endTime) <= this.toMinutes(session.startTime)
      );
      if (invalid) {
        day.error = 'Enter valid 24-hour times and make each end time later than its start.';
        return;
      }
      const sorted = [...day.sessions].sort((a, b) => this.toMinutes(a.startTime) - this.toMinutes(b.startTime));
      for (let index = 1; index < sorted.length; index++) {
        if (this.toMinutes(sorted[index].startTime) < this.toMinutes(sorted[index - 1].endTime)) {
          day.error = 'Sessions on the same day cannot overlap.';
          return;
        }
      }
    }

    const previousSessions = day.sessions;
    const payloadSessions = day.open ? day.sessions.map(session => {
      const payload: any = { startTime: session.startTime, endTime: session.endTime };
      if (this.offlineAppointments && session.hospitalId) payload.hospitalId = Number(session.hospitalId);
      return payload;
    }) : [];
    day.saving = true;
    const result = await this.doctorService.updateDaySchedule(day.day, day.open, payloadSessions, doctorId);
    day.saving = false;
    if (!result.success) {
      day.sessions = previousSessions;
      day.error = result.message || `Could not update ${day.label}.`;
      this.errorMessage = day.error;
      return;
    }
    this.successMessage = result.message || `${day.label} schedule updated.`;
  }

  private toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }
}
