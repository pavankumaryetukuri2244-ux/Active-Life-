# Feature Specification: Hospital License Governance & Hospital Portal Modules

## 1. What and Why
Hospital Admin (`HOSPITAL_ADMIN`) accounts operate within `HealthHospital` (`/hospital/*`). The portal enforces license validity driven by backend license endpoints, enables doctor lookup/linking/resubmission, limits weekly schedules to the registered hospital, binds prescription options to live backend data, and displays per-patient medical records with an aligned in-page preview modal.

## 2. User Scenarios & Acceptance Criteria
- **Scenario 1 (License Expiring Today / Within 1 Month):** When `POST /doctorservice/api/v1/hospital/license/status` returns `licenseExpired: false` and `warningRequired: true`, `/hospital/dashboard` displays a 10-second auto-closing warning modal showing `License Expires Today` (0 days remaining), `License Expiring Tomorrow` (1 day remaining), or `License Expiring Soon` (in `N` days — within 1 month), with a `Renew License Now` option.
- **Scenario 2 (License Expired Lock):** When `licenseExpired: true` (after the expiry date has passed or if missing), `/hospital/dashboard` shows only the **Renew Hospital License** screen (`POST /doctorservice/api/v1/hospital/license/renewal`), `HospitalLicenseGuard` redirects `/hospital/doctors`, `/hospital/block-dates`, `/hospital/consultations`, `/hospital/weekly-schedule`, `/hospital/patients`, and `/hospital/profile` to `/hospital/dashboard`, and `SidebarComponent` disables all non-dashboard items with a `Locked` pill.
- **Scenario 3 (Doctor Lookup & Submit Linking):** In `HospitalDoctorsComponent`, looking up an existing doctor by registration number (`POST /doctorservice/api/v1/doctors/lookup-by-registration`) auto-fills fields, renders existing photo/documents (`documents` or `documentUrls`), labels the submit CTA as `Submit`, and allows submission without forcing duplicate file re-uploads.
- **Scenario 4 (Rejected Doctor Resubmission):** Rejected doctors display `Profile Rejected` with a `Resubmit Application` button and sync resubmission markers via `DoctorService` so Admin Portal refreshes cleanly.
- **Scenario 5 (Consultations & Prescriptions):** `HospitalConsultationsComponent` populates Prescription `Category` and `Frequency` from `POST /doctorservice/api/v1/master-data/all`, populates `Hospital name` as a dropdown from `WebapiService.GetHospitalAdminProfile()`, omits internal Appointment/Doctor IDs from the modal header, and leaves `Report name` and `Hospital name` blank until chosen.
- **Scenario 6 (Patients & Records):** `HospitalPatientsComponent` filters records per patient via `getPatientRecords()` (matching member/patient IDs and names), renders high-contrast category badges (`#1D4ED8` on `#EFF6FF`), and centers the in-page PDF/image document viewer beside the left sidebar (`left: 256px` / `76px` collapsed) without clipping.

## 3. Functional Requirements
- **FR-1:** Backend `licenseExpired` and `warningRequired` keys are authoritative (`DoctorService.normalizeHospitalLicenseStatus`) and refreshed with `runWithAuthRefresh()`.
- **FR-2:** Any 400/403 hospital API error indicating license expiry immediately marks `hospitalLicenseStatusSubject` as expired (`DoctorService.mapHttpError`).
- **FR-3:** Sidebar footer normalizes legacy `"hospital adin"` typo strings cleanly to `"Hospital Admin"`.
- **FR-4:** Block Dates, Weekly Schedule, and Patients doctor selectors list approved doctors only (`DoctorService.filterApprovedDoctors`).

## 4. Key Entities & Data Model
- `HospitalLicenseStatus`: `licenseExpiry` (`string | null`), `licenseExpired` (`boolean`), `warningRequired` (`boolean`), `licenseDocumentUrl` (`string | null`).
- `PatientDirectoryItem` / `HospitalMedicalRecord`: patient profile, `queueGroup`, `medicalRecords[]` filtered via `patientId` / `memberId` / `familyMemberId` / `patientProfileId` / `patientName`.
- `PrescriptionSubmissionPayload`: `appointmentId`, `doctorId`, `category`, `reportName`, `hospitalName`, `description`, `medicines[]`, `uploadDocuments[]`.

## 5. Out of Scope
- Blocking `DOCTOR` role portals (`/doctor/*`) on hospital license expiry (`/hospital/license/*` endpoints are `HOSPITAL_ADMIN`-only).
- Modifying shared global layout/sidebar SCSS files for page-specific modal alignment.
