# Tasks: Hospital License Governance & Hospital Portal Modules

## Phase 1: License Lifecycle & Module Locking
- [x] Task 1.1: Normalize backend `licenseExpired` & `warningRequired` keys in `DoctorService` with token refresh and HTTP error license sync
- [x] Task 1.2: Implement dynamic `License Expires Today` / `License Expiring Tomorrow` / `License Expiring Soon` 10s warning copy in `HospitalPortalComponent`
- [x] Task 1.3: Harden `HospitalLicenseGuard` and `SidebarComponent` module locking (`pointer-events: none`, `Locked` badge)
- [x] Task 1.4: Normalize `"hospital adin"` display string to `"Hospital Admin"` in sidebar, login, and hospital profile

## Phase 2: Doctors, Schedule & Prescriptions
- [x] Task 2.1: Rename existing-doctor link CTA to `Submit`, map `documentUrls`, and exempt `isExistingDoctorMatch` from redundant file re-upload blocking
- [x] Task 2.2: Implement Prescription `Category` and `Frequency` master-data binding (`getPrescriptionMasterData`), profile-driven `Hospital name` dropdown, blank defaults, and clean header without internal IDs

## Phase 3: Patients & Records
- [x] Task 3.1: Add `getPatientRecords()` per-patient filtering and high-contrast category pills in `HospitalPatientsComponent`
- [x] Task 3.2: Align `.hp-doc-backdrop` medical record viewer beside the sidebar without modifying layout modules
- [x] Task 3.3: Verify template & TypeScript compilation with `npx ngc -p tsconfig.app.json --noEmit`
