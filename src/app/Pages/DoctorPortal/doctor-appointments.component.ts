import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DoctorService } from '../../services/doctor.service';
import { getTabSessionItem } from '../../core/utils/tab-session.util';
import {
  BlockDateEntry,
  DoctorProfileData,
  MasterDataResponse,
  ScheduleSession,
  ScheduleTimeObject
} from '../../core/models/doctor-api.models';

export interface WeeklySessionForm {
  startTime: string;
  endTime: string;
  consultationMode?: string;
  hospitalId?: number | null;
  hospitalName?: string;
  hospitalNames?: string[];
}

export interface WeekdayScheduleRow {
  day: string;
  label: string;
  open: boolean;
  sessions: WeeklySessionForm[];
  addingSession?: boolean;
  editingSessionIndex?: number;
  draftStart?: string;
  draftEnd?: string;
  draftHospitalName?: string;
  draftHospitalNames?: string[];
  hospitalDropdownOpen?: boolean;
  saving?: boolean;
  errorMsg?: string;
}

const WEEK_DAYS: Array<{ day: string; label: string }> = [
  { day: 'MONDAY', label: 'Monday' },
  { day: 'TUESDAY', label: 'Tuesday' },
  { day: 'WEDNESDAY', label: 'Wednesday' },
  { day: 'THURSDAY', label: 'Thursday' },
  { day: 'FRIDAY', label: 'Friday' },
  { day: 'SATURDAY', label: 'Saturday' },
  { day: 'SUNDAY', label: 'Sunday' }
];

@Component({
  selector: 'app-doctor-appointments',
  templateUrl: './doctor-appointments.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styles: [`
    .da-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1120px;
      margin: 0 auto;
      color: #0F172A;
    }

    .da-title {
      font-size: 24px;
      font-weight: 700;
      color: #0F172A;
      margin: 0 0 16px 0;
    }

    .da-tabs {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      border-bottom: 1px solid #E2E8F0;
      margin-bottom: 24px;
      gap: 6px;
    }

    .da-tab-btn {
      padding: 12px 22px;
      border: none;
      background: transparent;
      font-size: 14.5px;
      font-weight: 600;
      color: #64748B;
      cursor: pointer;
      border-bottom: 2.5px solid transparent;
      margin-bottom: -1px;
    }

    .da-tab-btn.active {
      color: #00A8E8;
      border-bottom-color: #00A8E8;
    }

    .da-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px 26px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      margin-bottom: 20px;
    }

    .da-field-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #64748B;
      margin-bottom: 6px;
      display: block;
    }

    .da-input {
      width: 100%;
      border: 1px solid #E2E8F0;
      background: #F4F6F9;
      border-radius: 12px;
      padding: 11px 14px;
      font-size: 14px;
      color: #0F172A;
      outline: none;
    }

    .da-input:focus {
      border-color: #00A8E8;
      background: #FFFFFF;
    }

    .da-cyan-btn {
      width: 100%;
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #00A8E8 0%, #0092CD 100%);
      color: #FFFFFF;
      padding: 13px 20px;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(0, 168, 232, 0.25);
    }

    .da-cyan-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .da-today-warning {
      background: #FFFBEB;
      border: 1px solid #FEF3C7;
      border-radius: 12px;
      padding: 10px 14px;
      display: flex;
      align-items: center;
      gap: 10px;
      color: #92400E;
      font-size: 13px;
      font-weight: 500;
      margin-bottom: 16px;
    }

    .da-pending-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 20px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      margin-top: 20px;
    }

    .da-pending-item {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 14px 16px;
      margin-bottom: 12px;
      transition: all 0.2s ease;
    }

    .da-pending-item:hover {
      border-color: #CBD5E1;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
    }

    .da-badge-leave {
      background: #FFF7ED;
      color: #EA580C;
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-block;
    }

    .da-badge-today {
      background: #FEF3C7;
      color: #D97706;
      font-size: 11.5px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-block;
    }

    .da-badge-count {
      background: #FFF7ED;
      color: #EA580C;
      font-size: 12px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid #FFEDD5;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .da-btn-remove-circle {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #FEE2E2;
      color: #EF4444;
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 12px;
      font-weight: 700;
      transition: all 0.15s ease;
      flex-shrink: 0;
    }

    .da-btn-remove-circle:hover {
      background: #FCA5A5;
      color: #B91C1C;
    }

    .da-orange-btn {
      width: 100%;
      border: none;
      border-radius: 12px;
      background: linear-gradient(135deg, #F97316 0%, #EA580C 100%);
      color: #FFFFFF;
      padding: 14px 20px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(234, 88, 12, 0.3);
      transition: all 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }

    .da-orange-btn:hover {
      background: linear-gradient(135deg, #EA580C 0%, #C2410C 100%);
      box-shadow: 0 6px 18px rgba(234, 88, 12, 0.4);
    }

    .da-orange-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
      box-shadow: none;
    }

    .da-schedule-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      overflow: visible;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .da-access-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      margin-bottom: 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }

    .da-access-pill {
      font-size: 12px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      border: 1px solid #CBD5E1;
      color: #64748B;
      background: #F8FAFC;
    }

    .da-access-pill.on {
      border-color: #A7F3D0;
      color: #059669;
      background: #ECFDF5;
    }

    .da-switch-btn {
      position: relative;
      width: 50px;
      height: 28px;
      border-radius: 999px;
      border: none;
      background: #CBD5E1;
      padding: 0;
      cursor: pointer;
      transition: background-color 0.2s ease;
      flex-shrink: 0;
    }

    .da-switch-btn.on {
      background: #10B981;
    }

    .da-switch-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .da-switch-knob {
      position: absolute;
      top: 3px;
      left: 3px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #FFFFFF;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);
      transition: transform 0.2s ease;
    }

    .da-switch-btn.on .da-switch-knob {
      transform: translateX(22px);
    }

    .da-schedule-banner {
      background: linear-gradient(135deg, #00A8E8 0%, #0095D6 100%);
      color: #FFFFFF;
      padding: 18px 24px;
      font-size: 17px;
      font-weight: 700;
      border-radius: 18px 18px 0 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .da-hosp-multiselect {
      position: relative;
      min-width: 195px;
      max-width: 250px;
    }

    .da-hosp-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      height: 31px;
      padding: 4px 10px;
      font-size: 0.875rem;
      color: #212529;
      background-color: #FFFFFF;
      border: 1px solid #DEE2E6;
      border-radius: 0.25rem;
      cursor: pointer;
      user-select: none;
    }

    .da-hosp-trigger:hover {
      border-color: #86B7FE;
    }

    .da-hosp-menu {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      min-width: 240px;
      max-width: 320px;
      max-height: 220px;
      overflow-y: auto;
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 10px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.14);
      padding: 6px 0;
      z-index: 1050;
    }

    .da-hosp-opt {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 7px 12px;
      font-size: 13px;
      color: #1E293B;
      cursor: pointer;
    }

    .da-hosp-opt:hover {
      background: #F0F9FF;
      color: #0284C7;
    }

    .da-day-row {
      padding: 18px 24px;
      border-bottom: 1px solid #F1F5F9;
    }

    .da-day-row:last-child { border-bottom: none; }

    .da-day-pill {
      padding: 5px 14px;
      border-radius: 999px;
      border: none;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }

    .da-day-open { background: #DCFCE7; color: #15803D; }
    .da-day-closed { background: #FEE2E2; color: #DC2626; }

    .da-session-line {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
      color: #64748B;
      margin-top: 6px;
    }

    .da-mode-switch {
      display: inline-flex;
      background: #F1F5F9;
      border-radius: 10px;
      padding: 3px;
      gap: 2px;
    }

    .da-mode-opt {
      border: none;
      background: transparent;
      border-radius: 8px;
      padding: 6px 14px;
      font-size: 13px;
      font-weight: 600;
      color: #475569;
      cursor: pointer;
    }

    .da-mode-opt.active {
      background: #0099D6;
      color: #FFFFFF;
    }

    .da-empty-block {
      text-align: center;
      padding: 40px 20px;
      color: #94A3B8;
    }
  `]
})
export class DoctorAppointmentsComponent implements OnInit {
  activeTab: 'profile' | 'schedule' | 'blocks' = 'schedule';
  isLoading = true;
  masterData: MasterDataResponse | null = null;
  loadedProfile: DoctorProfileData | null = null;

  // Tab 1: Profile
  doctorId = '';
  doctorName = '';
  specialization = '';
  specializationId: number | string = '';
  hospitalClinic = '';
  isEditingProfile = false;
  private profileBackup: { doctorName: string; specialization: string; specializationId: number | string; hospitalClinic: string } | null = null;
  profileSaving = false;
  profileSavedMsg = '';
  profileErrorMsg = '';

  // Tab 2: Slot Configuration
  slotDurationId: number | string = '';
  consultationFee: number | null = null;
  slotSaving = false;
  slotSuccessMsg = '';
  slotErrorMsg = '';

  // Tab 3: Weekly Schedule
  weeklySchedule: WeekdayScheduleRow[] = WEEK_DAYS.map(w => ({
    day: w.day,
    label: w.label,
    open: false,
    sessions: []
  }));
  scheduleErrorMsg = '';
  scheduleSavedMsg = '';
  allowAdminWeeklySchedule = false;
  togglingAdminAccess = false;
  availableHospitalList: string[] = [];
  profileHospitalIdMap: Record<string, number> = {};
  scheduleHospitalsFromApi: any[] = [];

  // Tab 4: Block Dates
  blockMode: 'SINGLE' | 'RANGE' = 'SINGLE';
  blockStartDate = '';
  blockEndDate = '';
  blockReason = 'Leave';
  blockNote = '';
  blockSaving = false;
  blockError = '';
  blockSuccessMsg = '';
  blockedDates: BlockDateEntry[] = [];
  pendingBlocks: Array<{
    id: string;
    type: 'SINGLE' | 'RANGE';
    startDate: string;
    endDate?: string;
    formattedDateStr: string;
    reason: string;
    note?: string;
    isToday: boolean;
    activeAppointmentsCount: number;
  }> = [];

  constructor(
    private doctorService: DoctorService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.updateAvailableHospitalList();
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'profile' || params['tab'] === 'blocks' || params['tab'] === 'schedule') {
        this.activeTab = params['tab'];
      }
    });
    this.loadAllAppointmentData();
  }

  async toggleAdminWeeklyScheduleAccess(): Promise<void> {
    if (this.togglingAdminAccess) return;
    const nextState = !this.allowAdminWeeklySchedule;
    this.togglingAdminAccess = true;
    this.scheduleErrorMsg = '';
    this.scheduleSavedMsg = '';

    const res = await this.doctorService.updateAdminWeeklyScheduleAccess(nextState);
    this.togglingAdminAccess = false;

    if (!res.success) {
      this.scheduleErrorMsg = res.message || 'Could not update Hospital Admin Access.';
      return;
    }

    this.allowAdminWeeklySchedule = typeof res.data?.allowAdminWeeklySchedule === 'boolean'
      ? res.data.allowAdminWeeklySchedule
      : nextState;
    this.scheduleSavedMsg = res.message || (
      this.allowAdminWeeklySchedule
        ? 'Hospital Admin Access enabled.'
        : 'Hospital Admin Access disabled.'
    );
  }

  async loadAllAppointmentData(): Promise<void> {
    this.isLoading = true;

    const [masterRes, profileRes, slotRes, scheduleRes, blocksRes] = await Promise.all([
      this.doctorService.getAllMasterData(),
      this.doctorService.getProfile(),
      this.doctorService.getSlotConfiguration(),
      this.doctorService.getWeeklySchedule(),
      this.doctorService.getBlockDates()
    ]);

    if (masterRes.success && masterRes.data) {
      this.masterData = masterRes.data;
    }

    if (profileRes.success && profileRes.data) {
      const cleanMobile = (getTabSessionItem('doctorMobile') || '').replace(/\D/g, '');
      const localApproval =
        localStorage.getItem(`doctor_approved_${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_91${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_+91${cleanMobile}`) ||
        localStorage.getItem(`doctor_approved_${profileRes.data.id}`);

      const regStatus = (profileRes.data.registrationStatus || '').toUpperCase();
      const isApproved = regStatus === 'APPROVED' || Boolean(profileRes.data.isProfileVerified) || localApproval === 'APPROVED';

      this.loadedProfile = profileRes.data;
      this.doctorId = profileRes.data.id != null ? String(profileRes.data.id) : '';
      this.doctorName = profileRes.data.fullName || '';
      const rawSpec = profileRes.data.specialization as any;
      const specObjName = (rawSpec && typeof rawSpec === 'object') ? (rawSpec.categoryName || rawSpec.name || '') : '';
      this.specialization = profileRes.data.specializationName || specObjName || (typeof rawSpec === 'string' ? rawSpec : '') || '';
      const rawSpecId = profileRes.data.specializationId ?? (rawSpec && typeof rawSpec === 'object' ? rawSpec.id : null);
      if (rawSpecId != null) {
        this.specializationId = Number(rawSpecId);
      } else if (this.specialization && this.masterData?.specializations?.length) {
        const matched = this.masterData.specializations.find(
          s => s.categoryName.toLowerCase() === this.specialization.toLowerCase()
        );
        this.specializationId = matched ? matched.id : '';
      }
      this.hospitalClinic = profileRes.data.hospitalName || '';
      if (typeof profileRes.data.allowAdminWeeklySchedule === 'boolean') {
        this.allowAdminWeeklySchedule = profileRes.data.allowAdminWeeklySchedule;
      }
      this.updateAvailableHospitalList();
    } else if (profileRes.message) {
      this.profileErrorMsg = profileRes.message;
    }

    if (slotRes.success && slotRes.data) {
      const rawSlot = slotRes.data as any;
      const parsedDurId = rawSlot.slotDuration?.id ?? rawSlot.slotDurationId ?? rawSlot.slotDurationMinutesId;
      const parsedFee = rawSlot.consultationFee ?? rawSlot.fee ?? rawSlot.consultationFees;

      if (parsedDurId && Number(parsedDurId) > 0) {
        this.slotDurationId = Number(parsedDurId);
      } else {
        const saved = localStorage.getItem('doctor_slot_config');
        const parsed = saved ? JSON.parse(saved) : null;
        this.slotDurationId = parsed?.slotDurationId ? Number(parsed.slotDurationId) : 2;
      }

      if (parsedFee != null && Number(parsedFee) > 0) {
        this.consultationFee = Number(parsedFee);
      } else {
        const saved = localStorage.getItem('doctor_slot_config');
        const parsed = saved ? JSON.parse(saved) : null;
        this.consultationFee = parsed?.consultationFee != null && Number(parsed.consultationFee) > 0 ? Number(parsed.consultationFee) : 700;
      }
    } else {
      const saved = localStorage.getItem('doctor_slot_config');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          this.slotDurationId = parsed.slotDurationId ? Number(parsed.slotDurationId) : 2;
          this.consultationFee = parsed.consultationFee != null ? Number(parsed.consultationFee) : 700;
        } catch (_) {
          this.slotDurationId = 2;
          this.consultationFee = 700;
        }
      } else {
        this.slotDurationId = 2;
        this.consultationFee = 700;
      }
    }

    if (scheduleRes.success && scheduleRes.data) {
      const schedAny = scheduleRes.data as any;
      if (typeof schedAny?.allowAdminWeeklySchedule === 'boolean') {
        this.allowAdminWeeklySchedule = schedAny.allowAdminWeeklySchedule;
      } else if (typeof profileRes.data?.allowAdminWeeklySchedule === 'boolean') {
        this.allowAdminWeeklySchedule = profileRes.data.allowAdminWeeklySchedule;
      }
      if (scheduleRes.data.days) {
        this.scheduleHospitalsFromApi = Array.isArray(schedAny?.hospitals) ? schedAny.hospitals : [];
        this.updateAvailableHospitalList();
        this.applyWeeklyScheduleResponse(scheduleRes.data.days);
      }
    } else if (scheduleRes.message) {
      this.scheduleErrorMsg = scheduleRes.message;
    }

    if (blocksRes.success && Array.isArray(blocksRes.data)) {
      this.blockedDates = this.filterDismissedBlocks(blocksRes.data);
    } else if (blocksRes.message) {
      this.blockError = blocksRes.message;
    }

    this.isLoading = false;
  }

  private formatScheduleTime(timeVal: ScheduleTimeObject | string): string {
    if (!timeVal) return '00:00';
    if (typeof timeVal === 'string') {
      return timeVal.slice(0, 5);
    }
    const hh = String(timeVal.hour ?? 0).padStart(2, '0');
    const mm = String(timeVal.minute ?? 0).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  public isHospitalOnProfile(name: string): boolean {
    if (!name) return false;
    const clean = name.trim().toLowerCase();
    return this.availableHospitalList.some(h => h.trim().toLowerCase() === clean);
  }

  private addHospitalNamesToSet(set: Set<string>, raw: any): void {
    if (!raw) return;
    if (Array.isArray(raw)) {
      raw.forEach(item => {
        if (typeof item === 'string') {
          this.addHospitalNamesToSet(set, item);
        } else if (item && typeof item === 'object') {
          const name = (item.hospitalName || item.clinicName || item.name || '').trim();
          if (name) {
            set.add(name);
            if (item.id && Number(item.id) > 0) {
              this.profileHospitalIdMap[name.toLowerCase()] = Number(item.id);
            }
          }
        }
      });
    } else if (typeof raw === 'string') {
      raw.split(',').forEach(part => {
        const clean = part.trim();
        if (clean) set.add(clean);
      });
    }
  }

  public updateAvailableHospitalList(): void {
    const listSet = new Set<string>();
    this.profileHospitalIdMap = {};

    this.addHospitalNamesToSet(listSet, this.hospitalClinic);
    this.addHospitalNamesToSet(listSet, this.loadedProfile?.hospitalName);

    const profileAny = this.loadedProfile as any;
    this.addHospitalNamesToSet(listSet, profileAny?.hospitals);
    this.addHospitalNamesToSet(listSet, profileAny?.affiliatedHospitals);
    this.addHospitalNamesToSet(listSet, profileAny?.selectedHospitals);
    this.addHospitalNamesToSet(listSet, this.scheduleHospitalsFromApi);

    const cleanMobile = (getTabSessionItem('doctorMobile') || '').replace(/\D/g, '');
    const localProfileRaw = localStorage.getItem(`doctor_profile_${cleanMobile}`);
    if (localProfileRaw) {
      try {
        const parsed = JSON.parse(localProfileRaw);
        this.addHospitalNamesToSet(listSet, parsed.hospitalName);
        this.addHospitalNamesToSet(listSet, parsed.affiliatedHospitals);
        this.addHospitalNamesToSet(listSet, parsed.selectedHospitals);
      } catch (_) { }
    }

    this.availableHospitalList = Array.from(listSet);
  }

  private getSessionHospitalsStorageKey(): string {
    const cleanMobile = (getTabSessionItem('doctorMobile') || this.loadedProfile?.mobileNumber || '').replace(/\D/g, '');
    return `doctor_session_hospitals_${cleanMobile || this.doctorId || 'default'}`;
  }

  private saveLocalSessionHospitals(day: string, sessions: WeeklySessionForm[]): void {
    try {
      const key = this.getSessionHospitalsStorageKey();
      const raw = localStorage.getItem(key);
      const map: Record<string, Record<string, string[]>> = raw ? JSON.parse(raw) : {};
      const dayMap: Record<string, string[]> = {};
      sessions.forEach(s => {
        const names = (s.hospitalNames && s.hospitalNames.length)
          ? s.hospitalNames
          : (s.hospitalName ? s.hospitalName.split(',').map(x => x.trim()).filter(Boolean) : []);
        if (names.length) {
          dayMap[`${s.startTime}-${s.endTime}`] = names;
        }
      });
      map[day.toUpperCase()] = dayMap;
      localStorage.setItem(key, JSON.stringify(map));
    } catch { }
  }

  private getLocalSessionHospitals(day: string, startTime: string, endTime: string): string[] {
    try {
      const raw = localStorage.getItem(this.getSessionHospitalsStorageKey());
      if (!raw) return [];
      const map = JSON.parse(raw);
      const list = map?.[day.toUpperCase()]?.[`${startTime}-${endTime}`];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  private applyWeeklyScheduleResponse(apiDays: Array<{ day: string; open: boolean; sessions: ScheduleSession[] }>): void {
    this.weeklySchedule = WEEK_DAYS.map(w => {
      const found = apiDays.find(d => (d.day || '').toUpperCase() === w.day);
      const sessions: WeeklySessionForm[] = Array.isArray(found?.sessions)
        ? found!.sessions.map(s => {
          const startTime = this.formatScheduleTime(s.startTime);
          const endTime = this.formatScheduleTime(s.endTime);
          const sAny = s as any;
          const hospSet = new Set<string>();
          this.addHospitalNamesToSet(hospSet, sAny.hospitalNames);
          this.addHospitalNamesToSet(hospSet, sAny.hospitalName || sAny.clinicName);
          if (hospSet.size === 0 && s.hospitalId) {
            const matchedHosp = this.availableHospitalList.find(
              h => this.profileHospitalIdMap[h.toLowerCase()] === Number(s.hospitalId)
            );
            if (matchedHosp) hospSet.add(matchedHosp);
          }
          const localNames = this.getLocalSessionHospitals(w.day, startTime, endTime);
          localNames.forEach(n => {
            if (this.isHospitalOnProfile(n)) hospSet.add(n);
          });
          const hospitalNames = Array.from(hospSet);
          return {
            startTime,
            endTime,
            consultationMode: s.consultationMode || 'VIDEO',
            hospitalId: s.hospitalId ?? null,
            hospitalName: hospitalNames.join(', '),
            hospitalNames
          };
        })
        : [];
      return {
        day: w.day,
        label: w.label,
        open: Boolean(found?.open),
        sessions
      };
    });
  }

  startEditingProfile(): void {
    this.router.navigate(['/doctor/profile'], { queryParams: { mode: 'edit' } });
  }

  cancelEditingProfile(): void {
    if (this.profileBackup) {
      this.doctorName = this.profileBackup.doctorName;
      this.specialization = this.profileBackup.specialization;
      this.specializationId = this.profileBackup.specializationId;
      this.hospitalClinic = this.profileBackup.hospitalClinic;
    }
    this.profileErrorMsg = '';
    this.isEditingProfile = false;
  }

  async saveProfile(): Promise<void> {
    this.profileSavedMsg = '';
    this.profileErrorMsg = '';
    this.profileSaving = true;

    const formData = new FormData();
    formData.append('fullName', this.doctorName.trim());
    formData.append('hospitalName', this.hospitalClinic.trim());
    if (this.loadedProfile?.email) formData.append('email', this.loadedProfile.email);
    if (this.loadedProfile?.mobileNumber) formData.append('mobileNumber', this.loadedProfile.mobileNumber);
    if (this.loadedProfile?.gender) formData.append('gender', this.loadedProfile.gender);
    if (this.loadedProfile?.qualification) formData.append('qualification', this.loadedProfile.qualification);
    const effectiveSpecId = this.specializationId || this.loadedProfile?.specializationId;
    if (effectiveSpecId != null && effectiveSpecId !== '') {
      formData.append('specializationId', String(effectiveSpecId));
    }
    if (this.loadedProfile?.registrationNumber) {
      formData.append('registrationNumber', this.loadedProfile.registrationNumber);
    }
    if (this.loadedProfile?.registrationCouncil) {
      formData.append('registrationCouncil', this.loadedProfile.registrationCouncil);
    }
    if (this.loadedProfile?.professionalExperienceDate) {
      formData.append('professionalExperienceDate', this.loadedProfile.professionalExperienceDate);
    }
    if (this.loadedProfile?.address) formData.append('address', this.loadedProfile.address);
    if (this.loadedProfile?.pinCode) formData.append('pinCode', this.loadedProfile.pinCode);

    const res = await this.doctorService.updateProfile(formData);
    this.profileSaving = false;

    if (!res.success) {
      this.profileErrorMsg = res.message || 'Failed to update profile.';
      return;
    }
    if (effectiveSpecId && this.masterData?.specializations?.length) {
      const matched = this.masterData.specializations.find(s => String(s.id) === String(effectiveSpecId));
      if (matched) {
        this.specialization = matched.categoryName;
      }
    }
    this.isEditingProfile = false;
    this.updateAvailableHospitalList();
    this.profileSavedMsg = res.message || 'Doctor profile updated successfully.';
  }

  get selectedDurationMinutes(): number {
    const found = this.masterData?.slotDurations?.find(d => String(d.id) === String(this.slotDurationId));
    if (found?.durationMinutes) return found.durationMinutes;
    const num = Number(this.slotDurationId);
    if ([15, 20, 30, 45, 60].includes(num)) return num;
    return 30;
  }

  get slotDurationDisplay(): string {
    return `${this.selectedDurationMinutes} Mins`;
  }

  get totalSlotsCount(): number {
    const dur = this.selectedDurationMinutes;
    if (!dur || dur <= 0) return 43;
    let total = 0;
    for (const day of this.weeklySchedule || []) {
      if (day.open && Array.isArray(day.sessions)) {
        for (const sess of day.sessions) {
          const start = this.timeStringToMinutes(sess.startTime);
          const end = this.timeStringToMinutes(sess.endTime);
          if (end > start) {
            total += Math.floor((end - start) / dur);
          }
        }
      }
    }
    return total > 0 ? total : 43;
  }

  private timeStringToMinutes(timeStr: string): number {
    if (!timeStr) return 0;
    const parts = timeStr.split(':');
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    return h * 60 + m;
  }

  async saveSlotConfig(): Promise<void> {
    this.slotSuccessMsg = '';
    this.slotErrorMsg = '';

    const durationIdNum = Number(this.slotDurationId);
    const feeNum = Number(this.consultationFee);

    if (!durationIdNum) {
      this.slotErrorMsg = 'Please select a slot duration.';
      return;
    }
    if (isNaN(feeNum) || feeNum < 0) {
      this.slotErrorMsg = 'Consultation fee must be 0 or greater.';
      return;
    }

    this.slotSaving = true;
    const res = await this.doctorService.updateSlotConfiguration(durationIdNum, feeNum);
    this.slotSaving = false;

    if (!res.success) {
      localStorage.setItem('doctor_slot_config', JSON.stringify({ slotDurationId: durationIdNum, consultationFee: feeNum }));
      this.slotErrorMsg = res.message || 'Failed to update slot configuration.';
      return;
    }
    localStorage.setItem('doctor_slot_config', JSON.stringify({ slotDurationId: durationIdNum, consultationFee: feeNum }));
    this.slotSuccessMsg = res.message || 'Slot duration and consultation fee updated.';
  }

  async toggleDayOpen(row: WeekdayScheduleRow): Promise<void> {
    if (!row.open) {
      // Switching from Closed -> Open
      if (row.sessions.length === 0) {
        // Do NOT silently auto-inject a default session into backend
        // Open the Add Session form so the doctor can configure their session explicitly
        this.startAddingSession(row);
        return;
      }
      row.open = true;
      const ok = await this.persistDaySchedule(row);
      if (!ok) {
        row.open = false;
      }
    } else {
      // Switching from Open -> Closed
      row.open = false;
      row.addingSession = false;
      row.editingSessionIndex = -1;
      const ok = await this.persistDaySchedule(row);
      if (!ok) {
        row.open = true;
      }
    }
  }

  @HostListener('document:click')
  closeAllHospitalDropdowns(): void {
    this.weeklySchedule.forEach(r => {
      r.hospitalDropdownOpen = false;
    });
  }

  toggleSessionHospitalDropdown(row: WeekdayScheduleRow, event: Event): void {
    event.stopPropagation();
    const nextState = !row.hospitalDropdownOpen;
    this.weeklySchedule.forEach(r => {
      r.hospitalDropdownOpen = false;
    });
    row.hospitalDropdownOpen = nextState;
  }

  isSessionHospitalSelected(row: WeekdayScheduleRow, hosp: string): boolean {
    return Array.isArray(row.draftHospitalNames) && row.draftHospitalNames.includes(hosp);
  }

  toggleSessionHospital(row: WeekdayScheduleRow, hosp: string, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!Array.isArray(row.draftHospitalNames)) {
      row.draftHospitalNames = [];
    }
    const idx = row.draftHospitalNames.indexOf(hosp);
    if (idx > -1) {
      row.draftHospitalNames.splice(idx, 1);
    } else {
      row.draftHospitalNames.push(hosp);
    }
    row.draftHospitalName = row.draftHospitalNames.join(', ');
  }

  getSelectedSessionHospitalsLabel(row: WeekdayScheduleRow): string {
    const selected = row.draftHospitalNames || [];
    if (selected.length === 0) {
      return 'Select Hospital / Clinic';
    }
    if (selected.length === 1) {
      return selected[0];
    }
    if (selected.length === 2) {
      return selected.join(', ');
    }
    return `${selected[0]}, ${selected[1]} +${selected.length - 2} more`;
  }

  startAddingSession(row: WeekdayScheduleRow): void {
    this.closeAllHospitalDropdowns();
    row.errorMsg = '';
    row.addingSession = true;
    row.editingSessionIndex = -1;
    row.open = true;

    row.draftStart = '00:00';
    row.draftEnd = '00:00';
    row.draftHospitalNames = [];
    row.draftHospitalName = '';
    row.hospitalDropdownOpen = false;
  }

  startEditingSession(row: WeekdayScheduleRow, index: number): void {
    this.closeAllHospitalDropdowns();
    row.errorMsg = '';
    row.addingSession = true;
    row.editingSessionIndex = index;

    const target = row.sessions[index];
    if (target) {
      row.draftStart = target.startTime || '00:00';
      row.draftEnd = target.endTime || '00:00';
      const initialNames = (target.hospitalNames && target.hospitalNames.length)
        ? target.hospitalNames.filter(h => this.isHospitalOnProfile(h))
        : (target.hospitalName ? target.hospitalName.split(',').map(h => h.trim()).filter(h => this.isHospitalOnProfile(h)) : []);
      row.draftHospitalNames = [...initialNames];
      row.draftHospitalName = initialNames.join(', ');
      row.hospitalDropdownOpen = false;
    }
  }

  cancelSessionEdit(row: WeekdayScheduleRow): void {
    row.addingSession = false;
    row.editingSessionIndex = -1;
    row.hospitalDropdownOpen = false;
    row.errorMsg = '';
    if (row.sessions.length === 0) {
      row.open = false;
    }
  }

  async confirmAddSession(row: WeekdayScheduleRow): Promise<void> {
    row.errorMsg = '';
    row.hospitalDropdownOpen = false;
    if (!row.draftStart || !row.draftEnd) {
      row.errorMsg = 'Start time and end time are required.';
      return;
    }
    if (row.draftStart >= row.draftEnd) {
      row.errorMsg = 'Start time must be strictly earlier than end time.';
      return;
    }

    const editIdx = row.editingSessionIndex != null ? row.editingSessionIndex : -1;

    const overlaps = row.sessions.some((existing, idx) => {
      if (editIdx >= 0 && idx === editIdx) return false;
      return row.draftStart! < existing.endTime && row.draftEnd! > existing.startTime;
    });
    if (overlaps) {
      row.errorMsg = 'The session timings overlap with another session on this day.';
      return;
    }

    const selectedHospitals = (row.draftHospitalNames || []).filter(h => Boolean(h && h.trim()));
    const hospitalName = selectedHospitals.join(', ');
    const primaryHospId = selectedHospitals.length
      ? (this.profileHospitalIdMap[selectedHospitals[0].toLowerCase()] ?? null)
      : null;

    if (editIdx >= 0 && editIdx < row.sessions.length) {
      // Update existing session
      const prev = { ...row.sessions[editIdx] };
      row.sessions[editIdx] = {
        startTime: row.draftStart,
        endTime: row.draftEnd,
        hospitalName,
        hospitalNames: [...selectedHospitals],
        hospitalId: primaryHospId ?? row.sessions[editIdx].hospitalId
      };
      row.addingSession = false;
      row.editingSessionIndex = -1;

      const ok = await this.persistDaySchedule(row);
      if (!ok) {
        row.sessions[editIdx] = prev;
      }
    } else {
      // Add new session
      row.sessions.push({
        startTime: row.draftStart,
        endTime: row.draftEnd,
        hospitalName,
        hospitalNames: [...selectedHospitals],
        hospitalId: primaryHospId
      });
      row.open = true;
      row.addingSession = false;
      row.editingSessionIndex = -1;

      const ok = await this.persistDaySchedule(row);
      if (!ok) {
        row.sessions.pop();
      }
    }
  }

  async removeSession(row: WeekdayScheduleRow, index: number): Promise<void> {
    const removed = row.sessions.splice(index, 1);
    const wasOpen = row.open;
    if (row.sessions.length === 0) {
      row.open = false;
      row.addingSession = false;
      row.editingSessionIndex = -1;
      row.hospitalDropdownOpen = false;
    }
    const ok = await this.persistDaySchedule(row);
    if (!ok && removed.length > 0) {
      row.sessions.splice(index, 0, removed[0]);
      row.open = wasOpen;
    }
  }

  private async persistDaySchedule(row: WeekdayScheduleRow): Promise<boolean> {
    this.scheduleErrorMsg = '';
    this.scheduleSavedMsg = '';
    row.errorMsg = '';
    row.saving = true;

    const buildSessionsPayload = (includeHospital: boolean) => {
      return row.sessions.map(s => {
        const payload: any = {
          startTime: s.startTime,
          endTime: s.endTime
        };

        if (includeHospital) {
          const names = (s.hospitalNames && s.hospitalNames.length)
            ? s.hospitalNames.filter(h => Boolean(h && h.trim()))
            : (s.hospitalName ? s.hospitalName.split(',').map(h => h.trim()).filter(Boolean) : []);
          const profileMatched = names.filter(h => this.isHospitalOnProfile(h));

          if (profileMatched.length > 0) {
            payload.hospitalName = profileMatched[0];
            if (profileMatched.length > 1) {
              payload.hospitalNames = profileMatched;
            }
            const matchedId = this.profileHospitalIdMap[profileMatched[0].toLowerCase()];
            if (matchedId && Number(matchedId) > 0) {
              payload.hospitalId = Number(matchedId);
            } else if (s.hospitalId && Number(s.hospitalId) > 0) {
              payload.hospitalId = Number(s.hospitalId);
            }
          }
        }

        return payload;
      });
    };

    let sessionsPayload = buildSessionsPayload(true);
    let res = await this.doctorService.updateDaySchedule(row.day, row.open, sessionsPayload);

    // If backend rejects because "must use a hospital saved on the profile", fallback retry without hospitalName in payload
    if (!res.success && res.message && res.message.toLowerCase().includes('must use a hospital saved on the profile')) {
      console.warn('Backend rejected hospital validation, retrying day schedule without hospitalName payload');
      sessionsPayload = buildSessionsPayload(false);
      res = await this.doctorService.updateDaySchedule(row.day, row.open, sessionsPayload);
    }

    row.saving = false;

    if (!res.success) {
      row.errorMsg = res.message || `Failed to update ${row.label} schedule.`;
      this.scheduleErrorMsg = row.errorMsg;
      return false;
    }
    this.saveLocalSessionHospitals(row.day, row.sessions);
    this.scheduleSavedMsg = `${row.label} schedule updated.`;
    return true;
  }

  isStartDateToday(): boolean {
    if (!this.blockStartDate) return false;
    const today = this.getTodayDateString();
    if (this.blockMode === 'RANGE' && this.blockEndDate) {
      return this.blockStartDate <= today && today <= this.blockEndDate;
    }
    return this.blockStartDate === today;
  }

  getTodayDateString(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  formatDisplayDate(dateStr?: string | null): string {
    if (!dateStr) return '';
    let d: Date;
    const trimmed = dateStr.trim();
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) {
      const [dd, mm, yyyy] = trimmed.split('-');
      d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [yyyy, mm, dd] = trimmed.split('-');
      d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    } else {
      d = new Date(trimmed);
    }
    if (isNaN(d.getTime())) return dateStr;
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
  }

  addToPendingQueue(): void {
    this.blockError = '';
    this.blockSuccessMsg = '';

    if (!this.blockStartDate) {
      this.blockError = 'Please select a start date.';
      return;
    }
    if (this.blockMode === 'RANGE' && (!this.blockEndDate || this.blockEndDate < this.blockStartDate)) {
      this.blockError = 'End date must be on or after the start date.';
      return;
    }

    const todayStr = this.getTodayDateString();
    let isToday = false;
    let formattedDateStr = '';

    if (this.blockMode === 'RANGE' && this.blockEndDate && this.blockEndDate !== this.blockStartDate) {
      formattedDateStr = `${this.formatDisplayDate(this.blockStartDate)} - ${this.formatDisplayDate(this.blockEndDate)}`;
      isToday = (this.blockStartDate <= todayStr && todayStr <= this.blockEndDate);
    } else {
      formattedDateStr = this.formatDisplayDate(this.blockStartDate);
      isToday = (this.blockStartDate === todayStr);
    }

    const isDuplicate = this.pendingBlocks.some(p =>
      p.startDate === this.blockStartDate && (p.endDate || '') === (this.blockEndDate || '')
    );
    if (isDuplicate) {
      this.blockError = 'This date is already in the pending blocks queue.';
      return;
    }

    this.pendingBlocks.push({
      id: 'pending_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      type: this.blockMode,
      startDate: this.blockStartDate,
      endDate: this.blockMode === 'RANGE' ? this.blockEndDate : undefined,
      formattedDateStr,
      reason: (this.blockReason || 'Leave').trim(),
      note: (this.blockNote || '').trim(),
      isToday,
      activeAppointmentsCount: 0
    });

    this.blockStartDate = '';
    this.blockEndDate = '';
    this.blockNote = '';
    this.blockReason = 'Leave';
  }

  removePendingBlock(id: string): void {
    this.pendingBlocks = this.pendingBlocks.filter(p => p.id !== id);
  }

  clearPendingQueue(): void {
    this.pendingBlocks = [];
    this.blockError = '';
  }

  async confirmPendingBlocks(): Promise<void> {
    if (this.pendingBlocks.length === 0) return;

    this.blockSaving = true;
    this.blockError = '';
    this.blockSuccessMsg = '';

    let successCount = 0;
    const errors: string[] = [];

    for (const item of [...this.pendingBlocks]) {
      const res = await this.doctorService.addBlockDate(
        item.type,
        item.startDate,
        item.endDate,
        item.reason,
        item.note
      );

      if (res.success) {
        successCount++;
        this.pendingBlocks = this.pendingBlocks.filter(p => p.id !== item.id);
      } else {
        errors.push(res.message || `Failed to block ${item.formattedDateStr}`);
      }
    }

    this.blockSaving = false;

    if (errors.length > 0) {
      this.blockError = errors.join('; ');
    }
    if (successCount > 0) {
      this.blockSuccessMsg = `Successfully confirmed ${successCount} blocked date${successCount > 1 ? 's' : ''}.`;
      await this.loadBlockDates();
    }
  }

  private getDismissedBlockIds(): number[] {
    try {
      const raw = localStorage.getItem('doctor_dismissed_blocks');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveDismissedBlockId(id: number): void {
    try {
      const current = this.getDismissedBlockIds();
      if (!current.includes(id)) {
        current.push(id);
        localStorage.setItem('doctor_dismissed_blocks', JSON.stringify(current));
      }
    } catch {
      // ignore
    }
  }

  private filterDismissedBlocks(list: BlockDateEntry[]): BlockDateEntry[] {
    const dismissed = this.getDismissedBlockIds();
    if (!dismissed.length) return list;
    return list.filter(item => !dismissed.includes(item.id));
  }

  async loadBlockDates(): Promise<void> {
    const res = await this.doctorService.getBlockDates();
    if (res.success && Array.isArray(res.data)) {
      this.blockedDates = this.filterDismissedBlocks(res.data);
    }
  }

  async removeBlockedDate(id: number): Promise<void> {
    this.blockError = '';
    this.blockSuccessMsg = '';

    await this.doctorService.removeBlockDate(id);
    this.saveDismissedBlockId(id);
    this.blockedDates = this.blockedDates.filter(item => item.id !== id);
    this.blockSuccessMsg = 'Blocked date removed from active schedule.';
  }
}
