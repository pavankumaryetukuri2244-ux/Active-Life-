import {
  Component,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import { ActiveConsultationCallService, ConsultationJoinWindow } from '../../services/active-consultation-call.service';
import {
  ConsultationRecord,
  PrescriptionMedicineInput,
} from '../../core/models/doctor-api.models';
import {
  ConsultationService,
  ConsultationView,
  JoinTokenView,
} from '../../services/consultation.service';

export interface ConsultationViewItem extends ConsultationRecord {
  sessionStatus: 'waiting' | 'started' | 'paused' | 'completed';
  notesDraft: string;
  isPrevious?: boolean;
}

@Component({
  selector: 'app-doctor-consult',
  templateUrl: './doctor-consult.component.html',
  styleUrls: ['./doctor-consult.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
})
export class DoctorConsultComponent implements OnInit, OnDestroy {
  queue: ConsultationViewItem[] = [];
  todayQueue: ConsultationViewItem[] = [];
  previousQueue: ConsultationViewItem[] = [];
  queueFilter: 'all' | 'today' | 'previous' = 'all';
  isLoading = true;
  errorMessage = '';
  statusToast = '';

  showRoomModal = false;
  prescriptionOnlyMode = false;
  activeItem: ConsultationViewItem | null = null;
  activeView?: ConsultationView;
  roomBanner = '';

  clinicalNotes = '';
  testsAndAdvice = '';
  followUpNotes = '';
  medicines: PrescriptionMedicineInput[] = [
    {
      medicineName: '',
      dosage: '500mg',
      frequency: 'Twice Daily',
      durationDays: 5,
      medicationForm: 'Tablet',
    },
  ];

  doctorSlotDurationMinutes: number | null = null;
  nowMs = Date.now();

  private endedSub?: Subscription;
  private clockInterval?: ReturnType<typeof setInterval>;

  constructor(
    private route: ActivatedRoute,
    public commonService: CommonService,
    private doctorService: DoctorService,
    private consultationService: ConsultationService,
    public callService: ActiveConsultationCallService,
  ) {}

  ngOnInit(): void {
    this.clockInterval = setInterval(() => {
      this.nowMs = Date.now();
    }, 1000);
    this.endedSub = this.callService.consultationEnded$.subscribe((endedAppointmentId) => {
      const match = this.queue.find((item) => Number(item.appointmentId || item.id) === endedAppointmentId);
      if (match) {
        match.sessionStatus = 'completed';
      }
      void this.loadTodayQueue();
    });
    void this.loadDoctorSlotDuration();
    void this.loadTodayQueue();
  }

  ngOnDestroy(): void {
    this.endedSub?.unsubscribe();
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = undefined;
    }
  }

  private async loadDoctorSlotDuration(): Promise<void> {
    try {
      const slotRes = await this.doctorService.getSlotConfiguration();
      const mins = Number(slotRes?.data?.slotDuration?.durationMinutes || 0);
      if (mins > 0) {
        this.doctorSlotDurationMinutes = mins;
        if (this.queue.length > 0) {
          this.queue = this.callService.sortConsultationsNewestFirst(this.queue, mins);
        }
      }
    } catch {
      // ignore slot config fetch failure
    }
  }

  getJoinWindow(item: ConsultationViewItem): ConsultationJoinWindow {
    return this.callService.evaluateJoinWindow(item, undefined, this.doctorSlotDurationMinutes, this.nowMs);
  }

  canJoinConsultation(item: ConsultationViewItem): boolean {
    if (item.sessionStatus === 'completed') {
      return false;
    }
    if (this.callService.isCallActiveFor(item.appointmentId || item.id)) {
      return true;
    }
    return this.getJoinWindow(item).state === 'ready';
  }

  getStartButtonLabel(item: ConsultationViewItem): string {
    if (item.sessionStatus === 'completed') {
      return 'Completed';
    }
    const id = item.appointmentId || item.id;
    if (this.callService.isCallActiveFor(id) || item.sessionStatus === 'started' || item.sessionStatus === 'paused') {
      return 'Open room';
    }
    const win = this.getJoinWindow(item);
    if (win.state === 'too_early') {
      return win.startTimeLabel ? `Starts ${win.startTimeLabel}` : `Wait ${win.startsInLabel}`;
    }
    if (win.state === 'ended') {
      return 'Completed';
    }
    return 'Start';
  }

  async loadTodayQueue(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    this.commonService.isSpinnerVisible.set(true);

    const [res, dashRes, prevRes] = await Promise.all([
      this.doctorService.getTodayConsultations(),
      this.doctorService.getConsultationsDashboard(),
      this.doctorService.getPreviousConsultations(),
    ]);

    const completedIds = new Set<number>(
      (Array.isArray(dashRes?.data?.completed) ? dashRes.data!.completed : [])
        .map((c) => Number(c.appointmentId || c.id || 0))
        .filter((id) => id > 0),
    );

    let todayRaw: ConsultationRecord[] = [];
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      todayRaw = res.data;
    } else if (dashRes.success && dashRes.data) {
      todayRaw = [
        ...(Array.isArray(dashRes.data.upcoming) ? dashRes.data.upcoming : []),
        ...(Array.isArray(dashRes.data.completed) ? dashRes.data.completed : []),
      ];
    }

    const mappedToday = todayRaw.map((item) => this.mapToViewItem(item, completedIds, false));
    this.todayQueue = this.callService.sortConsultationsNewestFirst(mappedToday, this.doctorSlotDurationMinutes);

    const todayIds = new Set<number>(
      this.todayQueue.map((c) => Number(c.appointmentId || c.id || 0)).filter((id) => id > 0),
    );
    const prevRaw = Array.isArray(prevRes?.data) ? prevRes.data : [];
    const todayIso = this.getLocalTodayIso();

    const filteredPrev = prevRaw.filter((item) => {
      const id = Number(item.appointmentId || item.id || 0);
      if (id > 0 && todayIds.has(id)) {
        return false;
      }
      // If appointmentDate matches today and wasn't in todayQueue, still include it cleanly
      const itemDate = String(item.appointmentDate || '').split('T')[0];
      if (!itemDate && !id) {
        return false;
      }
      if (itemDate === todayIso && id > 0 && todayIds.has(id)) {
        return false;
      }
      return true;
    });

    this.previousQueue = filteredPrev.map((item) => this.mapToViewItem(item, completedIds, true));
    this.queue = [...this.todayQueue, ...this.previousQueue];
    this.finishQueueLoad();
  }

  private getLocalTodayIso(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  get displayedQueue(): ConsultationViewItem[] {
    if (this.queueFilter === 'today') {
      return this.todayQueue;
    }
    if (this.queueFilter === 'previous') {
      return this.previousQueue;
    }
    return this.queue;
  }

  private finishQueueLoad(): void {
    this.isLoading = false;
    this.commonService.isSpinnerVisible.set(false);
    const fromPush = this.route.snapshot.queryParamMap.get('appointmentId');
    if (fromPush) {
      const match = this.queue.find((c) => String(c.appointmentId || c.id) === fromPush);
      if (match && match.sessionStatus !== 'completed') {
        void this.startConsultation(match);
      }
    }
  }

  private mapToViewItem(
    item: ConsultationRecord,
    completedIds?: Set<number>,
    isPrevious = false,
  ): ConsultationViewItem {
    const id = Number(item.appointmentId || item.id || 0);
    const statusValues = [
      item.status,
      item.scheduleStatus,
      (item as any)?.consultationStatus,
      (item as any)?.appointmentStatus,
    ]
      .map((v) => String(v || '').trim().toUpperCase())
      .filter(Boolean);

    const win = this.callService.evaluateJoinWindow(item, undefined, this.doctorSlotDurationMinutes, this.nowMs);
    const isPastDate =
      Boolean(item.appointmentDate) &&
      String(item.appointmentDate).split('T')[0] < this.getLocalTodayIso();

    const isCompleted =
      (id > 0 && completedIds?.has(id)) ||
      isPastDate ||
      (isPrevious && win.state === 'ended') ||
      statusValues.some(
        (s) => s === 'COMPLETED' || s === 'ENDED' || s === 'TIME_EXPIRED' || s === 'PATIENT_NO_SHOW',
      );
    const isActive = statusValues.some((s) => s === 'ACTIVE' || s === 'IN_PROGRESS');
    const sessionStatus: ConsultationViewItem['sessionStatus'] =
      isCompleted ? 'completed' : isActive ? 'started' : 'waiting';
    return {
      ...item,
      status: isCompleted ? 'COMPLETED' : item.status,
      sessionStatus,
      notesDraft: item.diagnosisNotes || '',
      isPrevious,
    };
  }

  isOnlineMode(item: ConsultationViewItem): boolean {
    const mode = (item.consultationMode || item.mode || '').toUpperCase();
    return (
      mode === 'VIDEO' ||
      mode === 'AUDIO' ||
      mode === 'ONLINE' ||
      (mode !== 'OFFLINE' && mode !== 'IN-PERSON' && mode !== 'IN_PERSON' && mode.includes('VIDEO'))
    );
  }

  private requiresLiveConsultation(item: ConsultationViewItem): boolean {
    const code = (item.consultationMode || item.mode || '').toString().toUpperCase();
    return code === 'VIDEO' || code === 'AUDIO' || code === 'ONLINE';
  }

  async startConsultation(item: ConsultationViewItem): Promise<void> {
    if (item.sessionStatus === 'completed') {
      return;
    }
    const appointmentId = item.appointmentId || item.id;
    if (this.callService.isCallActiveFor(appointmentId)) {
      this.callService.maximize();
      return;
    }
    const prescriptionOnly = !this.requiresLiveConsultation(item);
    await this.startSession(item, prescriptionOnly);
  }

  openPrescriptionOnly(item: ConsultationViewItem): void {
    void this.startSession(item, true);
  }

  pauseConsultation(item: ConsultationViewItem): void {
    if (item.sessionStatus === 'started') {
      item.sessionStatus = 'paused';
    } else if (item.sessionStatus === 'paused') {
      item.sessionStatus = 'started';
    }
  }

  async endConsultationFromCard(item: ConsultationViewItem): Promise<void> {
    const appointmentId = Number(item.appointmentId || item.id);
    if (appointmentId && !Number.isNaN(appointmentId)) {
      if (this.callService.isCallActiveFor(appointmentId)) {
        this.callService.cleanupSessionOnly();
      }
      await this.consultationService.endConsultation(appointmentId);
    }
    item.sessionStatus = 'completed';
    this.commonService.ToastSuccess(`Consultation with ${item.patientName || 'patient'} completed.`);
  }

  private async startSession(item: ConsultationViewItem, prescriptionOnly: boolean): Promise<void> {
    const appointmentId = Number(item.appointmentId || item.id);
    if (!appointmentId || Number.isNaN(appointmentId)) {
      item.sessionStatus = 'started';
      return;
    }

    this.commonService.isSpinnerVisible.set(true);
    try {
      let tokenRes: { success: boolean; data?: JoinTokenView; message: string } = {
        success: true,
        data: undefined,
        message: '',
      };
      let joinRes: { success: boolean; data?: ConsultationView; message: string } = {
        success: true,
        data: undefined,
        message: '',
      };

      if (prescriptionOnly) {
        joinRes = await this.consultationService.getStatus(appointmentId);
      } else {
        // 1. Always check local + authoritative backend slot timings BEFORE joining
        const localWin = this.getJoinWindow(item);
        if (localWin.state === 'too_early') {
          this.commonService.isSpinnerVisible.set(false);
          this.commonService.SwalWarning(
            `This consultation is booked for ${localWin.startTimeLabel}${localWin.endTimeLabel ? ' – ' + localWin.endTimeLabel : ''}. You can only join at the scheduled start time.`,
            'Consultation Not Started Yet',
          );
          return;
        }
        if (localWin.state === 'ended') {
          this.commonService.isSpinnerVisible.set(false);
          this.commonService.SwalWarning(
            `The scheduled consultation slot${localWin.startTimeLabel ? ' (' + localWin.startTimeLabel + (localWin.endTimeLabel ? ' – ' + localWin.endTimeLabel : '') + ')' : ''} has already ended.`,
            'Consultation Slot Ended',
          );
          return;
        }

        const statusRes = await this.consultationService.getStatus(appointmentId);
        if (statusRes.success && statusRes.data) {
          const statusUpper = String(statusRes.data.status || '').toUpperCase();
          if (statusUpper === 'PATIENT_NO_SHOW') {
            this.commonService.isSpinnerVisible.set(false);
            item.sessionStatus = 'completed';
            this.commonService.SwalError(
              `${item.patientName || 'Patient'} has not joined within the waiting period. The appointment was closed.`,
            );
            return;
          }
          if (statusUpper === 'COMPLETED' || statusUpper === 'ENDED' || statusUpper === 'EXPIRED' || statusUpper === 'TIME_EXPIRED') {
            this.commonService.isSpinnerVisible.set(false);
            item.sessionStatus = 'completed';
            this.commonService.SwalWarning('This consultation has already been completed or ended.', 'Consultation Ended');
            return;
          }

          const backendWin = this.callService.evaluateJoinWindow(item, statusRes.data, this.doctorSlotDurationMinutes);
          if (backendWin.state === 'too_early') {
            this.commonService.isSpinnerVisible.set(false);
            this.commonService.SwalWarning(
              `This consultation is booked for ${backendWin.startTimeLabel}${backendWin.endTimeLabel ? ' – ' + backendWin.endTimeLabel : ''}. You can only join at the scheduled start time.`,
              'Consultation Not Started Yet',
            );
            return;
          }
          if (backendWin.state === 'ended') {
            this.commonService.isSpinnerVisible.set(false);
            this.commonService.SwalWarning(
              `The scheduled consultation slot${backendWin.startTimeLabel ? ' (' + backendWin.startTimeLabel + (backendWin.endTimeLabel ? ' – ' + backendWin.endTimeLabel : '') + ')' : ''} has already ended.`,
              'Consultation Slot Ended',
            );
            return;
          }
        }

        [tokenRes, joinRes] = await Promise.all([
          this.consultationService.getDoctorJoinToken(appointmentId),
          this.consultationService.doctorJoin(appointmentId),
        ]);
      }
      this.commonService.isSpinnerVisible.set(false);

      const view = joinRes.data || tokenRes.data?.consultation;
      if (!prescriptionOnly && (!tokenRes.success || !tokenRes.data)) {
        this.commonService.SwalError(tokenRes.message || joinRes.message || 'Unable to join consultation right now.');
        return;
      }

      if (!prescriptionOnly && view?.status === 'PATIENT_NO_SHOW') {
        item.sessionStatus = 'completed';
        this.commonService.SwalError(
          `${item.patientName || 'Patient'} has not joined within the waiting period. The appointment was closed.`,
        );
        return;
      }

      item.sessionStatus = 'started';

      if (!prescriptionOnly && tokenRes.data) {
        await this.callService.startOrFocusCall(item, view, tokenRes.data);
        return;
      }

      this.activeItem = item;
      this.activeView = view;
      this.prescriptionOnlyMode = true;
      this.clinicalNotes = view?.clinicalNotes || item.notesDraft || '';
      this.restoreDraftPrescription(view?.draftPrescription);
      this.roomBanner = `Add prescription for ${item.patientName || 'patient'} (in-person visit).`;
      this.showRoomModal = true;
    } catch (err: unknown) {
      this.commonService.isSpinnerVisible.set(false);
      const message = err instanceof Error ? err.message : 'Unable to start consultation.';
      this.commonService.SwalError(message);
    }
  }

  addMedicineRow(): void {
    this.medicines.push({
      medicineName: '',
      dosage: '500mg',
      frequency: 'Twice Daily',
      durationDays: 5,
      medicationForm: 'Tablet',
    });
  }

  removeMedicineRow(index: number): void {
    if (this.medicines.length > 1) {
      this.medicines.splice(index, 1);
    }
  }

  async saveDraftNotes(): Promise<void> {
    if (!this.activeItem) {
      return;
    }
    const appointmentId = Number(this.activeItem.appointmentId || this.activeItem.id);
    const draft = JSON.stringify({
      medicines: this.medicines,
      testsAndAdvice: this.testsAndAdvice,
      followUpNotes: this.followUpNotes,
    });
    const res = await this.consultationService.saveNotes(appointmentId, this.clinicalNotes, draft);
    if (res.success) {
      this.commonService.ToastSuccess('Prescription draft saved.');
    } else {
      this.commonService.ToastWarning(res.message || 'Could not save draft.');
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

  async finalizePrescriptionAndEnd(): Promise<void> {
    if (!this.activeItem) {
      return;
    }
    await this.saveDraftNotes();
    const validMeds = this.medicines.filter((m) => (m.medicineName || '').trim().length > 0);
    const appointmentId = Number(this.activeItem.appointmentId || this.activeItem.id);
    if (validMeds.length > 0) {
      await this.doctorService.addPrescription({
        appointmentId,
        reportName: this.prescriptionOnlyMode ? 'Prescription' : 'Consultation Prescription',
        description: [this.clinicalNotes, this.testsAndAdvice, this.followUpNotes].filter(Boolean).join('\n'),
        medicines: validMeds,
        uploadDocuments: [],
      });
    }
    if (this.prescriptionOnlyMode) {
      this.activeItem.sessionStatus = 'completed';
      this.commonService.ToastSuccess('Prescription saved successfully.');
    } else {
      await this.consultationService.endConsultation(appointmentId);
      this.activeItem.sessionStatus = 'completed';
      this.commonService.ToastSuccess(`Consultation with ${this.activeItem.patientName || 'patient'} completed.`);
    }
    this.closeRoomModal();
    void this.loadTodayQueue();
  }

  closeRoomModal(): void {
    this.showRoomModal = false;
    this.prescriptionOnlyMode = false;
    this.activeItem = null;
    this.activeView = undefined;
  }
}