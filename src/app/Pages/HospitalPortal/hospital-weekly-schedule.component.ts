import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DoctorService } from '../../services/doctor.service';
import { WebapiService } from '../../services/webapi.service';
import { DoctorProfileData, SlotConfigInfo } from '../../core/models/doctor-api.models';
import { getTabSessionItem, setTabSessionItem } from '../../core/utils/tab-session.util';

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
  totalSlotsAvailable?: number;
  editing: boolean;
  saving: boolean;
  error: string;
  snapshot?: { open: boolean; sessions: WeeklySessionDraft[] };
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
    .hws-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .hws-doctor-field { flex: 1 1 340px; max-width: 520px; }
    .hws-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .hws-actions .btn { height: 42px; padding: 0 16px; border-radius: 10px; font-size: 13.5px; font-weight: 600; display: inline-flex; align-items: center; justify-content: center; }
    .hws-empty { min-height: 150px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; }
    .hws-day { border: 1px solid #E2E8F0; border-radius: 14px; padding: 18px; background: #FFF; }
    .hws-input { width: 100%; height: 42px; border: 1px solid #CBD5E1; border-radius: 10px; background: #F8FAFC; padding: 0 14px; font-size: 14px; color: #0F172A; }
    .hws-input:focus { outline: 0; border-color: #0284C7; background: #FFF; }
    .hws-select-wrap { position: relative; width: 100%; }
    .hws-select-btn { display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; cursor: pointer; }
    .hws-select-btn span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .hws-select-btn:disabled { cursor: not-allowed; opacity: 0.65; }
    .hws-select-menu { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 1080; background: #FFF; border: 1px solid #CBD5E1; border-radius: 12px; box-shadow: 0 12px 28px rgba(15,23,42,.14); overflow: hidden; }
    .hws-select-menu--up { top: auto; bottom: calc(100% + 4px); }
    .hws-select-search-wrap { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; background: #F8FAFC; }
    .hws-select-search { width: 100%; height: 34px; border: 1px solid #CBD5E1; border-radius: 8px; padding: 0 10px; font-size: 13px; color: #0F172A; background: #FFF; outline: 0; }
    .hws-select-search:focus { border-color: #0284C7; }
    .hws-select-list { max-height: 220px; overflow-y: auto; padding: 4px; }
    .hws-select-option { width: 100%; display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; border: 0; border-radius: 8px; background: transparent; text-align: left; font-size: 13.5px; color: #0F172A; cursor: pointer; }
    .hws-select-option:hover { background: #F1F5F9; }
    .hws-select-option.active { background: #EFF6FF; color: #0284C7; font-weight: 600; }
    .hws-select-empty { padding: 12px; text-align: center; font-size: 13px; color: #64748B; }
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
  days: WeeklyDayDraft[] = WEEK_DAYS.map(item => ({ ...item, open: false, sessions: [], totalSlotsAvailable: 0, editing: false, saving: false, error: '' }));
  hospitals: Array<{ id: number; hospitalName: string }> = [];
  registeredHospitalId = 0;
  registeredHospitalName = '';
  private hospitalProfileLoaded = false;
  offlineAppointments = false;
  scheduleAccessDenied = false;
  isLoadingDoctors = true;
  isLoadingSchedule = false;
  errorMessage = '';
  successMessage = '';

  activeDropdown: string | null = null;
  dropdownSearch: Record<string, string> = {};

  constructor(
    private doctorService: DoctorService,
    private webApiService: WebapiService,
    private elRef: ElementRef
  ) {}

  get doctorPlaceholderLabel(): string {
    if (this.isLoadingDoctors) return 'Loading doctors…';
    const found = this.doctors.find(doctor => String(doctor.id) === String(this.selectedDoctorId));
    return found ? found.fullName : 'Choose a doctor';
  }

  get slotDurationPlaceholderLabel(): string {
    if (this.slotDurationId === '' || this.slotDurationId === null || this.slotDurationId === undefined) {
      return 'Choose duration';
    }
    const found = this.slotDurationOptions.find(opt => Number(opt.id) === Number(this.slotDurationId));
    return found ? found.displayName : 'Choose duration';
  }

  get filteredDoctors(): DoctorProfileData[] {
    const query = (this.dropdownSearch['doctor'] || '').trim().toLowerCase();
    if (!query) return this.doctors;
    return this.doctors.filter(doctor =>
      String(doctor.fullName || '').toLowerCase().includes(query) ||
      String(doctor.id || '').includes(query)
    );
  }

  get filteredSlotDurations(): Array<{ id: number; durationMinutes: number; displayName: string }> {
    const query = (this.dropdownSearch['slotDuration'] || '').trim().toLowerCase();
    if (!query) return this.slotDurationOptions;
    return this.slotDurationOptions.filter(opt =>
      String(opt.displayName || '').toLowerCase().includes(query) ||
      String(opt.durationMinutes || '').includes(query)
    );
  }

  getFilteredHospitals(key: string): Array<{ id: number; hospitalName: string }> {
    const query = (this.dropdownSearch[key] || '').trim().toLowerCase();
    if (!query) return this.hospitals;
    return this.hospitals.filter(hospital =>
      String(hospital.hospitalName || '').toLowerCase().includes(query)
    );
  }

  toggleDropdown(key: string, event: Event, disabled = false): void {
    event.stopPropagation();
    if (disabled) return;
    const isOpening = this.activeDropdown !== key;
    this.activeDropdown = isOpening ? key : null;
    if (isOpening) {
      this.dropdownSearch[key] = '';
    }
  }

  async selectDoctor(doctorId: string | number): Promise<void> {
    this.selectedDoctorId = String(doctorId);
    this.activeDropdown = null;
    this.dropdownSearch['doctor'] = '';
    await this.onDoctorChange();
  }

  selectSlotDuration(durationId: number | ''): void {
    this.slotDurationId = durationId;
    this.activeDropdown = null;
    this.dropdownSearch['slotDuration'] = '';
  }

  selectSessionHospital(session: WeeklySessionDraft, hospitalId: number | null, key: string): void {
    session.hospitalId = hospitalId;
    this.activeDropdown = null;
    this.dropdownSearch[key] = '';
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement | null;
    if (!this.elRef.nativeElement.contains(target) || !target?.closest('.hws-select-wrap')) {
      this.activeDropdown = null;
    }
  }

  get selectedDoctorName(): string {
    return this.doctors.find(doctor => String(doctor.id) === this.selectedDoctorId)?.fullName || 'selected doctor';
  }

  ngOnInit(): void {
    this.ensureRegisteredHospitalInfo();
    this.loadDoctors();
    this.loadSlotDurationOptions();
  }

  async loadDoctors(): Promise<void> {
    this.isLoadingDoctors = true;
    this.errorMessage = '';
    const result = await this.doctorService.getDoctorsList();
    const rawDoctors = result.success && Array.isArray(result.data) ? result.data : [];
    this.doctors = this.doctorService.filterApprovedDoctors(rawDoctors);
    this.isLoadingDoctors = false;
    if (!result.success) {
      this.errorMessage = result.message || 'Could not load hospital doctors.';
      return;
    }
  }

  async onDoctorChange(): Promise<void> {
    this.successMessage = '';
    this.errorMessage = '';
    this.days = WEEK_DAYS.map(item => ({ ...item, open: false, sessions: [], totalSlotsAvailable: 0, editing: false, saving: false, error: '' }));
    this.hospitals = [];
    this.scheduleAccessDenied = false;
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

  private readCachedRegisteredHospital(): void {
    const rawId = Number(getTabSessionItem('hospitalId') || 0);
    if (rawId > 0) this.registeredHospitalId = rawId;
    const rawName = (getTabSessionItem('hospitalName') || '').trim();
    const adminName = (getTabSessionItem('hospitalAdminName') || '').trim();
    if (rawName && rawName !== adminName) {
      this.registeredHospitalName = rawName;
    }

    try {
      const state = JSON.parse(getTabSessionItem('hospitalPortalState') || '{}');
      if (!this.registeredHospitalId && Number(state?.hospitalId) > 0) {
        this.registeredHospitalId = Number(state.hospitalId);
      }
      const stateHospName = (
        state?.hospitalName ||
        state?.hospitalProfile?.hospitalDetails?.name ||
        state?.hospitalProfile?.hospitalDetails?.hospitalName ||
        ''
      ).trim();
      if (!this.registeredHospitalName && stateHospName && stateHospName !== adminName) {
        this.registeredHospitalName = stateHospName;
      }
    } catch {}

    if (this.registeredHospitalId > 0 && !this.registeredHospitalName) {
      try {
        const cached = JSON.parse(localStorage.getItem(`hospital_profile_${this.registeredHospitalId}`) || '{}');
        const name = (cached?.hospitalDetails?.name || cached?.hospitalDetails?.hospitalName || cached?.hospitalName || '').trim();
        if (name && name !== adminName) {
          this.registeredHospitalName = name;
        }
      } catch {}
    }
  }

  private async ensureRegisteredHospitalInfo(): Promise<void> {
    this.readCachedRegisteredHospital();
    if (this.hospitalProfileLoaded || (this.registeredHospitalId > 0 && this.registeredHospitalName)) {
      return;
    }
    this.hospitalProfileLoaded = true;
    try {
      const res: any = await firstValueFrom(this.webApiService.GetHospitalAdminProfile());
      const data = res?.data ?? res;
      const profile = data?.hospitalProfile || data?.hospitalAdminProfile || data?.profile || data?.hospital || data;
      const resolvedId = Number(profile?.hospitalId ?? data?.hospitalId ?? this.registeredHospitalId ?? 0);
      const adminName = (profile?.admin?.name || profile?.admin?.adminName || getTabSessionItem('hospitalAdminName') || '').trim();
      const resolvedName = String(
        profile?.hospitalDetails?.name ||
        profile?.hospitalDetails?.hospitalName ||
        profile?.hospital?.name ||
        profile?.hospital?.hospitalName ||
        profile?.hospitalName ||
        data?.hospitalName ||
        ''
      ).trim();
      if (resolvedId > 0) {
        this.registeredHospitalId = resolvedId;
        setTabSessionItem('hospitalId', String(resolvedId));
      }
      if (resolvedName && resolvedName !== adminName) {
        this.registeredHospitalName = resolvedName;
        setTabSessionItem('hospitalName', resolvedName);
      }
    } catch {
      // ignore if profile endpoint is unavailable; cached values remain in place
    }
  }

  private filterRegisteredHospitalOnly(
    serverHospitals: Array<{ id: number; hospitalName: string }>
  ): Array<{ id: number; hospitalName: string }> {
    const regNameLower = this.registeredHospitalName.trim().toLowerCase();
    const regId = Number(this.registeredHospitalId || 0);

    if (regNameLower) {
      const byName = serverHospitals.filter(h => h.hospitalName.trim().toLowerCase() === regNameLower);
      if (byName.length > 0) return [byName[0]];
    }

    if (regId > 0) {
      const byId = serverHospitals.filter(h => Number(h.id) === regId);
      if (byId.length > 0) {
        return [{
          id: byId[0].id,
          hospitalName: this.registeredHospitalName || byId[0].hospitalName
        }];
      }
      if (this.registeredHospitalName) {
        return [{ id: regId, hospitalName: this.registeredHospitalName }];
      }
    }

    return [];
  }

  async loadSchedule(): Promise<void> {
    const doctorId = Number(this.selectedDoctorId);
    if (!Number.isInteger(doctorId) || doctorId <= 0) return;
    this.isLoadingSchedule = true;
    this.scheduleAccessDenied = false;
    this.errorMessage = '';
    this.successMessage = '';
    const [, result] = await Promise.all([
      this.ensureRegisteredHospitalInfo(),
      this.doctorService.getWeeklySchedule(doctorId)
    ]);
    this.isLoadingSchedule = false;
    if (!result.success || !result.data) {
      this.errorMessage = result.message || 'Could not load the weekly schedule.';
      if (result.status === 403 || /weekly schedule access/i.test(this.errorMessage)) {
        this.scheduleAccessDenied = true;
      }
      return;
    }

    const response: any = result.data;
    this.offlineAppointments = Boolean(response.offlineAppointments);
    const serverHospitals: Array<{ id: number; hospitalName: string }> = Array.isArray(response.hospitals)
      ? response.hospitals.map((hospital: any) => ({
          id: Number(hospital.id),
          hospitalName: String(hospital.hospitalName || hospital.name || `Hospital #${hospital.id}`).trim()
        })).filter((hospital: { id: number; hospitalName: string }) => hospital.id > 0)
      : [];
    this.hospitals = this.filterRegisteredHospitalOnly(serverHospitals);
    const allowedHospitalIds = new Set(this.hospitals.map(h => Number(h.id)));

    const serverDays = new Map<string, any>();
    (Array.isArray(response.days) ? response.days : []).forEach((day: any) => {
      serverDays.set(String(day?.day || '').toUpperCase(), day);
    });
    this.days = WEEK_DAYS.map(definition => {
      const day: any = serverDays.get(definition.day) || {};
      const sessions = Array.isArray(day.sessions) ? day.sessions.slice(0, 3).map((session: any) => {
        const parsedHospitalId = session.hospitalId != null ? Number(session.hospitalId) : null;
        return {
          startTime: this.formatTime(session.startTime),
          endTime: this.formatTime(session.endTime),
          hospitalId: parsedHospitalId && allowedHospitalIds.has(parsedHospitalId) ? parsedHospitalId : null
        };
      }) : [];
      return {
        ...definition,
        open: Boolean(day.open),
        sessions,
        totalSlotsAvailable: Number(day.totalSlotsAvailable ?? 0),
        editing: false,
        saving: false,
        error: ''
      };
    });
  }

  private defaultHospitalId(): number | null {
    return this.hospitals.length === 1 ? this.hospitals[0].id : null;
  }

  startEditDay(day: WeeklyDayDraft): void {
    day.error = '';
    day.snapshot = {
      open: day.open,
      sessions: day.sessions.map(s => ({ ...s }))
    };
    if (day.open && day.sessions.length === 0) {
      day.sessions.push({ startTime: '', endTime: '', hospitalId: this.defaultHospitalId() });
    }
    day.editing = true;
  }

  cancelEditDay(day: WeeklyDayDraft): void {
    if (day.snapshot) {
      day.open = day.snapshot.open;
      day.sessions = day.snapshot.sessions.map(s => ({ ...s }));
    }
    day.snapshot = undefined;
    day.error = '';
    day.editing = false;
  }

  onDayOpenToggle(day: WeeklyDayDraft): void {
    day.error = '';
    if (day.open && day.sessions.length === 0) {
      day.sessions.push({ startTime: '', endTime: '', hospitalId: this.defaultHospitalId() });
    }
  }

  getHospitalNameById(hospitalId: number | null | undefined): string {
    if (!hospitalId) return '';
    return this.hospitals.find(h => Number(h.id) === Number(hospitalId))?.hospitalName || '';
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
    day.sessions.push({ startTime: '', endTime: '', hospitalId: this.defaultHospitalId() });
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
      if (this.offlineAppointments) {
        const missingHospital = day.sessions.some(session => !session.hospitalId || Number(session.hospitalId) <= 0);
        if (missingHospital) {
          day.error = 'Please select a hospital for each session.';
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
    day.editing = false;
    day.snapshot = undefined;
    const savedMsg = result.message || `${day.label} schedule updated successfully.`;
    await this.loadSchedule();
    this.successMessage = savedMsg;
  }

  private toMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }
}
