# Technical Implementation Plan: Multi-Portal Authentication & Onboarding

## 1. Technical Stack & Dependencies
- Components: `LoginBoxedComponent`, `ForgotPasswordBoxedComponent`, `HospitalRegisterComponent`
- Services & Interceptors: `WebapiService`, `DoctorService`, `DoctorAuthInterceptor`, `StorageService`, `AuthGuard`
- Styling: Medical Blue gradient (`#0369A1` / `#0284C7` / `#0EA5E9`), `assets/images/login-healthcare-bg.jpg`, Bootstrap 5.3

## 2. Architecture & Design Blueprint
1. **Doctor Login Sync Flow:**
   `LoginDoctorPassword` (`/userservice/v1/auth/login/verify-password`) -> `handleDoctorLoginResponse` -> `DoctorService.getProfile(null, accessToken)` (`/doctorservice/api/v1/doctors/getProfile`) -> `evaluateDoctorStatus` -> routes to `APPROVED` (`/doctor/dashboard`), `REJECTED` (pre-filled modal), `PENDING` (`submitted` card), or `NOT_REGISTERED` (blank setup).
2. **Public Master Data Flow:**
   `HospitalRegisterComponent.loadMasterHospitals` -> `DoctorService.getMasterDataHospitals` -> `fetchMasterDataAll` (`withCredentials: false`, no `Authorization` header) -> `DoctorAuthInterceptor` bypasses `master-data` -> deduplicated searchable dropdown.
3. **Password Reset Unified UI:**
   `login-boxed.component.html` switches `.login-bg` to `.forgot-mode` (blurred backdrop) and renders the 3-step clean white reset card (`phone` -> `otp` -> `password`) matching `ForgotPasswordBoxedComponent`.

## 3. Constitution Check
- [x] Principle 1: Strict Architectural Separation satisfied (`DoctorService` & `WebapiService` handle all HTTP I/O).
- [x] Principle 2: Defensive Authentication & Role Scoping satisfied (`DoctorAuthInterceptor`, `StorageService`, `AuthGuard`).
- [x] Principle 3: Design Tokens & Visual Hierarchy satisfied (Medical Blue backdrop, frosted `HealthFamily` pill, component style budget < 25 kB).
- [x] Principle 4: Memory Safety & Reactive Best Practices satisfied (`ngOnDestroy`, timer cleanup, outside-click listeners).
- [x] Principle 5: Backward Compatibility & Proxy Discipline satisfied (`proxy.conf.json` + `environment.ts`).

## 4. File Changes & Impact Matrix
- **Modify:** `src/app/Pages/UserPages/login-boxed/login-boxed.component.ts`
- **Modify:** `src/app/Pages/UserPages/login-boxed/login-boxed.component.html`
- **Modify:** `src/app/Pages/UserPages/forgot-password-boxed/forgot-password-boxed.component.ts`
- **Modify:** `src/app/Pages/UserPages/forgot-password-boxed/forgot-password-boxed.component.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-register.component.ts`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-register.component.html`
- **Modify:** `src/app/services/doctor.service.ts`
- **Modify:** `src/app/core/interceptors/doctor-auth.interceptor.ts`
