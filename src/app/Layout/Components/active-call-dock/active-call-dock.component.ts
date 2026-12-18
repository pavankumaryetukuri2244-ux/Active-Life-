import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { ActiveConsultationCallService } from '../../../services/active-consultation-call.service';
import { DoctorPrescriptionsComponent } from '../../../Pages/DoctorPortal/doctor-prescriptions.component';

@Component({
  selector: 'app-active-call-dock',
  standalone: true,
  imports: [CommonModule, DoctorPrescriptionsComponent],
  template: `
    @if (callService.isActive) {
      <div class="acd-shell">
        <!-- Focused Header: only Video Call <-> Prescriptions + Call Actions -->
        <div class="acd-header">
          <div class="d-flex align-items-center gap-2 min-width-0">
            <span class="acd-live-dot" [class.acd-live-dot-warn]="callService.isReconnecting"></span>
            <strong class="text-truncate" style="font-size: 14px;">
              {{ callService.activeItem?.patientName || callService.activeView?.patientName || 'Consultation' }}
            </strong>
            <span class="acd-mode-pill">{{ callService.isAudioOnly ? 'Audio' : 'Video' }} Live</span>
            @if (callService.remainingTimeLabel) {
              <span
                class="acd-timer-pill"
                [class.acd-timer-warning]="callService.timerWarningLevel === 'warning'"
                [class.acd-timer-critical]="callService.timerWarningLevel === 'critical'"
                title="Video call shuts down automatically when the booked consultation time ends">
                {{ callService.remainingTimeLabel }} left
                @if (callService.bookedDurationMinutes) {
                  ({{ callService.bookedDurationMinutes }}m slot)
                }
              </span>
            }
          </div>

          <div class="acd-mode-switch">
            <button
              type="button"
              class="acd-tab"
              [class.active]="callService.activeRoomTab === 'consultation'"
              (click)="callService.setRoomTab('consultation')">
              Video Call
            </button>
            <button
              type="button"
              class="acd-tab"
              [class.active]="callService.activeRoomTab === 'prescription'"
              (click)="callService.setRoomTab('prescription')">
              Prescriptions
            </button>
          </div>

          <div class="d-flex align-items-center gap-2 flex-shrink-0">
            <button
              type="button"
              class="btn btn-sm btn-success"
              (click)="callService.endAndSaveConsultation()">
              End &amp; save
            </button>
            <button
              type="button"
              class="btn btn-sm btn-outline-light"
              (click)="callService.leaveAndCleanup(true)">
              Close
            </button>
          </div>
        </div>

        @if (callService.roomBanner && callService.activeRoomTab === 'consultation') {
          <div class="acd-banner">
            @if (callService.isReconnecting) {
              <span class="text-warning fw-bold me-1">Reconnecting…</span>
            }
            {{ callService.roomBanner }}
          </div>
        }

        <!-- Body: Fullscreen Video OR Split (Live Video + Prescriptions Module Only) -->
        <div class="acd-body" [class.acd-body-split]="callService.activeRoomTab === 'prescription'">
          <!-- Persistent single Jitsi host: NEVER unmounted while call is active -->
          <div class="acd-jitsi-wrap" [class.acd-jitsi-wrap-side]="callService.activeRoomTab === 'prescription'">
            <div #jitsiDockHost class="acd-jitsi-host"></div>

            <div class="acd-controls">
              <button
                type="button"
                class="btn btn-sm"
                [class.btn-warning]="callService.isMuted"
                [class.btn-light]="!callService.isMuted"
                (click)="callService.toggleMute()">
                {{ callService.isMuted ? 'Unmute' : 'Mute' }}
              </button>

              @if (!callService.isAudioOnly) {
                <button
                  type="button"
                  class="btn btn-sm"
                  [class.btn-warning]="callService.isVideoStopped"
                  [class.btn-light]="!callService.isVideoStopped"
                  (click)="callService.toggleVideo()">
                  {{ callService.isVideoStopped ? 'Camera on' : 'Camera off' }}
                </button>
                @if (callService.activeRoomTab === 'consultation') {
                  <button
                    type="button"
                    class="btn btn-sm"
                    [class.btn-success]="callService.isScreenSharing"
                    [class.btn-light]="!callService.isScreenSharing"
                    (click)="callService.toggleScreenShare()">
                    {{ callService.isScreenSharing ? 'Stop share' : 'Share screen' }}
                  </button>
                }
              }

              @if (callService.activeRoomTab === 'consultation') {
                <button
                  type="button"
                  class="btn btn-sm btn-primary"
                  (click)="callService.setRoomTab('prescription')">
                  Write Prescription
                </button>
              } @else {
                <button
                  type="button"
                  class="btn btn-sm btn-outline-light"
                  (click)="callService.setRoomTab('consultation')">
                  Full Video
                </button>
              }
            </div>
          </div>

          <!-- Prescriptions Module Only (shown alongside live video when activeRoomTab === 'prescription') -->
          @if (callService.activeRoomTab === 'prescription') {
            <div class="acd-rx-pane">
              <app-doctor-prescriptions
                [embeddedInCall]="true"
                (backToVideo)="callService.setRoomTab('consultation')">
              </app-doctor-prescriptions>
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [`
    .acd-shell {
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: #020617;
      display: flex;
      flex-direction: column;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }

    .acd-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 10px 18px;
      background: #0f172a;
      color: #fff;
      border-bottom: 1px solid #1e293b;
    }

    .acd-live-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #22c55e;
      flex-shrink: 0;
      box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.25);
    }

    .acd-live-dot-warn {
      background: #f59e0b;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.25);
    }

    .acd-mode-pill {
      background: rgba(16, 185, 129, 0.16);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.35);
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      white-space: nowrap;
    }

    .acd-timer-pill {
      background: rgba(59, 130, 246, 0.18);
      color: #bfdbfe;
      border: 1px solid rgba(59, 130, 246, 0.4);
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      padding: 2px 10px;
      white-space: nowrap;
    }

    .acd-timer-warning {
      background: rgba(245, 158, 11, 0.2);
      color: #fde68a;
      border-color: rgba(245, 158, 11, 0.45);
    }

    .acd-timer-critical {
      background: rgba(239, 68, 68, 0.25);
      color: #fecaca;
      border-color: rgba(239, 68, 68, 0.6);
    }

    .acd-mode-switch {
      display: flex;
      align-items: center;
      gap: 6px;
      background: #020617;
      padding: 4px;
      border-radius: 10px;
      border: 1px solid #1e293b;
    }

    .acd-tab {
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 13px;
      font-weight: 600;
      padding: 6px 14px;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .acd-tab.active {
      background: #2563eb;
      color: #fff;
    }

    .acd-banner {
      padding: 8px 14px;
      background: #0f172a;
      color: #e2e8f0;
      font-size: 13px;
      text-align: center;
      border-bottom: 1px solid #1e293b;
    }

    .acd-body {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .acd-body-split {
      flex-direction: row;
    }

    .acd-jitsi-wrap {
      flex: 1;
      min-width: 0;
      min-height: 0;
      display: flex;
      flex-direction: column;
      background: #020617;
    }

    .acd-jitsi-wrap-side {
      flex: 1 1 auto;
      min-width: 0;
      border-right: 1px solid #1e293b;
    }

    .acd-jitsi-host {
      position: relative;
      width: 100%;
      flex: 1;
      min-height: 260px;
      background: #000;
      overflow: hidden;
    }

    .acd-controls {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 8px;
      padding: 10px 12px;
      background: #0f172a;
      border-top: 1px solid #1e293b;
    }

    .acd-rx-pane {
      flex: 0 0 420px;
      width: 420px;
      max-width: 42vw;
      min-width: 340px;
      min-height: 0;
      overflow-y: auto;
      background: #f8fafc;
      border-left: 1px solid #cbd5e1;
      padding: 12px 10px 24px;
    }

    @media (max-width: 991px) {
      .acd-body-split {
        flex-direction: column;
      }

      .acd-jitsi-wrap-side {
        flex: 1 1 auto;
        min-height: 240px;
        border-right: none;
        border-bottom: 1px solid #1e293b;
      }

      .acd-rx-pane {
        flex: 0 0 46vh;
        width: 100%;
        max-width: 100%;
        min-width: 100%;
        border-left: none;
      }

      .acd-jitsi-host {
        min-height: 190px;
      }
    }
  `],
})
export class ActiveCallDockComponent implements OnDestroy {
  @ViewChild('jitsiDockHost')
  set jitsiDockHost(el: ElementRef<HTMLDivElement> | undefined) {
    this.callService.registerHostElement(el?.nativeElement);
  }

  constructor(public callService: ActiveConsultationCallService) {}

  ngOnDestroy(): void {
    this.callService.registerHostElement(undefined);
    if (this.callService.isActive) {
      this.callService.leaveAndCleanup(true);
    }
  }
}
