import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CommonService } from '../../services/common.service';
import { DoctorService } from '../../services/doctor.service';
import {
  ConsultationRecord,
  PrescriptionMedicineInput,
} from '../../core/models/doctor-api.models';
import {
  ConsultationService,
  ConsultationView,
  JoinTokenView,
  JitsiExternalApi,
} from '../../services/consultation.service';

export interface ConsultationViewItem extends ConsultationRecord {
  sessionStatus: 'waiting' | 'started' | 'paused' | 'completed';
  notesDraft: string;
}

@Component({
  selector: 'app-doctor-consult',
  templateUrl: './doctor-consult.component.html',
  styleUrls: ['./doctor-consult.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
})
export class DoctorConsultComponent implements OnInit, OnDestroy {
  @ViewChild('jitsiDoctorHost', { static: false }) jitsiDoctorHost?: ElementRef<HTMLDivElement>;

  queue: ConsultationViewItem[] = [];
  isLoading = true;
  errorMessage = '';
  statusToast = '';

  showRoomModal = false;
  prescriptionOnlyMode = false;
  activeRoomTab: 'consultation' | 'prescription' = 'consultation';
  activeItem: ConsultationViewItem | null = null;
  activeView?: ConsultationView;
  roomBanner = '';
  isMuted = false;
  isVideoStopped = false;
  isAudioOnly = false;
  isReconnecting = false;
  isScreenSharing = false;

  clinicalNotes = '';
  testsAndAdvice = '';
  followUpNotes = '';
  medicines: PrescriptionMedicineInput[] = [
    {
      medicineName: '',
      dosage: '1-0-1',
      frequency: 'TWICE_DAILY',
      durationDays: 5,
      medicationForm: 'TABLET',
    },
  ];

  private jitsiApi?: JitsiExternalApi;
  private jitsiStarted = false;
  private pendingTokenData?: JoinTokenView;
  private statusPollInterval?: ReturnType<typeof setInterval>;
  private readonly offlineHandler = () => this.handleOffline();
  private readonly onlineHandler = () => void this.handleOnline();

  constructor(
    private route: ActivatedRoute,
    public commonService: CommonService,
    private doctorService: DoctorService,
    private consultationService: ConsultationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    void this.loadTodayQueue();
  }

  ngOnDestroy(): void {
    this.cleanupRoom();
  }

  async loadTodayQueue(): Promise<void> {
    this.isLoading = true;
    this.errorMessage = '';
    this.commonService.isSpinnerVisible.set(true);

    const res = await this.doctorService.getTodayConsultations();
    if (res.success && Array.isArray(res.data) && res.data.length > 0) {
      this.queue = res.data.map((item) => this.mapToViewItem(item));
      this.finishQueueLoad();
      return;
    }

    const dashRes = await this.doctorService.getConsultationsDashboard();
    if (dashRes.success && dashRes.data) {
      const merged = [
        ...(Array.isArray(dashRes.data.upcoming) ? dashRes.data.upcoming : []),
        ...(Array.isArray(dashRes.data.completed) ? dashRes.data.completed : []),
      ];
      if (merged.length > 0) {
        this.queue = merged.map((item) => this.mapToViewItem(item));
        this.finishQueueLoad();
        return;
      }
    }

    this.queue = [];
    this.finishQueueLoad();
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

  private mapToViewItem(item: ConsultationRecord): ConsultationViewItem {
    const statusUpper = (item.status || '').toUpperCase();
    const sessionStatus: ConsultationViewItem['sessionStatus'] =
      statusUpper === 'COMPLETED' ? 'completed' : statusUpper === 'ACTIVE' ? 'started' : 'waiting';
    return {
      ...item,
      sessionStatus,
      notesDraft: item.diagnosisNotes || '',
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
      this.activeItem = item;
      this.activeView = view;
      this.prescriptionOnlyMode = prescriptionOnly;
      this.activeRoomTab = prescriptionOnly ? 'prescription' : 'consultation';
      this.isAudioOnly = (view?.consultationMode || item.consultationMode || '').toUpperCase() === 'AUDIO';
      this.isVideoStopped = this.isAudioOnly;
      this.isMuted = false;
      this.isReconnecting = false;
      this.clinicalNotes = view?.clinicalNotes || item.notesDraft || '';
      this.restoreDraftPrescription(view?.draftPrescription);
      this.roomBanner = prescriptionOnly
        ? `Add prescription for ${item.patientName || 'patient'} (in-person visit).`
        : view?.patientPresent
          ? `${item.patientName || 'Patient'} is in the consultation.`
          : `Waiting for ${item.patientName || 'patient'} to join...`;

      this.pendingTokenData = prescriptionOnly ? undefined : tokenRes.data;
      this.showRoomModal = true;
      if (!prescriptionOnly) {
        window.addEventListener('offline', this.offlineHandler);
        window.addEventListener('online', this.onlineHandler);
      }
      this.cdr.detectChanges();

      if (!prescriptionOnly) {
        setTimeout(() => void this.mountDoctorJitsi(), 50);
        this.startRoomPolling(appointmentId);
      }
    } catch (err: unknown) {
      this.commonService.isSpinnerVisible.set(false);
      const message = err instanceof Error ? err.message : 'Unable to start consultation.';
      this.commonService.SwalError(message);
    }
  }

  setRoomTab(tab: 'consultation' | 'prescription'): void {
    this.activeRoomTab = tab;
  }

  private async mountDoctorJitsi(): Promise<void> {
    if (this.jitsiStarted || !this.pendingTokenData) {
      return;
    }
    if (!this.jitsiDoctorHost?.nativeElement) {
      return;
    }
    try {
      await this.consultationService.loadExternalApi(this.pendingTokenData.domain);
      if (this.jitsiStarted || !this.jitsiDoctorHost?.nativeElement) {
        return;
      }
      this.jitsiStarted = true;
      this.jitsiApi = this.consultationService.createMeeting(this.jitsiDoctorHost.nativeElement, {
        domain: this.pendingTokenData.domain,
        roomName: this.pendingTokenData.roomName,
        displayName: this.activeView?.doctorName || 'Doctor',
        jwt: this.pendingTokenData.token,
        audioOnly: this.isAudioOnly,
      });
    } catch (err: unknown) {
      this.jitsiStarted = false;
      this.jitsiApi = undefined;
      const message = err instanceof Error ? err.message : 'Unable to start video room.';
      this.roomBanner = message;
    }
  }

  private startRoomPolling(appointmentId: number): void {
    this.stopRoomPolling();
    this.statusPollInterval = setInterval(async () => {
      const res = await this.consultationService.getStatus(appointmentId);
      if (!res.success || !res.data) {
        return;
      }
      const view = res.data;
      this.activeView = view;
      if (view.status === 'PATIENT_NO_SHOW') {
        this.closeRoomModal();
        if (this.activeItem) {
          this.activeItem.sessionStatus = 'completed';
        }
        this.commonService.SwalError(
          `${view.patientName || 'The patient'} has not joined within the waiting period.`,
        );
        return;
      }
      this.roomBanner = view.patientPresent
        ? `${view.patientName || 'Patient'} has joined the consultation.`
        : `Waiting for ${view.patientName || 'patient'} to join...`;
      this.cdr.detectChanges();
    }, 5000);
  }

  private stopRoomPolling(): void {
    if (this.statusPollInterval) {
      clearInterval(this.statusPollInterval);
      this.statusPollInterval = undefined;
    }
  }

  private handleOffline(): void {
    this.isReconnecting = true;
    this.roomBanner =
      'Connection interrupted. Please check your internet and stay on this page to rejoin.';
    if (this.activeItem?.appointmentId || this.activeItem?.id) {
      void this.consultationService.doctorLeave(Number(this.activeItem.appointmentId || this.activeItem.id));
    }
    this.cdr.detectChanges();
  }

  private async handleOnline(): Promise<void> {
    if (!this.showRoomModal || !this.activeItem) {
      return;
    }
    const appointmentId = Number(this.activeItem.appointmentId || this.activeItem.id);
    this.isReconnecting = true;
    this.roomBanner = 'Reconnecting to consultation...';
    try {
      if (this.jitsiApi) {
        try {
          this.jitsiApi.dispose();
        } catch {
          // ignore
        }
      }
      this.jitsiApi = undefined;
      this.jitsiStarted = false;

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
    this.cdr.detectChanges();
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
    this.medicines.push({
      medicineName: '',
      dosage: '1-0-1',
      frequency: 'TWICE_DAILY',
      durationDays: 5,
      medicationForm: 'TABLET',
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
    const appointmentId = Number(this.activeItem?.appointmentId || this.activeItem?.id);
    const wasPrescriptionOnly = this.prescriptionOnlyMode;
    this.cleanupRoom();
    this.showRoomModal = false;
    this.prescriptionOnlyMode = false;
    if (!wasPrescriptionOnly && appointmentId && this.activeItem?.sessionStatus !== 'completed') {
      void this.consultationService.doctorLeave(appointmentId);
    }
    this.activeItem = null;
    this.activeView = undefined;
  }

  private cleanupRoom(): void {
    this.stopRoomPolling();
    window.removeEventListener('offline', this.offlineHandler);
    window.removeEventListener('online', this.onlineHandler);
    if (this.jitsiApi) {
      try {
        this.jitsiApi.dispose();
      } catch {
        // ignore
      }
    }
    this.jitsiApi = undefined;
    this.jitsiStarted = false;
    this.pendingTokenData = undefined;
  }
}