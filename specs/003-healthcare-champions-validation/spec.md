# Feature Specification: Healthcare Champions Phone Validation

## 1. What and Why
The **Healthcare Champions** directory (`/dashboards/healthcare-champions`) requires Indian-format phone numbers matching the backend validation pattern `^\+91[6-9][0-9]{9}$`. Previously, the Phone Number field allowed letters and hyphens to be entered freely without immediate feedback.

## 2. User Scenarios & Acceptance Criteria
- **Scenario 1 (Block Non-Numeric Characters):** Typing or pasting letters or symbols (outside a leading `+`) into **Phone Number (Indian Format) \*** prevents invalid characters from entering the input (`onPhoneKeyPress` + `sanitizePhoneInput`).
- **Scenario 2 (Live Prefix & Digit Feedback):** Entering a country code other than `+91` or a mobile number not starting with `6-9` immediately displays a specific validation error beneath the field (`getLivePhonePrefixError`).
- **Scenario 3 (Normalization & Duplicate Guard):** On blur or submit, valid 10-digit (`8693874875`), `0`-prefixed (`08693874875`), or `91`-prefixed (`918693874875`) values normalize to `+91XXXXXXXXXX`, and duplicate numbers across existing champions are rejected (`checkDuplicatePhone`).

## 3. Functional Requirements
- **FR-1:** Bind `(keypress)="onPhoneKeyPress($event)"`, `inputmode="tel"`, and `maxlength="13"` on the phone `<input>` in `healthcare-champions.component.html`.
- **FR-2:** Sanitize pasted/typed values in `onPhoneInput` via `sanitizePhoneInput()` with prefix-aware length caps (`13` for `+91`, `12` for `91[6-9]`, `11` for `0`, `10` otherwise).
- **FR-3:** Enforce `^\+91[6-9][0-9]{9}$` in `normalizeIndianPhoneNumber()` on blur and form submission.

## 4. Key Entities & Data Model
- `HealthcareChampionForm`: `phoneNumber` normalized to `+91[6-9][0-9]{9}`, validated by `phoneNumberError` and `phoneTouched`.

## 5. Out of Scope
- International non-Indian country dialing codes.
