import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FALLBACK_DOCTOR_AUTH_TOKEN } from '../models/doctor-api.models';

@Injectable()
export class DoctorAuthInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isDoctorEndpoint =
      req.url.includes('doctorservice') ||
      req.url.includes(':8098') ||
      req.url.includes('healthappdashboard') ||
      req.url.includes(':8095');

    if (!isDoctorEndpoint) {
      return next.handle(req);
    }

    const isRegisterEndpoint =
      req.url.includes('doctors/register') ||
      req.url.includes('register-password') ||
      req.url.includes('reset-password') ||
      req.url.includes('doctor/register') ||
      req.url.includes('doctor-registration') ||
      req.url.includes('verify-otp') ||
      req.url.includes('send-otp');

    let token = (
      localStorage.getItem('tempDoctorToken') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('doctor_token') ||
      sessionStorage.getItem('accessToken') ||
      ''
    ).trim();

    // Only inject fallback token for read-only master data endpoints if no token exists, NEVER for doctor profile registration!
    if (!token && req.url.includes('master-data')) {
      token = FALLBACK_DOCTOR_AUTH_TOKEN;
    }

    let clonedRequest = req;
    if (token && !req.headers.has('Authorization')) {
      clonedRequest = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(clonedRequest).pipe(
      catchError((error: HttpErrorResponse) => {
        // Never trigger sessionExpired redirect during the registration / profile creation flow
        if (isRegisterEndpoint) {
          return throwError(() => error);
        }

        const userRole = (localStorage.getItem('userRole') || '').trim().toUpperCase();
        if (error.status === 401 && userRole === 'DOCTOR') {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('doctor_token');
          localStorage.setItem('isLoggedIn', 'false');
          localStorage.removeItem('userRole');
          localStorage.removeItem('doctorPortalState');
          localStorage.removeItem('doctorMobile');
          localStorage.removeItem('doctorCountryCode');
          this.router.navigate(['/pages/login-boxed'], {
            queryParams: { sessionExpired: 'true' }
          });
        }
        return throwError(() => error);
      })
    );
  }
}
