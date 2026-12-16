# Tasks: Multi-Portal Authentication & Onboarding

## Phase 1: Service & Interceptor Hardening
- [x] Task 1.1: Bypass `Authorization` / `FALLBACK_DOCTOR_AUTH_TOKEN` injection for `master-data` URLs in `DoctorAuthInterceptor`
- [x] Task 1.2: Implement `DoctorService.fetchMasterDataAll()` (`withCredentials: false`, CORS/405 fallbacks) and hospital deduplication in `getMasterDataHospitals()`
- [x] Task 1.3: Add `tokenOverride` support to `DoctorService.getProfile()` for pre-session login verification

## Phase 2: Auth & Reset UI Alignment
- [x] Task 2.1: Integrate `DoctorService.getProfile()` into `handleDoctorLoginResponse()`, `checkDoctorApprovalStatus()`, and `checkDoctorApprovalStatusInModal()`
- [x] Task 2.2: Match Doctor & Hospital password reset screens in `LoginBoxedComponent` to Admin `ForgotPasswordBoxedComponent` (blurred Medical Blue backdrop, clean card steps, no mobile icon or badge clutter)
- [x] Task 2.3: Update `ForgotPasswordBoxedComponent` to blurred Medical Blue backdrop and remove the Doctor password reset link

## Phase 3: Public Hospital Registration
- [x] Task 3.1: Replace native `<select>` for `Hospital Name *` in `HospitalRegisterComponent` with searchable dropdown (`filteredMasterHospitals`, `toggleHospitalDropdown`, `selectMasterHospital`)
- [x] Task 3.2: Clear `[disabled]` reactive form warning and verify compilation with `npx ngc -p tsconfig.app.json --noEmit`
