# Feature Specification: Multi-Portal Authentication & Onboarding

## 1. What and Why
Active Life supports three distinct user portals (**Admin**, **Doctor**, and **Hospital Admin**) sharing a unified entry experience while maintaining strict role separation, reliable backend onboarding status synchronization, and public pre-login registration for Hospitals.

## 2. User Scenarios & Acceptance Criteria
- **Scenario 1 (Multi-Portal Login):** Users switch between `Admin`, `Doctor`, and `Hospital` tabs on `/pages/login-boxed`. Each tab renders portal-specific credentials and routes authenticated users to `/dashboards/analytics`, `/doctor/dashboard`, or `/hospital/dashboard`.
- **Scenario 2 (Doctor Onboarding Sync Across Portals):** When a Doctor who already submitted their profile in the User Portal signs in via `LoginDoctorPassword` (`/userservice/v1/auth/login/verify-password`), the Web Portal fetches `POST /doctorservice/api/v1/doctors/getProfile` using the fresh `accessToken` (`handleDoctorLoginResponse`) and displays the **Submitted / Pending Verification** card (`docRegStep = 'submitted'`), **Resubmit** form (`REJECTED`), or **Dashboard** (`APPROVED`), instead of reopening a blank profile form.
- **Scenario 3 (Doctor & Hospital Password Reset):** Clicking Forgot Password in Doctor or Hospital login renders a blurred Medical Blue card matching `/pages/forgot-password-boxed` (`phone` -> `otp` -> `password`), preserving strict role/password rules and requiring manual sign-in afterwards.
- **Scenario 4 (Admin Forgot Password):** `/pages/forgot-password-boxed` uses the blurred Medical Blue healthcare backdrop (`assets/images/login-healthcare-bg.jpg`) without Doctor password-reset links.
- **Scenario 5 (Hospital Registration & Public Master Data):** `/pages/hospital-register` fetches hospitals unauthenticated via `POST /doctorservice/api/v1/master-data/all` (`DoctorService.fetchMasterDataAll`, bypassed from JWT injection in `DoctorAuthInterceptor`) and renders a searchable **Hospital Name** dropdown (`HospitalRegisterComponent`).

## 3. Functional Requirements
- **FR-1:** `DoctorAuthInterceptor` must not attach `Authorization` headers or expired fallback tokens to `master-data` requests.
- **FR-2:** `DoctorService.getMasterDataHospitals()` must deduplicate returned hospital names and expose `fetchMasterDataAll()` with `withCredentials: false`.
- **FR-3:** `LoginBoxedComponent` must call `DoctorService.getProfile(null, accessToken)` during Doctor login and live approval checks (`checkDoctorApprovalStatus`, `checkDoctorApprovalStatusInModal`).
- **FR-4:** `HospitalRegisterComponent` must provide a searchable dropdown filtering `masterHospitals` from `/master-data/all` with zero hardcoded hospital entries.
- **FR-5:** `LoginBoxedComponent` must clear stale hospital license cache (`DoctorService.clearHospitalLicenseStatus()`) before navigating on Hospital Admin sign-in.

## 4. Key Entities & Data Model
- `DoctorProfileData`: `id`, `fullName`, `mobileNumber`, `registrationNumber`, `registrationStatus` (`APPROVED` | `PENDING` | `UNDER_REVIEW` | `REJECTED` | `NOT_REGISTERED` | `REGISTERED`), `isProfileVerified`, `isProfileComplete`, `rejectionReason`.
- `MasterDataResponse`: `hospitals` (`id`, `hospitalName`, `location`), `specializations`, `departments`, `qualifications`, `registrationCouncils`, `consultationModes`, `slotDurations`, `frequencies`, `medicationForms`.

## 5. Out of Scope
- Hardcoded hospital master lists or fallback mock authentication tokens.
- Modifying Keycloak/backend authentication rules from frontend code.
