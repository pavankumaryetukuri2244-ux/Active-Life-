# Technical Implementation Plan: Hospital License Governance & Hospital Portal Modules

## 1. Technical Stack & Dependencies
- Components: `HospitalPortalComponent`, `HospitalDoctorsComponent`, `HospitalBlockDatesComponent`, `HospitalConsultationsComponent`, `HospitalWeeklyScheduleComponent`, `HospitalPatientsComponent`, `SidebarComponent`
- Guards & Services: `HospitalLicenseGuard`, `DoctorService`, `WebapiService`, `CommonService`
- Routing: `src/app/app-routing.module.ts`

## 2. Architecture & Design Blueprint
1. **License Enforcement Flow:**
   `HospitalPortalComponent.ngOnInit` & `SidebarComponent.ngOnInit` & `HospitalLicenseGuard.canActivate` -> `DoctorService.getHospitalLicenseStatus(true)` -> updates `hospitalLicenseStatusSubject` -> dashboard displays 10s countdown warning (`warningRequired`) or Renewal-only gate (`licenseExpired`), while `SidebarComponent` locks non-home routes.
2. **Prescription Master & Profile Binding:**
   `HospitalConsultationsComponent` loads `DoctorService.getPrescriptionMasterData()` (`/master-data/all`) for `categoryOptions` + `frequencyOptions`, and `WebapiService.GetHospitalAdminProfile()` for `hospitalOptions`.
3. **Patient Record Filtering & Document Preview:**
   `HospitalPatientsComponent` runs `getPatientRecords()` on `selectedPatient.medicalRecords` and renders `.hp-doc-backdrop` anchored at `left: 256px` (or `76px` in `:host-context(.closed-sidebar...)`, `0` on `< 992px`) inside its own component styles.

## 3. Constitution Check
- [x] Principle 1: Strict Architectural Separation satisfied (`DoctorService` and `WebapiService` own all HTTP calls).
- [x] Principle 2: Defensive Authentication & Role Scoping satisfied (`HospitalLicenseGuard` + token refresh).
- [x] Principle 3: Design Tokens & Visual Hierarchy satisfied (high-contrast pills `#EFF6FF`/`#1D4ED8`, centered preview modal).
- [x] Principle 4: Memory Safety & Reactive Best Practices satisfied (`clearWarningTimers`, `searchSub.unsubscribe`, object URL revocation).
- [x] Principle 5: Backward Compatibility & Proxy Discipline satisfied.

## 4. File Changes & Impact Matrix
- **Modify:** `src/app/services/doctor.service.ts`
- **Modify:** `src/app/hospital-license.guard.ts`
- **Modify:** `src/app/Layout/Components/sidebar/sidebar.component.ts` & `.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-portal.component.ts` & `.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-doctors.component.ts` & `.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-consultations.component.ts` & `.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-weekly-schedule.component.ts` & `.html`
- **Modify:** `src/app/Pages/HospitalPortal/hospital-patients.component.ts` & `.html`
