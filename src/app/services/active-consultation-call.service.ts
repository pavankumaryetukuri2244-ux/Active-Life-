import { Injectable } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { filter } from 'rxjs/operators';
import { CommonService } from './common.service';
import { ConsultationService, ConsultationView, JoinTokenView, JitsiExternalApi } from './consultation.service';
import { DoctorService } from './doctor.service';
import { ConsultationRecord, PrescriptionMedicineInput } from '../core/models/doctor-api.models';

export interface ConsultationJoinWindow {
  state: 'ready' | 'too_early' | 'ended';
  startMs: number | null;
  endMs: number | null;
  durationMinutes: number | null;
  startsInLabel: string;
  startTimeLabel: string;
  endTimeLabel: string;
}

@Injectable({ providedIn: 'root' })
export class ActiveConsultationCallService {
  isActive = false;
  isMinimized = false;
  activeRoomTab: 'consultation' | 'prescription' = 'consultation';

  activeAppointmentId: number | null = null;
  activeItem: ConsultationRecord | null = null;
  activeView?: ConsultationView;
  pendingTokenData?: JoinTokenView;

  roomBanner = '';
  isMuted = false;
  isVideoStopped = false;
  isAudioOnly = false;
  isReconnecting = false;
  isScreenSharing = false;

  bookedDurationMinutes: number | null = null;
  remainingSeconds: number | null = null;
  remainingTimeLabel = '';
  timerWarningLevel: 'normal' | 'warning' | 'critical' = 'normal';

  clinicalNotes = '';
  testsAndAdvice = '';
  followUpNotes = '';
  medicines: PrescriptionMedicineInput[] = [this.createDefaultMedicine()];

  readonly consultationEnded$ = new Subject<number>();
  prescriptionUploadDocs: Array<{ fileName: string; dataUrl: string }> = [];
  private lastEndedDraft: {
    appointmentId: number;
    clinicalNotes: string;
    medicines: PrescriptionMedicineInput[];
    testsAndAdvice: string;
    followUpNotes: string;
    uploadDocuments: Array<{ fileName: string; dataUrl: string }>;
  } | null = null;

  private hostElement?: HTMLElement;
  private jitsiApi?: JitsiExternalApi;
  private jitsiStarted = false;
  private statusPollInterval?: ReturnType<typeof setInterval>;
  private countdownInterval?: ReturnType<typeof setInterval>;
  private callJoinedAtMs = 0;
  private callDeadlineMs: number | null = null;
  private lowTimeWarned = false;
  private isAutoEnding = false;
  private readonly offlineHandler = () => this.handleOffline();
  private readonly onlineHandler = () => void this.handleOnline();

  constructor(
    private router: Router,
    private commonService: CommonService,
    private consultationService: ConsultationService,
    private doctorService: DoctorService,
  ) {
    // Keep call focused inside full-screen workspace; only clean up when leaving to auth/public pages
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const url = event.urlAfterRedirects || event.url || '';
        if (url.startsWith('/pages/')) {
          this.leaveAndCleanup(false);
        }
      });
  }

  private createDefaultMedicine(): PrescriptionMedicineInput {
    return {
      medicineName: '',
      dosage: '500mg',
      frequency: 'Twice Daily',
      durationDays: 5,
      medicationForm: 'Tablet',
    };
  }

  registerHostElement(el?: HTMLElement): void {
    this.hostElement = el;
    if (el && this.isActive && !this.jitsiStarted && this.pendingTokenData) {
      void this.mountDoctorJitsi();
    }
  }

  isCallActiveFor(appointmentId: number | string | undefined): boolean {
    if (!this.isActive || !this.activeAppointmentId || appointmentId == null) {
      return false;
    }
    return Number(appointmentId) === this.activeAppointmentId;
  }

  async startOrFocusCall(
    item: ConsultationRecord,
    view: ConsultationView | undefined,
    tokenData: JoinTokenView,
  ): Promise<void> {
    const appointmentId = Number(item.appointmentId || item.id);
    if (!appointmentId || Number.isNaN(appointmentId)) {
      return;
    }

    // Re-focus already running call for the same appointment without reconnecting
    if (this.isActive && this.activeAppointmentId === appointmentId && this.jitsiStarted) {
      this.activeItem = item;
      if (view) {
        this.activeView = view;
      }
      this.isMinimized = false;
      this.activeRoomTab = 'consultation';
      return;
    }

    // Dispose any previous call session before starting a new one
    if (this.isActive) {
      this.leaveAndCleanup(false);
    }

    this.activeAppointmentId = appointmentId;
    this.activeItem = item;
    this.activeView = view;
    this.pendingTokenData = tokenData;
    this.isAudioOnly = (view?.consultationMode || item.consultationMode || '').toUpperCase() === 'AUDIO';
    this.isVideoStopped = this.isAudioOnly;
    this.isMuted = false;
    this.isReconnecting = false;
    this.isScreenSharing = false;
    this.activeRoomTab = 'consultation';
    this.isMinimized = false;

    this.clinicalNotes = view?.clinicalNotes || item.diagnosisNotes || '';
    this.medicines = [this.createDefaultMedicine()];
    this.testsAndAdvice = '';
    this.followUpNotes = '';
    this.restoreDraftPrescription(view?.draftPrescription);

    this.roomBanner = view?.patientPresent
      ? `${item.patientName || 'Patient'} is in the consultation.`
      : `Waiting for ${item.patientName || 'patient'} to join...`;

    this.callJoinedAtMs = Date.now();
    this.lowTimeWarned = false;
    this.isAutoEnding = false;
    this.isActive = true;
    window.addEventListener('offline', this.offlineHandler);
    window.addEventListener('online', this.onlineHandler);

    this.configureDurationTimer(item, view);
    setTimeout(() => void this.mountDoctorJitsi(), 50);
    this.startRoomPolling(appointmentId);
  }

  maximize(): void {
    if (!this.isActive) {
      return;
    }
    this.isMinimized = false;
  }

  minimize(): void {
    if (!this.isActive) {
      return;
    }
    this.isMinimized = true;
  }

  setRoomTab(tab: 'consultation' | 'prescription'): void {
    this.activeRoomTab = tab;
  }

  openPrescriptionsPage(): void {
    if (!this.isActive) {
      return;
    }
    this.isMinimized = false;
    this.activeRoomTab = 'prescription';
  }

  returnToConsultPage(): void {
    this.isMinimized = false;
    if (!this.router.url.startsWith('/doctor/consult')) {
      void this.router.navigate(['/doctor/consult']);
    }
  }

  private restoreDraftPrescription(raw?: string): void {
    if (!raw) {
      return;
    }
    try {
      const parsed = JSON.parse(raw) as {
        medicines?: PrescriptionMedicineInput[];
        testsAndAdvice?: string;
        followUpNotes?: string;
      };
      if (Array.isArray(parsed.medicines) && parsed.medicines.length > 0) {
        this.medicines = parsed.medicines;
      }
      this.testsAndAdvice = parsed.testsAndAdvice || '';
      this.followUpNotes = parsed.followUpNotes || '';
    } catch {
      // ignore invalid draft
    }
  }

  private async mountDoctorJitsi(): Promise<void> {
    if (this.jitsiStarted || !this.pendingTokenData || !this.hostElement) {
      return;
    }
    try {
      await this.consultationService.loadExternalApi(this.pendingTokenData.domain);
      if (this.jitsiStarted || !this.hostElement || !this.isActive) {
        return;
      }
      this.jitsiStarted = true;
      this.jitsiApi = this.consultationService.createMeeting(this.hostElement, {
        domain: this.pendingTokenData.domain,
        roomName: this.pendingTokenData.roomName,
        displayName: this.activeView?.doctorName || 'Doctor',
        jwt: this.pendingTokenData.token,
        audioOnly: this.isAudioOnly,
      });
    } catch (err: unknown) {
      this.jitsiStarted = false;
      this.jitsiApi = undefined;
      this.roomBanner = err instanceof Error ? err.message : 'Unable to start video room.';
    }
  }

  private startRoomPolling(appointmentId: number): void {
    this.stopRoomPolling();
    this.statusPollInterval = setInterval(async () => {
      const res = await this.consultationService.getStatus(appointmentId);
      if (!res.success || !res.data || !this.isActive) {
        return;
      }
      const view = res.data;
      this.activeView = view;
      const statusUpper = String(view.status || '').toUpperCase();
      if (statusUpper === 'PATIENT_NO_SHOW') {
        const patientName = view.patientName || 'The patient';
        this.cleanupSessionOnly();
        this.consultationEnded$.next(appointmentId);
        this.commonService.SwalError(`${patientName} has not joined within the waiting period.`);
        return;
      }
      if (
        statusUpper === 'COMPLETED' ||
        statusUpper === 'ENDED' ||
        statusUpper === 'EXPIRED' ||
        statusUpper === 'TIME_EXPIRED'
      ) {
        void this.handleRemoteOrTimedCutoff(
          statusUpper === 'TIME_EXPIRED' || statusUpper === 'EXPIRED'
            ? 'Your booked consultation time has ended. The video call has been disconnected.'
            : `${view.patientName || 'The consultation'} session has ended.`,
          false,
        );
        return;
      }

      if (this.activeItem) {
        this.configureDurationTimer(this.activeItem, view);
      }

      this.roomBanner = view.patientPresent
        ? `${view.patientName || 'Patient'} has joined the consultation.`
        : `Waiting for ${view.patientName || 'patient'} to join...`;
    }, 5000);
  }

  private stopRoomPolling(): void {
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = undefined;
    }
  }

  private stopCountdownTimer(): void {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = undefined;
    }
  }

  sortConsultationsNewestFirst<T extends ConsultationRecord>(
    items: T[],
    defaultSlotMinutes?: number | null,
  ): T[] {
    const nowMs = Date.now();
    const rankOf = (item: T): number => {
      const id = item?.appointmentId || item?.id;
      if (this.isCallActiveFor(id)) {
        return 0;
      }
      const status = String(item?.status || '').toUpperCase();
      if (
        status === 'COMPLETED' ||
        status === 'ENDED' ||
        status === 'CANCELLED' ||
        status === 'EXPIRED' ||
        status === 'TIME_EXPIRED' ||
        status === 'PATIENT_NO_SHOW'
      ) {
        return 3;
      }
      const win = this.evaluateJoinWindow(item, undefined, defaultSlotMinutes, nowMs);
      if (win.state === 'ended') {
        return 2;
      }
      // Active / ready / newly booked upcoming slots always display first at the top
      return 1;
    };

    const createdMsOf = (item: T): number => {
      const raw = (item as any)?.createdAt || (item as any)?.bookedAt || (item as any)?.updatedAt || '';
      const parsed = raw ? Date.parse(String(raw)) : NaN;
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    const idOf = (item: T): number => Number(item?.appointmentId || item?.id || 0) || 0;

    const startMsOf = (item: T): number =>
      this.evaluateJoinWindow(item, undefined, defaultSlotMinutes, nowMs).startMs || 0;

    return [...items].sort((a, b) => {
      const rankDiff = rankOf(a) - rankOf(b);
      if (rankDiff !== 0) {
        return rankDiff;
      }
      const startDiff = startMsOf(b) - startMsOf(a);
      const idDiff = idOf(b) - idOf(a);
      const createdDiff = createdMsOf(b) - createdMsOf(a);
      if (createdDiff !== 0) {
        return createdDiff;
      }
      if (idDiff !== 0) {
        return idDiff;
      }
      return startDiff;
    });
  }

  evaluateJoinWindow(
    item: ConsultationRecord | null | undefined,
    view?: ConsultationView,
    defaultSlotMinutes?: number | null,
    nowMs: number = Date.now(),
  ): ConsultationJoinWindow {
    const rawTime = String(item?.appointmentTime || item?.slotTime || '').trim();
    const parts = rawTime.split(/\s*(?:-|to|–|—)\s*/i);
    const rangeStartToken = parts.length >= 1 && this.parseClockMinutes(parts[0]) !== null ? parts[0] : undefined;
    const rangeEndToken = parts.length === 2 && this.parseClockMinutes(parts[1]) !== null ? parts[1] : undefined;

    const startMs =
      this.parseDateTimeMs(view?.scheduledStart || item?.scheduledStart, item?.appointmentDate) ??
      this.parseDateTimeMs(rangeStartToken, item?.appointmentDate);

    let endMs =
      this.parseDateTimeMs(view?.scheduledEnd || item?.scheduledEnd, item?.appointmentDate) ??
      this.parseDateTimeMs(rangeEndToken, item?.appointmentDate);

    if (startMs !== null && endMs !== null && endMs <= startMs && rangeEndToken) {
      endMs += 24 * 60 * 60 * 1000;
    }

    const explicitMinutes = Number(
      view?.durationMinutes ??
      view?.slotDurationMinutes ??
      item?.durationMinutes ??
      item?.slotDurationMinutes ??
      0,
    );
    const fallbackMins = Number(defaultSlotMinutes || 0);
    const derivedRangeMins =
      startMs !== null && endMs !== null && endMs > startMs
        ? Math.max(1, Math.round((endMs - startMs) / 60000))
        : 0;

    let durationMinutes: number | null =
      explicitMinutes > 0
        ? explicitMinutes
        : derivedRangeMins > 0
          ? derivedRangeMins
          : fallbackMins > 0
            ? fallbackMins
            : null;

    if (startMs !== null && durationMinutes !== null && durationMinutes > 0) {
      const strictSlotEnd = startMs + durationMinutes * 60 * 1000;
      endMs = endMs !== null && endMs > startMs ? Math.min(endMs, strictSlotEnd) : strictSlotEnd;
    }

    let state: ConsultationJoinWindow['state'] = 'ready';
    const startsInLabel = '';
    if (endMs !== null && nowMs >= endMs) {
      state = 'ended';
    }

    return {
      state,
      startMs,
      endMs,
      durationMinutes,
      startsInLabel,
      startTimeLabel: startMs !== null ? this.formatClockLabel(startMs) : '',
      endTimeLabel: endMs !== null ? this.formatClockLabel(endMs) : '',
    };
  }

  private formatClockLabel(timestampMs: number): string {
    return new Date(timestampMs).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  private configureDurationTimer(item: ConsultationRecord, view?: ConsultationView): void {
    if (!this.isActive) {
      return;
    }

    const windowInfo = this.evaluateJoinWindow(item, view, null, this.callJoinedAtMs);

    if (windowInfo.durationMinutes && windowInfo.durationMinutes > 0) {
      this.bookedDurationMinutes = windowInfo.durationMinutes;
      this.applyDeadline(windowInfo.startMs, windowInfo.endMs, windowInfo.durationMinutes, view?.remainingSeconds);
      this.startCountdownTicker();
      return;
    }

    // If only scheduledEnd is present (in the future) without explicit durationMinutes
    if (windowInfo.endMs && windowInfo.endMs > this.callJoinedAtMs) {
      this.bookedDurationMinutes = Math.max(1, Math.ceil((windowInfo.endMs - this.callJoinedAtMs) / 60000));
      this.applyDeadline(windowInfo.startMs, windowInfo.endMs, this.bookedDurationMinutes, view?.remainingSeconds);
      this.startCountdownTicker();
      return;
    }

    // Fallback: query doctor's configured slot duration (10 / 15 / 20 / 30 / 45 / 60 min) once per session
    if (this.callDeadlineMs === null && !this.bookedDurationMinutes) {
      void this.loadSlotDurationFallback(item, view);
    }
  }

  private async loadSlotDurationFallback(item: ConsultationRecord, view?: ConsultationView): Promise<void> {
    try {
      const slotRes = await this.doctorService.getSlotConfiguration(
        this.activeItem?.doctorId ? Number(this.activeItem.doctorId) : null,
      );
      if (!this.isActive || this.callDeadlineMs !== null) {
        return;
      }
      const fallbackMins = Number(slotRes?.data?.slotDuration?.durationMinutes || 0);
      if (fallbackMins > 0) {
        this.bookedDurationMinutes = fallbackMins;
        const windowInfo = this.evaluateJoinWindow(item, view, fallbackMins, this.callJoinedAtMs);
        this.applyDeadline(windowInfo.startMs, windowInfo.endMs, fallbackMins, view?.remainingSeconds);
        this.startCountdownTicker();
      }
    } catch {
      // ignore fallback failure
    }
  }

  private applyDeadline(
    scheduledStartMs: number | null,
    scheduledEndMs: number | null,
    durationMinutes: number,
    backendRemainingSeconds?: number,
  ): void {
    const durationMs = durationMinutes * 60 * 1000;
    const maxAllowedDeadline = this.callJoinedAtMs + durationMs;
    const now = Date.now();

    if (typeof backendRemainingSeconds === 'number' && Number.isFinite(backendRemainingSeconds) && backendRemainingSeconds >= 0) {
      const backendDeadline = Math.min(maxAllowedDeadline, now + backendRemainingSeconds * 1000);
      this.callDeadlineMs = this.callDeadlineMs ? Math.min(this.callDeadlineMs, backendDeadline) : backendDeadline;
      return;
    }

    if (this.callDeadlineMs !== null) {
      this.callDeadlineMs = Math.min(this.callDeadlineMs, maxAllowedDeadline);
      return;
    }

    if (scheduledEndMs && scheduledEndMs > this.callJoinedAtMs) {
      const slotCutoff = scheduledStartMs ? Math.min(scheduledEndMs, scheduledStartMs + durationMs) : scheduledEndMs;
      this.callDeadlineMs = Math.min(slotCutoff, maxAllowedDeadline);
      return;
    }

    this.callDeadlineMs = maxAllowedDeadline;
  }

  private startCountdownTicker(): void {
    if (this.countdownInterval || this.callDeadlineMs === null) {
      this.updateCountdownState();
      return;
    }
    this.updateCountdownState();
    this.countdownInterval = setInterval(() => {
      this.updateCountdownState();
    }, 1000);
  }

  private updateCountdownState(): void {
    if (!this.isActive || this.callDeadlineMs === null || this.isAutoEnding) {
      return;
    }
    const diffMs = this.callDeadlineMs - Date.now();
    const secs = Math.max(0, Math.ceil(diffMs / 1000));
    this.remainingSeconds = secs;
    this.remainingTimeLabel = this.formatCountdown(secs);

    if (secs <= 30) {
      this.timerWarningLevel = 'critical';
    } else if (secs <= 120) {
      this.timerWarningLevel = 'warning';
    } else {
      this.timerWarningLevel = 'normal';
    }

    if (secs > 0 && secs <= 60 && !this.lowTimeWarned) {
      this.lowTimeWarned = true;
      this.commonService.ToastWarning('1 minute remaining — the video call will shut down when your consultation time ends.');
    }

    if (secs <= 0) {
      const durText = this.bookedDurationMinutes
        ? `${this.bookedDurationMinutes}-minute`
        : 'booked';
      void this.handleRemoteOrTimedCutoff(
        `Your ${durText} consultation time has ended. Video has been turned off and the call was closed.`,
        true,
      );
    }
  }

  consumeLastEndedDraft(appointmentId: number) {
    if (this.lastEndedDraft && this.lastEndedDraft.appointmentId === appointmentId) {
      const d = this.lastEndedDraft;
      this.lastEndedDraft = null;
      return d;
    }
    return null;
  }

  private async handleRemoteOrTimedCutoff(noticeMessage: string, notifyBackendEnd: boolean): Promise<void> {
    if (this.isAutoEnding || !this.isActive) {
      return;
    }
    this.isAutoEnding = true;
    const appointmentId = this.activeAppointmentId;

    // Immediately turn off camera / hang up Jitsi media before cleanup
    this.isVideoStopped = true;
    try {
      this.jitsiApi?.executeCommand('hangup');
    } catch {
      // ignore
    }
    this.disposeJitsi();

    if (appointmentId && (this.clinicalNotes.trim() || this.testsAndAdvice.trim() || this.followUpNotes.trim())) {
      await this.saveDraftNotes();
    }
    if (appointmentId) {
      this.lastEndedDraft = {
        appointmentId,
        clinicalNotes: this.clinicalNotes,
        medicines: this.medicines.map((m) => ({ ...m })),
        testsAndAdvice: this.testsAndAdvice,
        followUpNotes: this.followUpNotes,
        uploadDocuments: [...this.prescriptionUploadDocs],
      };
    }

    if (notifyBackendEnd && appointmentId) {
      try {
        await this.consultationService.endConsultation(appointmentId);
      } catch {
        // ignore network failure while shutting down local call
      }
    }

    this.cleanupSessionOnly();
    if (appointmentId) {
      this.consultationEnded$.next(appointmentId);
    }
    this.commonService.SwalWarning(noticeMessage, 'Consultation Time Ended');
  }

  private formatCountdown(totalSeconds: number): string {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  private parseDateTimeMs(rawValue?: string, appointmentDate?: string): number | null {
    const raw = String(rawValue || '').trim();
    if (!raw) {
      return null;
    }
    // Full ISO / datetime string
    if (/\d{4}-\d{2}-\d{2}/.test(raw) || raw.includes('T')) {
      const parsed = Date.parse(raw);
      return Number.isNaN(parsed) ? null : parsed;
    }
    // Time-of-day only ("14:30", "14:30:00", "02:30 PM") combined with appointmentDate or today
    const minutesOfDay = this.parseClockMinutes(raw);
    if (minutesOfDay === null) {
      return null;
    }
    const baseDate = this.parseBaseDate(appointmentDate);
    baseDate.setHours(Math.floor(minutesOfDay / 60), minutesOfDay % 60, 0, 0);
    return baseDate.getTime();
  }

  private parseBaseDate(rawDate?: string): Date {
    const trimmed = String(rawDate || '').trim();
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    }
    const dmyMatch = trimmed.match(/^(\d{2})-(\d{2})-(\d{4})/);
    if (dmyMatch) {
      return new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
    }
    return new Date();
  }

  private parseTimeRangeMinutes(rangeText?: string): number {
    const raw = String(rangeText || '').trim();
    if (!raw) {
      return 0;
    }
    const parts = raw.split(/\s*(?:-|to|–|—)\s*/i);
    if (parts.length !== 2) {
      return 0;
    }
    const startMins = this.parseClockMinutes(parts[0]);
    const endMins = this.parseClockMinutes(parts[1]);
    if (startMins === null || endMins === null) {
      return 0;
    }
    let diff = endMins - startMins;
    if (diff <= 0) {
      diff += 24 * 60;
    }
    return diff > 0 && diff <= 240 ? diff : 0;
  }

  private parseClockMinutes(clockText: string): number | null {
    const match = clockText.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
    if (!match) {
      return null;
    }
    let hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = (match[3] || '').toUpperCase();
    if (meridiem === 'PM' && hours < 12) {
      hours += 12;
    } else if (meridiem === 'AM' && hours === 12) {
      hours = 0;
    }
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }
    return hours * 60 + minutes;
  }

  private handleOffline(): void {
    if (!this.isActive) {
      return;
    }
    this.isReconnecting = true;
    this.roomBanner =
      'Connection interrupted. Please check your internet and stay on this page to rejoin.';
    if (this.activeAppointmentId) {
      void this.consultationService.doctorLeave(this.activeAppointmentId);
    }
  }

  private async handleOnline(): Promise<void> {
    if (!this.isActive || !this.activeAppointmentId) {
      return;
    }
    const appointmentId = this.activeAppointmentId;
    this.isReconnecting = true;
    this.roomBanner = 'Reconnecting to consultation...';
    try {
      this.disposeJitsi();
      const [joinRes, tokenRes] = await Promise.all([
        this.consultationService.doctorJoin(appointmentId),
        this.consultationService.getDoctorJoinToken(appointmentId),
      ]);
      if (joinRes.success && joinRes.data) {
        this.activeView = joinRes.data;
      }
      if (tokenRes.success && tokenRes.data) {
        this.pendingTokenData = tokenRes.data;
        await this.mountDoctorJitsi();
      }
      this.isReconnecting = false;
      this.roomBanner = 'Reconnected to consultation.';
    } catch {
      this.isReconnecting = false;
      this.roomBanner = 'Connection restored. Close and start again if audio does not return.';
    }
  }

  toggleMute(): void {
    this.isMuted = !this.isMuted;
    try {
      this.jitsiApi?.executeCommand('toggleAudio');
    } catch {
      // ignore
    }
  }

  toggleVideo(): void {
    if (this.isAudioOnly) {
      return;
    }
    this.isVideoStopped = !this.isVideoStopped;
    try {
      this.jitsiApi?.executeCommand('toggleVideo');
    } catch {
      // ignore
    }
  }

  toggleScreenShare(): void {
    if (this.isAudioOnly) {
      return;
    }
    const next = !this.isScreenSharing;
    try {
      this.jitsiApi?.executeCommand('toggleShareScreen');
      this.isScreenSharing = next;
    } catch {
      this.commonService.ToastWarning('Screen sharing is not available in this browser.');
    }
  }

  addMedicineRow(): void {
    this.medicines.push(this.createDefaultMedicine());
  }

  removeMedicineRow(index: number): void {
    if (this.medicines.length > 1) {
      this.medicines.splice(index, 1);
    }
  }

  async saveDraftNotes(): Promise<void> {
    if (!this.activeAppointmentId) {
      return;
    }
    const draft = JSON.stringify({
      medicines: this.medicines,
      testsAndAdvice: this.testsAndAdvice,
      followUpNotes: this.followUpNotes,
    });
    const res = await this.consultationService.saveNotes(
      this.activeAppointmentId,
      this.clinicalNotes,
      draft,
    );
    if (res.success) {
      this.commonService.ToastSuccess('Prescription draft saved.');
    } else {
      this.commonService.ToastWarning(res.message || 'Could not save draft.');
    }
  }

  async endAndSaveConsultation(): Promise<void> {
    if (!this.activeAppointmentId) {
      this.cleanupSessionOnly();
      return;
    }
    const appointmentId = this.activeAppointmentId;
    const patientName = this.activeItem?.patientName || 'patient';

    await this.saveDraftNotes();
    const validMeds = this.medicines.filter((m) => (m.medicineName || '').trim().length > 0);
    if (validMeds.length > 0) {
      await this.doctorService.addPrescription({
        appointmentId,
        reportName: 'Consultation Prescription',
        description: [this.clinicalNotes, this.testsAndAdvice, this.followUpNotes].filter(Boolean).join('\n'),
        medicines: validMeds,
        uploadDocuments: this.prescriptionUploadDocs,
      });
    }

    await this.consultationService.endConsultation(appointmentId);
    this.cleanupSessionOnly();
    this.consultationEnded$.next(appointmentId);
    this.commonService.ToastSuccess(`Consultation with ${patientName} completed.`);
  }

  async endCallOnly(): Promise<void> {
    if (!this.activeAppointmentId) {
      this.cleanupSessionOnly();
      return;
    }
    const appointmentId = this.activeAppointmentId;
    const patientName = this.activeItem?.patientName || 'patient';
    await this.consultationService.endConsultation(appointmentId);
    this.cleanupSessionOnly();
    this.consultationEnded$.next(appointmentId);
    this.commonService.ToastSuccess(`Consultation with ${patientName} completed.`);
  }

  leaveAndCleanup(notifyLeave = true): void {
    const appointmentId = this.activeAppointmentId;
    this.cleanupSessionOnly();
    if (notifyLeave && appointmentId) {
      void this.consultationService.doctorLeave(appointmentId);
    }
  }

  cleanupSessionOnly(): void {
    this.stopRoomPolling();
    this.stopCountdownTimer();
    window.removeEventListener('offline', this.offlineHandler);
    window.removeEventListener('online', this.onlineHandler);
    this.disposeJitsi();
    this.isActive = false;
    this.isMinimized = false;
    this.activeAppointmentId = null;
    this.activeItem = null;
    this.activeView = undefined;
    this.pendingTokenData = undefined;
    this.roomBanner = '';
    this.isMuted = false;
    this.isVideoStopped = false;
    this.isAudioOnly = false;
    this.isReconnecting = false;
    this.isScreenSharing = false;
    this.bookedDurationMinutes = null;
    this.remainingSeconds = null;
    this.remainingTimeLabel = '';
    this.timerWarningLevel = 'normal';
    this.callJoinedAtMs = 0;
    this.callDeadlineMs = null;
    this.lowTimeWarned = false;
    this.isAutoEnding = false;
  }

  private disposeJitsi(): void {
    if (this.jitsiApi) {
      try {
        this.jitsiApi.dispose();
      } catch {
        // ignore
      }
    }
    this.jitsiApi = undefined;
    this.jitsiStarted = false;
    if (this.hostElement) {
      this.hostElement.replaceChildren();
    }
  }
}
