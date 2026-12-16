# Tasks: Healthcare Champions Phone Validation

## Phase 1: Input Guards & Live Validation
- [x] Task 1.1: Bind `(keypress)="onPhoneKeyPress($event)"`, `inputmode="tel"`, and `maxlength="13"` in `healthcare-champions.component.html`
- [x] Task 1.2: Implement `onPhoneKeyPress`, `sanitizePhoneInput`, and `getLivePhonePrefixError` in `healthcare-champions.component.ts`
- [x] Task 1.3: Enforce `^\+91[6-9][0-9]{9}$` and duplicate detection on input, blur, and `saveChampion()`

## Phase 2: Verification
- [x] Task 2.1: Verify template and TypeScript compilation via `npx ngc -p tsconfig.app.json --noEmit`
