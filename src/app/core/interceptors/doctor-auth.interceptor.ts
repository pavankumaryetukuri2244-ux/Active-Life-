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
import { clearTabSession, getTabSessionItem, setTabSessionItem } from '../utils/tab-session.util';

@Injectable()
export class DoctorAuthInterceptor implements HttpInterceptor {
  constructor(private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const isDoctorEndpoint =
      req.url.includes('doctorservice') ||
      req.url.includes(':8098') ||
      req.url.includes('healthappdashboard') ||
      req.url.includes(':8095');

    if (!isDoctorEndpoint || req.url.includes('master-data')) {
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

    const userRoleHeader = (getTabSessionItem('userRole') || '').trim().toUpperCase();
    const isHospitalRoute = typeof window !== 'undefined' && window.location?.pathname?.startsWith('/hospital');
    const primaryToken = (getTabSessionItem('accessToken') || '').trim();
    const hospitalToken = (getTabSessionItem('hospitalAccessToken') || '').trim();
    const token = (
      ((userRoleHeader === 'HOSPITAL_ADMIN' || isHospitalRoute) && hospitalToken.length > 20 ? hospitalToken : '') ||
      primaryToken ||
      hospitalToken ||
      getTabSessionItem('tempDoctorToken') ||
      getTabSessionItem('doctor_token') ||
      ''
    ).trim();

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

        const isMediaAssetRequest = /\/uploads\//i.test(req.url);
        const userRole = (getTabSessionItem('userRole') || '').trim().toUpperCase();
        if (error.status === 401 && userRole === 'DOCTOR' && !isMediaAssetRequest) {
          clearTabSession();
          setTabSessionItem('isLoggedIn', 'false');
          this.router.navigate(['/pages/login-boxed'], {
            queryParams: { sessionExpired: 'true' }
          });
        }
        return throwError(() => error);
      })
    );
  }
}
