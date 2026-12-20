import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CommonService } from './common.service';
import { getTabSessionItem } from '../core/utils/tab-session.util';
import { ServiceResult } from '../core/models/doctor-api.models';

export interface ConsultationView {
  appointmentId: number;
  consultationId: number;
  status: string;
  consultationMode: string;
  doctorName: string;
  patientName: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  durationMinutes?: number;
  slotDurationMinutes?: number;
  remainingSeconds?: number;
  patientPresent: boolean;
  doctorPresent: boolean;
  clinicalNotes?: string;
  draftPrescription?: string;
}

export interface JoinTokenView {
  domain: string;
  roomName: string;
  token?: string;
  expiresAt: string;
  consultationMode: string;
  moderator: boolean;
  consultation: ConsultationView;
}

interface ApiEnvelope<T> {
  success?: boolean;
  status?: string;
  message: string;
  data: T;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI?: new (domain: string, options: Record<string, unknown>) => JitsiExternalApi;
  }
}

export interface JitsiExternalApi {
  dispose(): void;
  executeCommand(command: string, ...args: unknown[]): void;
}

@Injectable({ providedIn: 'root' })
export class ConsultationService {
  private loadedDomains = new Set<string>();

  constructor(
    private http: HttpClient,
    private commonService: CommonService,
  ) {}

  private get baseUrl(): string {
    return `${this.commonService.doctorService.replace(/\/+$/, '')}/consultations`;
  }

  private headers(isDoctorPath = false): HttpHeaders {
    const candidates = isDoctorPath
      ? [
          getTabSessionItem('accessToken'),
          getTabSessionItem('doctor_token'),
          getTabSessionItem('tempDoctorToken'),
        ]
      : [getTabSessionItem('accessToken')];
    const token = (candidates.find((t) => typeof t === 'string' && t.trim().length > 0) || '').trim();
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  private isOk(res: ApiEnvelope<unknown> | null | undefined): boolean {
    if (!res) {
      return false;
    }
    return res.success === true || String(res.status || '').toUpperCase() === 'SUCCESS';
  }

  private async post<T>(path: string, body: Record<string, unknown> = {}): Promise<ServiceResult<T>> {
    const isDoctorPath =
      path.includes('/doctor/') || path.endsWith('/end') || path.endsWith('/notes');
    const url = `${this.baseUrl}${path}`;
    try {
      const res = await firstValueFrom(
        this.http.post<ApiEnvelope<T>>(url, body, { headers: this.headers(isDoctorPath) }),
      );
      return { success: this.isOk(res), message: res?.message || 'OK', data: res?.data };
    } catch (err: unknown) {
      const httpErr = err as { status?: number; error?: { message?: string }; message?: string };
      if (httpErr?.status === 0 && !url.startsWith('/')) {
        try {
          const proxyUrl = `/doctorservice/api/v1/consultations${path}`;
          const res = await firstValueFrom(
            this.http.post<ApiEnvelope<T>>(proxyUrl, body, { headers: this.headers(isDoctorPath) }),
          );
          return { success: this.isOk(res), message: res?.message || 'OK', data: res?.data };
        } catch {
          // fall through
        }
      }
      return {
        success: false,
        message: httpErr?.error?.message || httpErr?.message || 'Request failed',
      };
    }
  }

  private async get<T>(path: string, forDoctor = false): Promise<ServiceResult<T>> {
    const url = `${this.baseUrl}${path}`;
    try {
      const res = await firstValueFrom(
        this.http.get<ApiEnvelope<T>>(url, { headers: this.headers(forDoctor) }),
      );
      return { success: this.isOk(res), message: res?.message || 'OK', data: res?.data };
    } catch (err: unknown) {
      const httpErr = err as { status?: number; error?: { message?: string }; message?: string };
      if (httpErr?.status === 0 && !url.startsWith('/')) {
        try {
          const proxyUrl = `/doctorservice/api/v1/consultations${path}`;
          const res = await firstValueFrom(
            this.http.get<ApiEnvelope<T>>(proxyUrl, { headers: this.headers(forDoctor) }),
          );
          return { success: this.isOk(res), message: res?.message || 'OK', data: res?.data };
        } catch {
          // fall through
        }
      }
      return {
        success: false,
        message: httpErr?.error?.message || httpErr?.message || 'Request failed',
      };
    }
  }

  getStatus(appointmentId: number, forDoctor = false): Promise<ServiceResult<ConsultationView>> {
    return this.get<ConsultationView>(`/${appointmentId}/status`, forDoctor);
  }

  getDoctorJoinToken(appointmentId: number): Promise<ServiceResult<JoinTokenView>> {
    return this.post<JoinTokenView>(`/${appointmentId}/doctor/join-token`);
  }

  doctorJoin(appointmentId: number): Promise<ServiceResult<ConsultationView>> {
    return this.post<ConsultationView>(`/${appointmentId}/doctor/join`);
  }

  doctorLeave(appointmentId: number, reason?: 'LEAVE' | 'INTERRUPTED'): Promise<ServiceResult<ConsultationView>> {
    const suffix = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    return this.post<ConsultationView>(`/${appointmentId}/doctor/leave${suffix}`);
  }

  endConsultation(appointmentId: number): Promise<ServiceResult<ConsultationView>> {
    return this.post<ConsultationView>(`/${appointmentId}/end`);
  }

  saveNotes(
    appointmentId: number,
    clinicalNotes: string,
    draftPrescription: string,
  ): Promise<ServiceResult<ConsultationView>> {
    return this.post<ConsultationView>(`/${appointmentId}/notes`, {
      clinicalNotes,
      draftPrescription,
    });
  }

  async loadExternalApi(domain: string): Promise<void> {
    if (window.JitsiMeetExternalAPI) {
      return;
    }
    const cleanDomain = (domain || 'meet.activelifedeveloper.com')
      .replace(/^https?:\/\//, '')
      .replace(/\/+$/, '');
    if (this.loadedDomains.has(cleanDomain) && window.JitsiMeetExternalAPI) {
      return;
    }
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `https://${cleanDomain}/external_api.js`;
      script.async = true;
      script.onload = () => {
        this.loadedDomains.add(cleanDomain);
        resolve();
      };
      script.onerror = () => reject(new Error(`Could not load Jitsi Meet from ${cleanDomain}`));
      document.head.appendChild(script);
    });
  }

  createMeeting(
    parentNode: HTMLElement,
    opts: {
      domain: string;
      roomName: string;
      displayName: string;
      jwt?: string;
      audioOnly: boolean;
    },
  ): JitsiExternalApi {
    const JitsiApi = window.JitsiMeetExternalAPI;
    if (!JitsiApi) {
      throw new Error('Jitsi Meet SDK is not loaded.');
    }
    parentNode.replaceChildren();
    const cleanDomain = opts.domain.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const config: Record<string, unknown> = {
      roomName: opts.roomName,
      parentNode,
      width: '100%',
      height: '100%',
      userInfo: { displayName: opts.displayName },
      configOverwrite: {
        prejoinPageEnabled: false,
        disableDeepLinking: true,
        startWithAudioMuted: false,
        startWithVideoMuted: opts.audioOnly,
        startAudioOnly: opts.audioOnly,
        disableScreensharing: false,
        desktopSharingEnabled: true,
      },
      interfaceConfigOverwrite: {
        SHOW_JITSI_WATERMARK: false,
        SHOW_WATERMARK_FOR_GUESTS: false,
        SHOW_BRAND_WATERMARK: false,
        SHOW_POWERED_BY: false,
        MOBILE_APP_PROMO: false,
        TOOLBAR_BUTTONS: [
          'microphone',
          'camera',
          'desktop',
          'fullscreen',
          'hangup',
          'tileview',
          'settings',
        ],
      },
    };
    if (opts.jwt) {
      config['jwt'] = opts.jwt;
    }
    return new JitsiApi(cleanDomain, config);
  }
}