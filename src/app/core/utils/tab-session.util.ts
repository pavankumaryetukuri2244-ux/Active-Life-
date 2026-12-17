/**
 * Per-tab session storage helpers.
 * Uses `sessionStorage` (scoped to each browser tab) instead of `localStorage`
 * (shared across all tabs on the same origin) so multiple portals
 * (Admin, Doctor, Hospital Admin) stay isolated when opened simultaneously
 * in different tabs and across page refreshes.
 */

export const TAB_SESSION_KEYS: readonly string[] = [
  'isLoggedIn',
  'accessToken',
  'refreshToken',
  'tokenType',
  'expiresIn',
  'refreshExpiresIn',
  'userRole',
  'adminEmail',
  'adminProfile',
  'lastKnownPassword',
  'hospitalAccessToken',
  'hospitalPortalState',
  'hospitalId',
  'employeeId',
  'hospitalName',
  'hospitalAdminName',
  'hospitalAdminMobile',
  'hospitalCountryCode',
  'doctorPortalState',
  'doctorMobile',
  'doctorCountryCode',
  'doctorLoginExpiresIn',
  'tempDoctorToken',
  'doctor_token'
];

export function getTabSessionItem(key: string): string | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage.getItem(key);
    }
  } catch { }
  return null;
}

export function setTabSessionItem(key: string, value: string): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(key, value);
    }
  } catch { }
  // Remove any legacy shared copy from localStorage so it cannot contaminate other tabs
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch { }
}

export function removeTabSessionItem(key: string): void {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(key);
    }
  } catch { }
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  } catch { }
}

export function clearLegacySharedSessionKeys(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    TAB_SESSION_KEYS.forEach(k => {
      try {
        localStorage.removeItem(k);
      } catch { }
    });
  } catch { }
}

export function clearTabSession(keys: readonly string[] = TAB_SESSION_KEYS): void {
  keys.forEach(k => removeTabSessionItem(k));
}
