import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  BACKEND_UNREACHABLE_MESSAGE,
  sanitizeApiErrorMessage
} from '../utils/api-error.util';

@Injectable()
export class ApiErrorSanitizerInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      catchError((err: any) => {
        if (err instanceof HttpErrorResponse) {
          const isServerDown = err.status === 0 || err.status === 502 || err.status === 503 || err.status === 504;
          const bodyObj = err.error && typeof err.error === 'object' ? err.error : null;
          const rawBodyMsg = bodyObj?.message || bodyObj?.data?.message || (typeof err.error === 'string' ? err.error : '');
          const cleanMsg = isServerDown
            ? BACKEND_UNREACHABLE_MESSAGE
            : sanitizeApiErrorMessage(rawBodyMsg || err.message, err.status, 'Unable to complete request. Please try again.');

          const safeBody = bodyObj
            ? {
                ...bodyObj,
                message: isServerDown ? cleanMsg : sanitizeApiErrorMessage(bodyObj.message, err.status, cleanMsg),
                ...(bodyObj.data && typeof bodyObj.data === 'object' && bodyObj.data.message
                  ? {
                      data: {
                        ...bodyObj.data,
                        message: isServerDown
                          ? cleanMsg
                          : sanitizeApiErrorMessage(bodyObj.data.message, err.status, cleanMsg)
                      }
                    }
                  : {})
              }
            : { message: cleanMsg };

          const sanitized = new HttpErrorResponse({
            error: safeBody,
            headers: err.headers,
            status: err.status,
            statusText: isServerDown ? 'Service Unavailable' : err.statusText,
            url: undefined
          });

          try {
            Object.defineProperty(sanitized, 'message', {
              value: cleanMsg,
              configurable: true,
              writable: true
            });
          } catch { }

          return throwError(() => sanitized);
        }

        if (err && typeof err === 'object' && typeof err.message === 'string') {
          const cleanMsg = sanitizeApiErrorMessage(err.message, err.status);
          try {
            Object.defineProperty(err, 'message', {
              value: cleanMsg,
              configurable: true,
              writable: true
            });
          } catch { }
        }

        return throwError(() => err);
      })
    );
  }
}
