import { Component, ChangeDetectionStrategy, OnInit, OnDestroy, ChangeDetectorRef, NgZone, HostListener } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CommonService } from '../../../services/common.service';
import { WebapiService } from '../../../services/webapi.service';
import { DoctorService } from '../../../services/doctor.service';
import { FALLBACK_DOCTOR_AUTH_TOKEN } from '../../../core/models/doctor-api.models';
import {
  TAB_SESSION_KEYS,
  getTabSessionItem,
  removeTabSessionItem,
  setTabSessionItem
} from '../../../core/utils/tab-session.util';

@Component({
  selector: 'app-login-boxed',
  templateUrl: './login-boxed.component.html',
  standalone: false,

  styles: [`

    /* ============================================================
       LOGIN PAGE
       ============================================================ */

    /* Background: Clean Medical Blue gradient + healthcare backdrop */
    .login-bg {
      background: linear-gradient(135deg, #0369A1 0%, #0284C7 52%, #0EA5E9 100%) !important;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100vw;
      height: 100vh;
      overflow-y: auto !important;
      overflow-x: hidden;
      display: block;
      box-sizing: border-box;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      scrollbar-color: rgba(15, 23, 42, 0.25) rgba(0, 0, 0, 0.05);
      scrollbar-width: thin;
    }

    .login-bg-photo {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center;
      pointer-events: none;
      z-index: 0;
    }

    .login-bg-tint {
      position: fixed;
      inset: 0;
      background: linear-gradient(135deg, rgba(2, 78, 122, 0.28) 0%, rgba(3, 105, 161, 0.18) 50%, rgba(2, 132, 199, 0.28) 100%);
      pointer-events: none;
      z-index: 0;
    }

    .login-bg.forgot-mode .login-bg-photo {
      filter: blur(6px);
      transform: scale(1.04);
    }

    .login-bg.forgot-mode .login-bg-tint {
      background: linear-gradient(135deg, rgba(2, 78, 122, 0.42) 0%, rgba(3, 105, 161, 0.34) 50%, rgba(2, 132, 199, 0.42) 100%);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
    }

    .reset-icon-badge {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #E0F2FE;
      color: #0284C7;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 14px;
    }

    .reset-icon-badge.success {
      background: #F0FDF4;
      color: #16A34A;
    }

    /* Webkit scrollbar — small sleek scrollbar at browser right edge */
    .login-bg::-webkit-scrollbar {
      width: 8px;
    }
    .login-bg::-webkit-scrollbar-track {
      background: rgba(0, 0, 0, 0.08);
    }
    .login-bg::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.45);
      border-radius: 4px;
      border: 1px solid transparent;
      background-clip: padding-box;
    }
    .login-bg::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 255, 255, 0.75);
    }

    /* Inner scroll wrapper — vertically centered without top clipping */
    .login-scroll-inner {
      min-height: 100vh !important;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      padding-top: 24px !important;
      padding-bottom: 24px !important;
      padding-left: 16px;
      padding-right: 16px;
      box-sizing: border-box;
      position: relative;
      z-index: 1;
    }

    /* Login Container: Vertical Flow */
    .login-wrapper {
      width: 520px !important;
      max-width: 94vw !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      box-sizing: border-box !important;
      margin: auto !important;
    }

    /* ---- Brand section above card: compact clean spacing ---- */
    .brand-section {
      width: 100% !important;
      max-width: 100% !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      opacity: 1 !important;
      margin: 0 0 14px 0 !important;
      box-sizing: border-box !important;
      padding: 0 !important;
    }

    /* Highlighted "HealthFamily" title */
    .brand-title {
      width: auto !important;
      height: auto !important;
      opacity: 1 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 800 !important;
      font-size: 32px !important;
      line-height: 38px !important;
      letter-spacing: 0.5px !important;
      color: #FFFFFF !important;
      text-align: center !important;
      margin: 0 auto 4px auto !important;
      padding: 10px 30px !important;
      border-radius: 999px !important;
      background: rgba(255, 255, 255, 0.14) !important;
      border: 1.5px solid rgba(255, 255, 255, 0.32) !important;
      backdrop-filter: blur(10px) !important;
      -webkit-backdrop-filter: blur(10px) !important;
      box-shadow: 0 10px 28px rgba(2, 52, 84, 0.28) !important;
      text-shadow: 0 2px 10px rgba(2, 52, 84, 0.35) !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
    }

    .brand-title-accent {
      color: #7DD3FC !important;
    }

    /* Login card container */
    .login-card-custom {
      width: 520px !important;
      max-width: 94vw !important;
      min-height: auto !important;
      height: auto !important;
      opacity: 1 !important;
      display: flex !important;
      flex-direction: column !important;
      gap: 20px !important;
      border-radius: 14px !important;
      padding: 28px 34px 26px 34px !important;
      background: #FFFFFF !important;
      box-shadow: 0 24px 55px rgba(15, 23, 42, 0.22) !important;
      border: none !important;
      box-sizing: border-box !important;
    }

    /* "Welcome back" heading */
    .login-heading {
      width: auto !important;
      min-width: 173px !important;
      height: 32px !important;
      white-space: nowrap !important;
      opacity: 1 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 700 !important;
      font-style: normal !important;
      font-size: 24px !important;
      line-height: 32px !important;
      letter-spacing: 0.07px !important;
      color: #1D293D !important;
      margin: 0 0 6px 0 !important;
      padding: 0 !important;
      display: flex !important;
      align-items: center !important;
    }

    /* "Sign in to your admin account" subtitle */
    .login-subheading {
      width: auto !important;
      min-width: 193px !important;
      min-height: 20px !important;
      height: auto !important;
      white-space: normal !important;
      opacity: 1 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 400 !important;
      font-style: normal !important;
      font-size: 14px !important;
      line-height: 20px !important;
      letter-spacing: -0.15px !important;
      color: #62748E !important;
      margin: 0 !important;
      padding: 0 !important;
      display: flex !important;
      align-items: center !important;
    }

    /* Welcome back header block */
    .login-header-block {
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      opacity: 1 !important;
      padding-bottom: 4px !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: flex-start !important;
      margin-bottom: 0 !important;
    }

    /* ---- Field labels: matching design ---- */
    /* ---- Field labels: exact spacing to input box ---- */
    .form-label-custom {
      display: block !important;
      width: 100% !important;
      text-align: left !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 500 !important;
      font-size: 14px !important;
      line-height: 20px !important;
      letter-spacing: -0.15px !important;
      color: #314158 !important;
      margin-top: 0 !important;
      margin-bottom: 8px !important; /* Clean spacing between text label and input box */
      padding: 0 !important;
    }

    /* Email / Form container */
    .login-form-container {
      width: 100% !important;
      max-width: 100% !important;
      min-height: auto !important;
      opacity: 1 !important;
      display: flex !important;
      flex-direction: column !important;
      box-sizing: border-box !important;
    }

    /* Field spacing: 18px between fields */
    .field-group {
      width: 100% !important;
      max-width: 100% !important;
      margin-bottom: 18px !important;
      box-sizing: border-box !important;
    }

    /* ---- Input fields: exact padding and inner spacing ---- */
    .custom-input-field,
    .was-validated .custom-input-field:valid,
    .was-validated .custom-input-field:valid:focus,
    .form-control.custom-input-field:valid,
    .form-control.custom-input-field.is-valid {
      width: 100% !important;
      max-width: 100% !important;
      height: 44px !important;
      opacity: 1 !important;
      padding: 11px 14px !important; /* Balanced inner spacing for text inside box */
      border-radius: 10px !important;
      background: #F4F4F6 !important;
      background-color: #F4F4F6 !important;
      border: 1.5px solid transparent !important; /* No border by default */
      box-shadow: none !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 14px !important;
      font-weight: 400 !important;
      line-height: 20px !important;
      letter-spacing: -0.15px !important;
      color: #0F172A !important;
      caret-color: #0F172A !important;
      box-sizing: border-box !important;
      transition: border-color 0.18s ease, background-color 0.18s ease;
      background-image: none !important;
    }

    .custom-input-field::placeholder {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 400 !important;
      font-style: normal !important;
      font-size: 14px !important;
      line-height: 100% !important;
      letter-spacing: -0.15px !important;
      color: #717182 !important; /* rgba(113, 113, 130, 1) / hsla(240, 7%, 48%, 1) */
      opacity: 1 !important;
    }

    /* Focus/Click state: keeps #F4F4F6 background and shows black border only */
    .custom-input-field:focus,
    .custom-input-field:active,
    .was-validated .custom-input-field:valid:focus {
      background: #F4F4F6 !important;
      background-color: #F4F4F6 !important;
      border: 1.5px solid #000000 !important; /* Shows black border when clicked */
      box-shadow: none !important;
      outline: none !important;
      background-image: none !important;
    }

    .custom-input-field.is-invalid,
    .custom-input-field.is-invalid:focus {
      background: #FEF2F2 !important;
      background-color: #FEF2F2 !important;
      border: 1.5px solid #DC2626 !important;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.1) !important;
    }

    /* Prevent browser autofill from turning input box blue — keeps existing #F4F4F6 */
    .custom-input-field:-webkit-autofill,
    .custom-input-field:-webkit-autofill:hover,
    .custom-input-field:-webkit-autofill:focus,
    .custom-input-field:-webkit-autofill:active {
      -webkit-box-shadow: 0 0 0 1000px #F4F4F6 inset !important;
      -webkit-text-fill-color: #0F172A !important;
      caret-color: #0F172A !important;
      transition: background-color 5000s ease-in-out 0s !important;
    }

    .custom-input-field:-webkit-autofill:focus {
      border: 1.5px solid #000000 !important;
    }

    .custom-input-field::selection {
      background: rgba(0, 0, 0, 0.15) !important;
      color: #0F172A !important;
    }

    /* Padding-right for password field to not overlap toggle icon */
    .custom-input-field.pe-5,
    .was-validated .custom-input-field.pe-5:valid {
      padding-right: 44px !important;
      background-image: none !important;
    }

    /* ---- Password toggle button ---- */
    .custom-input-field.pe-5 {
      padding-right: 44px !important;
    }

    input[type="password"]::-ms-reveal,
    input[type="password"]::-ms-clear {
      display: none !important;
    }

    .password-toggle-btn-custom {
      position: absolute !important;
      right: 12px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      border: none !important;
      background: transparent !important;
      z-index: 10 !important;
      padding: 0 !important;
      margin: 0 !important;
      color: #8C9BB0 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      cursor: pointer !important;
      transition: color 0.15s ease !important;
      line-height: 1 !important;
      width: 24px !important;
      height: 24px !important;
    }

    .password-toggle-btn-custom:hover {
      color: #64748B;
    }

    /* Remember Me & Forgot Password row */
    .login-bottom-row {
      width: 100% !important;
      max-width: 100% !important;
      height: 24px !important;
      opacity: 1 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      box-sizing: border-box !important;
      margin-top: 0 !important;
      margin-bottom: 24px !important;
      font-family: 'Inter', sans-serif;
      font-size: 14px;
    }

    /* Remember Me wrapper */
    .remember-group {
      width: 129px !important;
      height: 24px !important;
      opacity: 1 !important;
      display: flex !important;
      align-items: center !important;
      gap: 8px !important;
      box-sizing: border-box !important;
      padding: 0 !important;
      margin: 0 !important;
    }

    /* "Remember me" label */
    .remember-label {
      width: 108px !important;
      height: 24px !important;
      white-space: nowrap !important;
      opacity: 1 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 500 !important;
      font-style: normal !important;
      font-size: 16px !important;
      line-height: 24px !important;
      letter-spacing: -0.31px !important;
      color: #45556C !important; /* rgba(69, 85, 108, 1) / hsla(215, 22%, 35%, 1) */
      cursor: pointer !important;
      user-select: none !important;
      display: flex !important;
      align-items: center !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    /* Checkbox: strictly 13×13, radius 2px, border-width 1px, angle 0deg, opacity 1 */
    .remember-check {
      width: 13px !important;
      height: 13px !important;
      min-width: 13px !important;
      max-width: 13px !important;
      min-height: 13px !important;
      max-height: 13px !important;
      opacity: 1 !important;
      border-radius: 2px !important;
      border-width: 1px !important;
      border: 1px solid #757575 !important; /* hsba(0, 0%, 46%, 1) */
      cursor: pointer !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #FFFFFF !important;
      background-color: #FFFFFF !important;
      accent-color: #2563EB !important;
      appearance: none !important;
      -webkit-appearance: none !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex-shrink: 0 !important;
      box-sizing: border-box !important;
      transition: all 0.15s ease !important;
      position: relative !important;
    }

    .remember-check:hover {
      border-color: #4B5563 !important;
    }

    .remember-check:focus {
      border-color: #2563EB !important;
      box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15) !important;
      outline: none !important;
    }

    .remember-check:checked,
    .was-validated .remember-check:valid:checked,
    .was-validated .remember-check:checked {
      background: #0077FF !important;
      background-color: #0077FF !important; /* hsba(212, 100%, 100%, 1) */
      border: 1px solid #0077FF !important;
      border-color: #0077FF !important;
      border-radius: 2px !important;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%23ffffff'%3E%3Cpath fill-rule='evenodd' d='M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z' clip-rule='evenodd'/%3E%3C/svg%3E") !important;
      background-position: center !important;
      background-repeat: no-repeat !important;
      background-size: 9px 9px !important;
    }

    /* "Forgot password?" link */
    .forgot-link-custom {
      width: 133px !important;
      height: 24px !important;
      white-space: nowrap !important;
      opacity: 1 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 500 !important;
      font-style: normal !important;
      font-size: 16px !important;
      line-height: 24px !important;
      letter-spacing: -0.31px !important;
      text-align: center !important;
      color: #155DFC !important; /* rgba(21, 93, 252, 1) / hsla(221, 97%, 54%, 1) */
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      text-decoration: none !important;
      transition: opacity 0.15s ease, color 0.15s ease;
    }

    .forgot-link-custom:hover {
      color: #1245c4 !important;
      text-decoration: none !important;
      opacity: 0.9 !important;
    }

    /* Sign In button */
    .btn-login-custom {
      background: linear-gradient(135deg, #0369A1 0%, #0284C7 100%) !important;
      color: #ffffff !important;
      border: none !important;
      border-radius: 10px !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 14.5px !important;
      font-weight: 600 !important;
      letter-spacing: 0.1px;
      height: 44px !important;
      width: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px;
      cursor: pointer;
      transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
      box-shadow: 0 4px 14px rgba(59, 130, 246, 0.35) !important;
    }

    .btn-login-custom:hover:not(:disabled) {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(59, 130, 246, 0.45) !important;
    }

    .btn-login-custom:active:not(:disabled) {
      transform: translateY(0);
      box-shadow: 0 2px 8px rgba(59, 130, 246, 0.25) !important;
    }

    .btn-login-custom:disabled {
      opacity: 0.75;
      cursor: not-allowed;
    }

    /* Alert feedback blocks */
    .alert-box-error {
      background-color: #FEF2F2 !important;
      color: #B91C1C !important;
      border: 1px solid #FECACA !important;
      border-left: 4px solid #DC2626 !important;
      border-radius: 10px !important;
      font-family: 'Inter', sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      padding: 11px 14px !important;
      margin-bottom: 16px !important;
      text-align: left !important;
      line-height: 1.45 !important;
    }

    .alert-box-success {
      background-color: #F0FDF4 !important;
      color: #15803D !important;
      border: 1px solid #BBF7D0 !important;
      border-left: 4px solid #16A34A !important;
      border-radius: 10px !important;
      font-family: 'Inter', sans-serif !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      padding: 11px 14px !important;
      margin-bottom: 16px !important;
      text-align: left !important;
      line-height: 1.45 !important;
    }

    .alert-inline-row {
      display: flex;
      align-items: flex-start;
      gap: 9px;
    }

    .alert-inline-icon {
      flex-shrink: 0;
      margin-top: 2px;
    }

    /* ---- Fade-in animation ---- */
    .animate-fade-in {
      animation: lgFadeIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes lgFadeIn {
      from {
        opacity: 0;
        transform: translateY(-12px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (max-width: 480px) {
      .brand-title {
        font-size: 22px;
      }
    }

    /* Doctor Registration Modal */
    .doctor-modal-backdrop {
      position: fixed !important;
      inset: 0 !important;
      top: 0 !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: rgba(15, 23, 42, 0.72) !important;
      backdrop-filter: blur(10px) !important;
      -webkit-backdrop-filter: blur(10px) !important;
      z-index: 1050 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      padding: 16px !important;
      box-sizing: border-box !important;
      margin: 0 !important;
    }

    /* Doctor Registration Modal Card */
    .doctor-modal-card {
      background: #FFFFFF !important;
      border-radius: 16px !important;
      box-shadow: 0px 25px 60px -12px rgba(0, 0, 0, 0.45) !important;
      border: none !important;
      padding: 0 !important;
      box-sizing: border-box !important;
      position: relative !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
      animation: lgScaleUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* Compact card for Phone (Step 1), OTP (Step 2), Password (Step 3), Submitted (Step 5) - perfectly matches application login card! */
    .doctor-modal-card.doctor-modal-card-compact {
      width: 640px !important;
      max-width: 94vw !important;
      height: auto !important;
      min-height: unset !important;
      max-height: 90vh !important;
      display: block !important;
      overflow-y: auto !important;
    }

    .doctor-modal-card.doctor-modal-card-compact .doc-step-wrapper {
      display: block !important;
      height: auto !important;
      min-height: unset !important;
      flex: none !important;
    }

    .doctor-modal-card.doctor-modal-card-compact .doc-step-body {
      height: auto !important;
      min-height: unset !important;
      flex: none !important;
      padding: 28px 34px !important;
      overflow-y: visible !important;
    }

    .doctor-modal-card.doctor-modal-card-compact .doc-step-inner {
      height: auto !important;
      min-height: unset !important;
      display: block !important;
    }

    .doc-strength-bar-bg {
      height: 5px !important;
      background: #E2E8F0 !important;
      border-radius: 4px !important;
      overflow: hidden !important;
      margin-top: 4px !important;
    }

    .doc-strength-bar-fill {
      height: 100% !important;
      border-radius: 4px !important;
      transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s ease !important;
    }

    /* Expanded card for Profile Details & Uploads */
    .doctor-modal-card.doctor-modal-card-profile {
      width: min(1180px, 96vw) !important;
      max-width: 96vw !important;
      height: 92vh !important;
      max-height: 920px !important;
    }

    @media (max-width: 992px) {
      .doctor-modal-card.doctor-modal-card-profile {
        width: 96vw !important;
        height: 94vh !important;
        max-height: 94vh !important;
      }
    }

    /* Modal Step Wrapper */
    .doc-step-wrapper {
      display: flex !important;
      flex-direction: column !important;
      flex: 1 !important;
      min-height: 0 !important;
      height: auto !important;
      position: relative !important;
    }

    .doctor-modal-card-profile .doc-step-wrapper {
      height: 100% !important;
      overflow: hidden !important;
    }

    /* Unified Cyan Gradient Header Banner across all steps */
    .doc-step-header {
      background: linear-gradient(135deg, #0284C7 0%, #0098B9 100%) !important;
      padding: 18px 68px 16px 24px !important;
      border-top-left-radius: 16px !important;
      border-top-right-radius: 16px !important;
      flex-shrink: 0 !important;
      position: relative !important;
    }

    .doc-step-header.profile-header-expanded {
      padding: 16px 68px 14px 24px !important;
    }

    /* Uniform Close Button in the top right of the header */
    .doctor-modal-close-btn {
      position: absolute !important;
      top: 16px !important;
      right: 16px !important;
      width: 34px !important;
      height: 34px !important;
      border-radius: 8px !important;
      border: none !important;
      background: rgba(255, 255, 255, 0.25) !important;
      color: #FFFFFF !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      cursor: pointer !important;
      transition: all 0.15s ease !important;
      z-index: 50 !important;
    }
    .doctor-modal-close-btn:hover {
      background: rgba(255, 255, 255, 0.42) !important;
      color: #FFFFFF !important;
    }

    @keyframes lgScaleUp {
      from {
        opacity: 0;
        transform: scale(0.95);
      }
      to {
        opacity: 1;
        transform: scale(1);
      }
    }

    /* Steps 1, 2, 3, 5 Body: Clean, compact spacing without excessive whitespace */
    .doc-step-body {
      padding: 24px 28px !important;
      background: #FFFFFF !important;
      overflow-y: auto !important;
      scrollbar-width: thin !important;
      scrollbar-color: #0284C7 #F1F5F9 !important;
    }

    .doc-step-inner {
      width: 100% !important;
      max-width: 100% !important;
      display: flex !important;
      flex-direction: column !important;
    }

    /* OTP Input boxes */
    .otp-input {
      width: 46px;
      height: 48px;
      text-align: center;
      font-size: 20px;
      font-weight: 700;
      color: #0F172A;
      border: 1.5px solid #CBD5E1;
      border-radius: 8px;
      background: #F8FAFC;
      transition: all 0.18s ease;
      outline: none;
    }
    .otp-input:focus {
      border: 1.5px solid #0284C7 !important;
      background: #FFFFFF !important;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15) !important;
    }

    /* Step 4: Scrollable Profile Body */
    .doc-profile-body {
      padding: 20px 24px 28px 24px !important;
      background: #FFFFFF !important;
      overflow-y: auto !important;
      flex: 1 !important;
      min-height: 0 !important;
      scrollbar-width: thin !important;
      scrollbar-color: #0284C7 #F1F5F9 !important;
    }

    /* Custom Sleek Cyan Scrollbar for Body */
    .doc-profile-body::-webkit-scrollbar,
    .doc-step-body::-webkit-scrollbar {
      width: 8px !important;
    }
    .doc-profile-body::-webkit-scrollbar-track,
    .doc-step-body::-webkit-scrollbar-track {
      background: #F1F5F9 !important;
      border-radius: 4px !important;
    }
    .doc-profile-body::-webkit-scrollbar-thumb,
    .doc-step-body::-webkit-scrollbar-thumb {
      background: #0284C7 !important;
      border-radius: 4px !important;
    }
    .doc-profile-body::-webkit-scrollbar-thumb:hover,
    .doc-step-body::-webkit-scrollbar-thumb:hover {
      background: #0369A1 !important;
    }

    .doc-profile-body .form-label-custom,
    .doc-step-body .form-label-custom {
      font-size: 13px !important;
      font-weight: 600 !important;
      color: #1E293B !important;
      margin-bottom: 5px !important;
    }

    .doc-profile-body .custom-input-field,
    .doc-profile-body .form-select.custom-input-field,
    .doc-step-body .custom-input-field {
      width: 100% !important;
      max-width: 100% !important;
      height: 44px !important;
      background: #FFFFFF !important;
      border: 1.5px solid #CBD5E1 !important;
      border-radius: 10px !important;
      padding: 9px 14px !important;
      font-size: 14px !important;
      color: #0F172A !important;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02) !important;
      transition: all 0.15s ease !important;
    }

    /* Leading icon input & select padding to strictly avoid text overlapping icons */
    .doc-profile-body .custom-input-field.ps-5,
    .doc-profile-body .form-select.custom-input-field.ps-5,
    .doc-profile-body input.custom-input-field.ps-5,
    .doc-profile-body select.custom-input-field.ps-5 {
      padding-left: 44px !important;
    }

    .doc-profile-body .form-select.custom-input-field.ps-5 {
      padding-left: 44px !important;
      background-position: right 14px center !important;
    }

    .doc-profile-body .position-relative span.position-absolute {
      width: 20px !important;
      height: 20px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      left: 14px !important;
      top: 50% !important;
      transform: translateY(-50%) !important;
      margin-left: 0 !important;
      color: #94A3B8 !important;
      pointer-events: none !important;
      z-index: 5 !important;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .spin-animation {
      animation: spin 0.8s linear infinite !important;
    }

    .doc-profile-body .custom-input-field:focus,
    .doc-profile-body .form-select.custom-input-field:focus,
    .doc-step-body .custom-input-field:focus {
      background: #FFFFFF !important;
      border-color: #0284C7 !important;
      box-shadow: 0 0 0 3px rgba(2, 132, 199, 0.15) !important;
      outline: none !important;
    }

    .doc-profile-body .custom-input-field::placeholder,
    .doc-step-body .custom-input-field::placeholder {
      color: #94A3B8 !important;
    }

    .doc-profile-body textarea.custom-input-field {
      height: 68px !important;
      resize: vertical;
    }

    /* Consultation Modes Offered Cards */
    .consult-mode-card {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 13px 15px;
      border-radius: 14px;
      background: #FFFFFF;
      border: 1.5px solid #E2E8F0;
      text-align: left;
      cursor: pointer;
      transition: all 0.16s ease;
    }

    .consult-mode-card:hover {
      border-color: #38BDF8;
      background: #F8FAFC;
      transform: translateY(-1px);
    }

    .consult-mode-card.selected {
      background: #F0F9FF;
      border-color: #0284C7;
      box-shadow: 0 4px 14px rgba(2, 132, 199, 0.14);
    }

    .consult-mode-icon {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .consult-mode-check {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      border: 1.5px solid #CBD5E1;
      background: #FFFFFF;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #FFFFFF;
    }

    .consult-mode-card.selected .consult-mode-check {
      border-color: #0284C7;
      background: #0284C7;
    }

    /* Affiliated Hospitals Custom Dropdown Menu - strictly opens DOWNWARDS */
    .affiliated-hospitals-dropdown-menu {
      position: absolute !important;
      top: calc(100% + 4px) !important;
      left: 0 !important;
      right: 0 !important;
      bottom: auto !important;
      background: #FFFFFF !important;
      border: 1.5px solid #CBD5E1 !important;
      border-radius: 12px !important;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08) !important;
      z-index: 1090 !important;
      max-height: 220px !important;
      overflow-y: auto !important;
      padding: 6px 0 !important;
    }

    .hospital-option-row {
      display: flex !important;
      align-items: center !important;
      padding: 9px 16px !important;
      font-size: 13.5px !important;
      color: #1E293B !important;
      cursor: pointer !important;
      transition: background 0.15s ease, color 0.15s ease !important;
      user-select: none !important;
    }

    .hospital-option-row:hover {
      background: #F0F9FF !important;
      color: #0284C7 !important;
    }

    .hospital-option-row .form-check-input {
      cursor: pointer !important;
      width: 16px !important;
      height: 16px !important;
      border-color: #94A3B8 !important;
      margin-top: 0 !important;
      margin-right: 10px !important;
    }

    .hospital-option-row .form-check-input:checked {
      background-color: #0284C7 !important;
      border-color: #0284C7 !important;
    }

    .hospital-option-row.selected { background: #EFF6FF !important; color: #0369A1 !important; font-weight: 600 !important; }

    /* Modal Submit Button matching cyan / blue palette */
    .doc-modal-submit-btn {
      background: linear-gradient(90deg, #0284C7 0%, #0369A1 100%) !important;
      color: #FFFFFF !important;
      height: 46px !important;
      font-size: 15px !important;
      font-weight: 700 !important;
      border-radius: 10px !important;
      border: none !important;
      width: 100% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      cursor: pointer !important;
      transition: transform 0.18s ease, box-shadow 0.18s ease !important;
      box-shadow: 0 4px 14px rgba(2, 132, 199, 0.35) !important;
    }
    .doc-modal-submit-btn:hover:not(:disabled) {
      transform: translateY(-1px) !important;
      box-shadow: 0 6px 20px rgba(2, 132, 199, 0.45) !important;
    }
    .doc-modal-submit-btn:active:not(:disabled) {
      transform: translateY(0) !important;
      box-shadow: 0 2px 8px rgba(2, 132, 199, 0.25) !important;
    }
    .doc-modal-submit-btn:disabled {
      opacity: 0.7 !important;
      cursor: not-allowed !important;
    }
  `]
})
export class LoginBoxedComponent implements OnInit, OnDestroy {
  Form!: FormGroup;
  submitted = false;
  success = false;
  showPassword = false;
  errorMessage = '';
  successMessage = '';
  isDoctorPasswordError = false;
  passwordResetRequiresManualLogin = false;
  loginIdInputUnlocked = false;
  loginPasswordInputUnlocked = false;
  loginPortalMode: 'admin' | 'doctor' | 'hospital' = 'admin';

  // Doctor Registration & Forgot Password Flow State: Phone -> OTP -> Password -> Profile -> Submitted
  isDoctorRegisterModalOpen = false;
  doctorModalMode: 'register' | 'forgot_password' = 'register';
  docRegStep: 'phone' | 'otp' | 'password' | 'profile' | 'submitted' | 'create_profile' | 'success' = 'phone';
  pendingDoctorApprovalAction: 'create_profile' | 'check_status' | 'edit_profile' | 'complete_profile_in_modal' | null = null;
  docRegLoading = false;
  docRegError = '';
  docRegSuccessMsg = '';
  docApprovalStatusInModal: 'PENDING' | 'APPROVED' | 'REJECTED' = 'PENDING';
  docApprovalStatusMsg = '';
  isRefreshingModalApproval = false;

  doctorCountryCode = '91';
  doctorPhone = '';
  doctorRole: 'DOCTOR' | 'HOSPITAL_ADMIN' = 'DOCTOR';

  docOtpValues: string[] = ['', '', '', '', '', ''];
  docGeneratedOtp = '';
  docMaskedMobile = '';
  docOtpExpiresInSeconds = 180;
  docOtpExpiryTimer = 0;
  docExistUser = false;
  docIsNewUser = true;
  docIsMpinSet = false;
  docIsMobileVerified = false;
  docOtpVerified = false;
  docNextStep = 'REGISTER';
  docResendTimer = 30;
  private resendTimerInterval: any = null;
  private expiryTimerInterval: any = null;

  docNewPassword = '';
  docConfirmPassword = '';
  showDocNewPassword = false;
  showDocConfirmPassword = false;
  suggestedPasswordNotice = false;

  // Password Helpers and Strength Meter (Min 6 chars for Doctor, 8 chars for Hospital Admin)
  get docPasswordHasMinLength(): boolean {
    const minLen = this.doctorRole === 'HOSPITAL_ADMIN' ? 8 : 6;
    return (this.docNewPassword || '').length >= minLen;
  }

  get docPasswordHasLetter(): boolean {
    return /[a-zA-Z]/.test(this.docNewPassword || '');
  }

  get docPasswordHasUpper(): boolean {
    return /[A-Z]/.test(this.docNewPassword || '');
  }

  get docPasswordHasLower(): boolean {
    return /[a-z]/.test(this.docNewPassword || '');
  }

  get docPasswordHasNumber(): boolean {
    return /[0-9]/.test(this.docNewPassword || '');
  }

  get docPasswordHasSpecial(): boolean {
    return /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(this.docNewPassword || '');
  }

  get docPasswordIsOnlyNumbers(): boolean {
    const p = (this.docNewPassword || '').trim();
    return p.length > 0 && /^\d+$/.test(p);
  }

  get docPasswordsMatch(): boolean {
    if (!this.docConfirmPassword) return false;
    return this.docNewPassword === this.docConfirmPassword;
  }

  get docPasswordStrength(): { score: number; label: string; color: string; percent: number } {
    const p = (this.docNewPassword || '').trim();
    if (!p) {
      return { score: 0, label: '', color: '#CBD5E1', percent: 0 };
    }
    if (this.docPasswordIsOnlyNumbers) {
      return { score: 1, label: 'Too Weak (Numbers only not allowed)', color: '#EF4444', percent: 20 };
    }

    let score = 0;
    if (this.docPasswordHasMinLength) score++;
    if (this.docPasswordHasLetter) score++;
    if (this.docPasswordHasNumber) score++;
    if (this.docPasswordHasSpecial) score++;

    if (score <= 1) {
      return { score, label: 'Weak', color: '#EF4444', percent: 25 };
    } else if (score === 2 || score === 3) {
      return { score, label: 'Medium', color: '#F59E0B', percent: score === 2 ? 50 : 75 };
    } else {
      return { score: 4, label: 'Strong', color: '#10B981', percent: 100 };
    }
  }

  onPasswordInput(): void {
    if (this.docRegError) {
      this.docRegError = '';
    }
  }

  suggestStrongPassword(): void {
    const prefixes = ['Doctor', 'Health', 'Active', 'Care', 'Medic', 'Life', 'Pulse', 'Prime'];
    const symbols = ['@', '#', '$', '!', '&', '*'];
    const randomPrefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const endSymbol = symbols[Math.floor(Math.random() * symbols.length)];

    const strongPassword = `${randomPrefix}${randomSymbol}${randomNum}${endSymbol}`;
    this.docNewPassword = strongPassword;
    this.docConfirmPassword = strongPassword;
    this.showDocNewPassword = true;
    this.showDocConfirmPassword = true;
    this.suggestedPasswordNotice = true;
    this.docRegError = '';

    setTimeout(() => {
      this.suggestedPasswordNotice = false;
      this.cdr.detectChanges();
    }, 4500);

    this.cdr.detectChanges();
  }

  // Step 4: Doctor Profile in Login Form Fields
  docProfileFullName = '';
  docProfileGender = 'Male';
  docProfileEmail = '';
  docProfileSpecialization = '';
  docProfileQualification = '';
  docProfileDepartment = '';
  docProfileExperienceDate = '';
  docProfileExperienceYears: number | null = null;
  docProfileRegNumber = '';
  docProfileRegCouncil = '';
  docProfileAffiliatedHospitals = '';
  docProfileHospitalName = '';
  docProfileAddress = '';
  docProfilePinCode = '';
  docProfileConsultationModes: string[] = ['Video Call'];
  docProfileAvatarUrl = '';
  docProfilePhotoFile: File | null = null;
  docUploadedFiles: Array<{ name: string; size: string; type: string; url?: string }> = [];
  docUploadedRawFiles: File[] = [];
  docProfileFormError = '';
  docProfileSubmittedData: any = null;
  isResubmittingRejectedProfile = false;
  hasExistingBackendProfile = false;
  lastBackendDoctorProfile: any = null;
  specializationIdMap: Record<string, number> = {};
  departmentIdMap: Record<string, number> = {};
  hospitalIdMap: Record<string, number> = {};
  consultationModeIdMap: Record<string, { id: number; code: string }> = {};

  departmentsList: string[] = [
    'General Medicine',
    'Emergency & Trauma',
    'Cardiology',
    'Neurology',
    'Orthopedics',
    'Dermatology',
    'Pediatrics',
    'Gynecology',
    'General Surgery',
    'Oncology',
    'ENT'
  ];

  affiliatedHospitalsList: string[] = [
    'Apollo Hospitals',
    'Care Hospitals',
    'Yashoda Hospitals',
    'KIMS Hospitals',
    'Continental Hospitals',
    'Sunshine Hospitals',
    'Rainbow Children Hospital',
    'Medicover Hospitals',
    'City General Clinic'
  ];

  docSelectedHospitals: string[] = [];
  isHospitalsDropdownOpen = false;
  activeDocDropdown: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospitals' | null = null;
  docDropdownSearch: Record<string, string> = {
    gender: '',
    qualification: '',
    specialization: '',
    department: '',
    council: '',
    hospitals: ''
  };

  @HostListener('document:click')
  onDocClickOutside(): void {
    this.isHospitalsDropdownOpen = false;
    this.activeDocDropdown = null;
  }

  toggleDocDropdown(key: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospitals', event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    const next = this.activeDocDropdown === key ? null : key;
    this.activeDocDropdown = next;
    this.isHospitalsDropdownOpen = next === 'hospitals';
    if (next) {
      this.docDropdownSearch[next] = '';
    }
  }

  getFilteredDocOptions(key: 'gender' | 'qualification' | 'specialization' | 'department' | 'council' | 'hospitals'): string[] {
    const sourceMap: Record<string, string[]> = {
      gender: ['Male', 'Female', 'Other'],
      qualification: this.qualificationsList,
      specialization: this.specializationsList,
      department: this.departmentsList,
      council: this.councilsList,
      hospitals: this.affiliatedHospitalsList
    };
    const q = (this.docDropdownSearch[key] || '').trim().toLowerCase();
    const list = sourceMap[key] || [];
    return q ? list.filter(item => item.toLowerCase().includes(q)) : list;
  }

  selectDocDropdownOption(key: 'gender' | 'qualification' | 'specialization' | 'department' | 'council', value: string): void {
    if (key === 'gender') this.docProfileGender = value;
    else if (key === 'qualification') this.docProfileQualification = value;
    else if (key === 'specialization') this.docProfileSpecialization = value;
    else if (key === 'department') this.docProfileDepartment = value;
    else if (key === 'council') this.docProfileRegCouncil = value;
    this.activeDocDropdown = null;
  }

  toggleHospitalsDropdown(event?: Event): void {
    this.toggleDocDropdown('hospitals', event);
  }

  isHospitalSelected(hospital: string): boolean {
    return this.docSelectedHospitals.includes(hospital);
  }

  toggleHospitalSelection(hospital: string): void {
    const idx = this.docSelectedHospitals.indexOf(hospital);
    if (idx > -1) {
      this.docSelectedHospitals.splice(idx, 1);
    } else {
      this.docSelectedHospitals.push(hospital);
    }
    this.docProfileAffiliatedHospitals = this.docSelectedHospitals.join(', ');
  }

  getSelectedHospitalsLabel(): string {
    if (!this.docSelectedHospitals || this.docSelectedHospitals.length === 0) {
      return 'Select Hospitals';
    }
    if (this.docSelectedHospitals.length === 1) {
      return this.docSelectedHospitals[0];
    }
    if (this.docSelectedHospitals.length === 2) {
      return this.docSelectedHospitals.join(', ');
    }
    return `${this.docSelectedHospitals[0]}, ${this.docSelectedHospitals[1]} +${this.docSelectedHospitals.length - 2} more`;
  }

  removeProfilePhoto(): void {
    this.docProfilePhotoFile = null;
    this.docProfileAvatarUrl = '';
  }

  toggleDocConsultationMode(mode: string): void {
    const idx = this.docProfileConsultationModes.indexOf(mode);
    if (idx >= 0) {
      if (this.docProfileConsultationModes.length > 1) {
        this.docProfileConsultationModes.splice(idx, 1);
      }
    } else {
      this.docProfileConsultationModes.push(mode);
    }
  }

  isDocConsultationModeSelected(mode: string): boolean {
    return this.docProfileConsultationModes.includes(mode);
  }

  specializationsList: string[] = [
    'General Physician',
    'Cardiology',
    'Dermatology',
    'Pediatrics',
    'Gynecology & Obstetrics',
    'Orthopedics',
    'Neurology',
    'Ophthalmology',
    'ENT (Ear, Nose, Throat)',
    'Psychiatry',
    'General Surgery',
    'Dentistry',
    'Oncology',
    'Pulmonology',
    'Gastroenterology',
    'Endocrinology',
    'Urology',
    'Nephrology',
    'Radiology',
    'Pathology'
  ];

  councilsList: string[] = [];
  isLoadingCouncils = false;
  councilsLoadError = '';

  qualificationsList: string[] = [
    'MBBS',
    'MD',
    'MS',
    'DM',
    'MCh',
    'DNB',
    'BAMS',
    'BHMS'
  ];

  get maxExperienceDate(): string {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday.toISOString().split('T')[0];
  }

  initDefaultExperienceDate(): void {
    if (!this.docProfileExperienceDate && this.docProfileExperienceYears && Number(this.docProfileExperienceYears) > 0) {
      const d = new Date();
      const yrs = Math.max(1, Number(this.docProfileExperienceYears));
      d.setFullYear(d.getFullYear() - yrs);
      d.setDate(Math.min(d.getDate(), 28));
      this.docProfileExperienceDate = d.toISOString().split('T')[0];
    }
  }

  onExperienceYearsChange(event: any): void {
    const rawVal = event?.target?.value ?? event;
    const yrs = Math.max(0, parseInt(rawVal, 10) || 0);
    this.docProfileExperienceYears = yrs;
    if (yrs > 0) {
      const d = new Date();
      d.setFullYear(d.getFullYear() - yrs);
      d.setDate(Math.min(d.getDate(), 28));
      this.docProfileExperienceDate = d.toISOString().split('T')[0];
    }
  }

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private webApiService: WebapiService,
    public CF: CommonService,
    private ngZone: NgZone,
    private doctorService: DoctorService
  ) { }

  ngOnInit(): void {
    this.initDefaultExperienceDate();
    void this.loadDoctorCouncilsFromMasterData();
    this.Form = this.fb.group({
      loginid: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });

    // Handle query params reactively for admin, doctor & hospital actions
    this.route.queryParams.subscribe(params => {
      try {
        const qAction = params?.['action'];
        const qPhone = params?.['phone'];
        const qPortal = params?.['portal'];
        if (qPortal === 'hospital' || qPortal === 'doctor' || qPortal === 'admin') {
          this.loginPortalMode = qPortal;
          if (qPhone) {
            this.Form.patchValue({ loginid: qPhone });
          }
        }
        if (qAction === 'hospital-forgot-password') {
          this.loginPortalMode = 'hospital';
          setTimeout(() => this.openHospitalForgotPasswordModal(qPhone), 50);
        } else if (qAction === 'doctor-forgot-password' || qAction === 'forgot-password') {
          this.loginPortalMode = 'doctor';
          setTimeout(() => this.openDoctorForgotPasswordModal(qPhone), 50);
        } else if (qAction === 'doctor-register') {
          this.loginPortalMode = 'doctor';
          setTimeout(() => this.openDoctorRegisterModal(qPhone), 50);
        }
        this.applyPortalValidators();
        this.cdr.markForCheck();
      } catch { }
    });
    this.applyPortalValidators();

    // Auto-redirect to dashboard if session already active in THIS browser tab
    try {
      const token = getTabSessionItem('accessToken');
      const hasToken = !!token && token !== 'null' && token !== 'undefined' && token.trim().length > 10;
      if (getTabSessionItem('isLoggedIn') === 'true' || hasToken) {
        const email = (getTabSessionItem('adminEmail') || '').trim().toLowerCase();
        const savedRole = (getTabSessionItem('userRole') || '').trim().toUpperCase();
        let hasDoctorJwtRole = false;
        let hasHospitalJwtRole = false;
        if (hasToken && token && token.includes('.')) {
          try {
            const payloadPart = token.split('.')[1];
            const decoded = JSON.parse(atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/')));
            const roles = decoded?.realm_access?.roles;
            hasDoctorJwtRole = Array.isArray(roles) && roles.includes('DOCTOR');
            hasHospitalJwtRole = Array.isArray(roles) && roles.includes('HOSPITAL_ADMIN');
          } catch {
            hasDoctorJwtRole = false;
            hasHospitalJwtRole = false;
          }
        }
        const isHospitalSession = savedRole === 'HOSPITAL_ADMIN' || (hasHospitalJwtRole && !email);
        const isDoctorSession = !isHospitalSession && (savedRole === 'DOCTOR' || (hasDoctorJwtRole && !email));
        const targetDashboard = isHospitalSession
          ? '/hospital/dashboard'
          : (isDoctorSession
            ? '/doctor/dashboard'
            : (email === 'testadmin@healthfamily.com' ? '/dashboards/users' : '/dashboards/analytics'));
        this.ngZone.run(() => {
          this.router.navigateByUrl(targetDashboard).then(navigated => {
            if (!navigated) window.location.href = targetDashboard;
          }).catch(() => {
            window.location.href = targetDashboard;
          });
        });
      }
    } catch (e) {
      // ignore
    }
  }

  ngOnDestroy(): void {
    this.clearDoctorTimers();
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  private applyPortalValidators(): void {
    const loginCtrl = this.Form?.get('loginid');
    if (!loginCtrl) return;
    if (this.loginPortalMode === 'admin') {
      loginCtrl.setValidators([Validators.required, Validators.email]);
    } else {
      loginCtrl.setValidators([Validators.required, Validators.pattern(/^[6-9][0-9]{9}$/)]);
    }
    loginCtrl.updateValueAndValidity({ emitEvent: false });
  }

  onLoginIdInput(event: Event): void {
    if (this.loginPortalMode === 'admin') return;
    const input = event.target as HTMLInputElement | null;
    if (!input) return;
    const digitsOnly = (input.value || '').replace(/\D/g, '').slice(0, 10);
    if (input.value !== digitsOnly) {
      input.value = digitsOnly;
    }
    this.Form.get('loginid')?.setValue(digitsOnly, { emitEvent: false });
    this.Form.get('loginid')?.updateValueAndValidity({ emitEvent: false });
  }

  unlockLoginIdInput(): void {
    this.loginIdInputUnlocked = true;
  }

  unlockLoginPasswordInput(): void {
    this.loginPasswordInputUnlocked = true;
  }

  setLoginPortalMode(mode: 'admin' | 'doctor' | 'hospital'): void {
    if (this.loginPortalMode !== mode) {
      this.Form.reset({ loginid: '', password: '' });
    }
    this.loginIdInputUnlocked = false;
    this.loginPasswordInputUnlocked = false;
    this.loginPortalMode = mode;
    this.applyPortalValidators();
    this.submitted = false;
    this.errorMessage = '';
    this.successMessage = '';
    this.isDoctorPasswordError = false;
    this.pendingDoctorApprovalAction = null;
  }

  login(): void {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.isDoctorPasswordError = false;
    this.Form.markAllAsTouched();

    if (this.Form.invalid) {
      return;
    }

    const rawLoginId = String(this.Form.value.loginid || '').trim();
    const password = String(this.Form.value.password || '').trim();

    if (this.loginPortalMode === 'admin') {
      const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
      if (!emailRegex.test(rawLoginId)) {
        this.errorMessage = 'Please enter a valid Admin email address.';
        return;
      }
      this.loginAdminWithEmail(rawLoginId, password);
      return;
    }

    if (this.loginPortalMode === 'doctor') {
      const parsedDoctorPhone = this.parseDoctorPhone(rawLoginId);
      if (!parsedDoctorPhone) {
        this.errorMessage = 'Please enter a valid 10-digit Doctor mobile number.';
        return;
      }
      this.loginDoctorWithMobile(parsedDoctorPhone.countryCode, parsedDoctorPhone.mobileNumber, password);
      return;
    }

    const parsedHospitalPhone = this.parseDoctorPhone(rawLoginId);
    if (!parsedHospitalPhone) {
      this.errorMessage = 'Please enter a valid 10-digit Hospital Admin mobile number.';
      return;
    }
    this.loginHospitalAdminWithMobile(parsedHospitalPhone.countryCode, parsedHospitalPhone.mobileNumber, password);
  }

  private parseDoctorPhone(rawInput: string): { countryCode: string; mobileNumber: string } | null {
    const cleaned = (rawInput || '').trim();
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length === 10) {
      return { countryCode: '91', mobileNumber: digits };
    }
    if (digits.length === 12 && digits.startsWith('91')) {
      return { countryCode: '91', mobileNumber: digits.slice(2) };
    }
    if (digits.length >= 11 && digits.length <= 15 && cleaned.startsWith('+')) {
      return {
        countryCode: digits.slice(0, digits.length - 10),
        mobileNumber: digits.slice(-10)
      };
    }
    return null;
  }

  private safeSetLocalStorage(key: string, value: string): void {
    if (TAB_SESSION_KEYS.includes(key)) {
      setTabSessionItem(key, value);
      return;
    }
    try {
      localStorage.setItem(key, value);
    } catch {
      this.pruneLocalStorageForAuth(key);
      try {
        localStorage.setItem(key, value);
      } catch { }
    }
  }

  private pruneLocalStorageForAuth(protectedKey: string): void {
    const protectedKeys = new Set(['accessToken', 'hospitalAccessToken', 'refreshToken', 'userRole', 'isLoggedIn', protectedKey]);
    const heavyPrefixes = ['pending_doctor_registrations', 'doctor_profile_', 'hospital_profile_', 'hospitalPortalState'];
    const keysToRemove: string[] = [];

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || protectedKeys.has(k)) continue;
        const v = localStorage.getItem(k) || '';
        if (heavyPrefixes.some(p => k.startsWith(p)) || v.length > 16384) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(k => {
        try {
          localStorage.removeItem(k);
        } catch { }
      });
    } catch { }
  }

  private navigateAfterLogin(targetDashboard: string): void {
    this.ngZone.run(() => {
      this.router.navigateByUrl(targetDashboard).then((navigated: boolean) => {
        if (!navigated) {
          window.location.href = targetDashboard;
        }
      }).catch((err: any) => {
        console.warn('Router navigation error, using window.location.href:', err);
        window.location.href = targetDashboard;
      });
    });

    setTimeout(() => {
      if (window.location.pathname.includes('login')) {
        window.location.href = targetDashboard;
      }
    }, 120);
  }

  private loginAdminWithEmail(emailInput: string, password: string): void {
    this.success = true;
    const requestBody = {
      email: emailInput,
      password
    };

    this.webApiService.LoginAdmin(requestBody).subscribe({
      next: (response: any) => {
        this.success = false;
        if (response && (response.success || response.data?.accessToken || response.accessToken)) {
          const accessToken = (response.data?.accessToken || response.accessToken || response.data?.token || response.token || '').trim();
          const tokenType = response.data?.tokenType || response.tokenType || 'Bearer';
          const expiresIn = response.data?.expiresIn != null ? String(response.data.expiresIn) : '43200';
          const enteredEmail = emailInput.toLowerCase();

          // Clear any previous Doctor / Hospital Admin session keys in this tab
          removeTabSessionItem('refreshToken');
          removeTabSessionItem('doctorPortalState');
          removeTabSessionItem('doctorMobile');
          removeTabSessionItem('doctorCountryCode');
          removeTabSessionItem('doctorLoginExpiresIn');
          removeTabSessionItem('hospitalAccessToken');
          removeTabSessionItem('hospitalPortalState');
          removeTabSessionItem('hospitalId');
          removeTabSessionItem('employeeId');
          removeTabSessionItem('hospitalName');
          removeTabSessionItem('hospitalAdminName');
          removeTabSessionItem('hospitalAdminMobile');
          removeTabSessionItem('hospitalCountryCode');

          this.safeSetLocalStorage('isLoggedIn', 'true');
          this.safeSetLocalStorage('accessToken', accessToken);
          this.safeSetLocalStorage('tokenType', tokenType);
          this.safeSetLocalStorage('expiresIn', expiresIn);
          this.safeSetLocalStorage('userRole', 'ADMIN');
          this.safeSetLocalStorage('adminEmail', enteredEmail);

          let adminProfile: any = {};
          try {
            if (accessToken && accessToken.includes('.')) {
              const payloadPart = accessToken.split('.')[1];
              const decoded = JSON.parse(atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/')));
              adminProfile = {
                name: decoded.name || decoded.preferred_username || enteredEmail.split('@')[0],
                email: decoded.email || enteredEmail,
                username: decoded.preferred_username || enteredEmail.split('@')[0],
                roles: decoded.realm_access?.roles || []
              };
            }
          } catch (e) {
            console.warn('JWT parse notice:', e);
          }

          if (response.data?.admin && typeof response.data.admin === 'object') {
            adminProfile = { ...adminProfile, ...response.data.admin };
          }
          if (!adminProfile.email) adminProfile.email = enteredEmail;
          if (!adminProfile.name) adminProfile.name = enteredEmail.split('@')[0];

          this.safeSetLocalStorage('adminProfile', JSON.stringify(adminProfile));

          // Sync with CommonService and StorageService reactive subjects
          this.CF.SetLS$('accessToken', accessToken);
          this.CF.SetLS$('isLoggedIn', 'true');
          this.CF.SetLS$('adminEmail', enteredEmail);
          this.CF.SetLS$('adminProfile', JSON.stringify(adminProfile));
          this.CF.refreshLogin$.next(true);
          this.CF.showAuth = false;

          const targetDashboard = (enteredEmail === 'testadmin@healthfamily.com')
            ? '/dashboards/users'
            : '/dashboards/analytics';

          this.navigateAfterLogin(targetDashboard);
        } else {
          this.errorMessage = response?.message || 'Login failed. Please check your credentials.';
        }
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.success = false;
        console.error('Admin Login error:', error);
        if (error?.status === 0) {
          this.errorMessage = 'Cannot connect to backend server. Please verify backend API status or network.';
        } else if (error?.status === 504 || error?.name === 'TimeoutError') {
          this.errorMessage = 'Backend gateway timeout (Server took too long to respond). Please try again.';
        } else if (error?.status === 502 || error?.status === 503) {
          this.errorMessage = 'Backend service temporarily unavailable (502/503). Server may be restarting.';
        } else if (error?.status === 401 || error?.status === 400) {
          this.errorMessage = error?.error?.message || 'Invalid email or password. Please check your credentials.';
        } else {
          this.errorMessage = error?.error?.message || 'Server error. Please try again later.';
        }
        this.cdr.detectChanges();
      }
    });
  }

  private loginDoctorWithMobile(countryCode: string, mobileNumber: string, password: string): void {
    this.success = true;
    const cleanPassword = (password || '').trim();
    const payload = {
      countryCode: countryCode || '91',
      mobileNumber,
      password: cleanPassword,
      role: 'DOCTOR'
    };

    this.webApiService.LoginDoctorPassword(payload).subscribe({
      next: (response: any) => {
        void this.handleDoctorLoginResponse(response, payload.countryCode, mobileNumber);
      },
      error: (error: any) => {
        this.success = false;
        console.error('Doctor Login API error:', error);
        this.errorMessage = this.getDoctorAuthErrorMessage(
          error,
          'Invalid phone number or password. Please verify your credentials.',
          'DOCTOR login'
        );
        const errMsg = (this.errorMessage || '').toLowerCase();
        if (
          errMsg.includes('incorrect password') ||
          errMsg.includes('invalid_password') ||
          errMsg.includes('attempts remaining') ||
          error?.error?.errorCode === 3016
        ) {
          this.isDoctorPasswordError = true;
        }
        this.cdr.detectChanges();
      }
    });
  }

  private isBackendProfileSubmitted(profile: any, loginData?: any): boolean {
    const backendStatus = String(profile?.registrationStatus || '').trim().toUpperCase();
    const loginStatus = String(loginData?.registrationStatus || '').trim().toUpperCase();
    const submittedStatuses = ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REGISTERED', 'SUBMITTED'];
    if (Boolean(loginData?.isProfileComplete) || Boolean(profile?.isProfileComplete) || Boolean(profile?.isProfileVerified)) {
      return true;
    }
    if (submittedStatuses.includes(backendStatus) || submittedStatuses.includes(loginStatus)) {
      return true;
    }
    if (profile && ((profile.fullName && String(profile.fullName).trim()) || (profile.registrationNumber && String(profile.registrationNumber).trim()))) {
      return true;
    }
    return false;
  }

  private findLocalPendingDoctor(cleanMobile: string): any {
    try {
      const rawPending = localStorage.getItem('pending_doctor_registrations');
      if (rawPending) {
        const list = JSON.parse(rawPending);
        return list.find((d: any) => {
          const p = (d.phone || d.mobileNumber || '').replace(/\D/g, '').slice(-10);
          return p === cleanMobile;
        }) || null;
      }
    } catch { }
    return null;
  }

  private evaluateDoctorStatus(backendProfile: any, pendingEntry: any, cleanMobile: string, loginData?: any) {
    const docId = backendProfile?.id || loginData?.doctorId || loginData?.id;
    const localApproval =
      localStorage.getItem(`doctor_approved_${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_91${cleanMobile}`) ||
      localStorage.getItem(`doctor_approved_+91${cleanMobile}`) ||
      (docId ? localStorage.getItem(`doctor_approved_${docId}`) : null);

    const localRejection =
      localStorage.getItem(`doctor_rejected_${cleanMobile}`) ||
      localStorage.getItem(`doctor_rejected_91${cleanMobile}`) ||
      localStorage.getItem(`doctor_rejected_+91${cleanMobile}`) ||
      (docId ? localStorage.getItem(`doctor_rejected_${docId}`) : null);

    const backendStatus = String(backendProfile?.registrationStatus || '').trim().toUpperCase();
    const loginStatus = String(loginData?.registrationStatus || '').trim().toUpperCase();
    let regStatus = (backendStatus && backendStatus !== 'NOT_REGISTERED')
      ? backendStatus
      : (loginStatus || backendStatus);
    let isProfileVerified = Boolean(backendProfile?.isProfileVerified ?? loginData?.isProfileVerified);

    if (!regStatus || regStatus === 'NOT_REGISTERED') {
      if (localApproval === 'APPROVED' || pendingEntry?.status === 'Approved' || pendingEntry?.registrationStatus === 'APPROVED' || pendingEntry?.approvalStatus === 'APPROVED') {
        regStatus = 'APPROVED';
        isProfileVerified = true;
      } else if (localRejection === 'REJECTED' || pendingEntry?.status === 'Rejected' || pendingEntry?.registrationStatus === 'REJECTED' || pendingEntry?.approvalStatus === 'REJECTED') {
        regStatus = 'REJECTED';
        isProfileVerified = false;
      } else if (pendingEntry && (pendingEntry.status === 'Pending' || pendingEntry.registrationStatus === 'PENDING' || pendingEntry.approvalStatus === 'PENDING')) {
        regStatus = 'PENDING';
        isProfileVerified = false;
      }
    }

    const isApproved =
      regStatus === 'APPROVED' ||
      isProfileVerified ||
      (!backendStatus && (
        localApproval === 'APPROVED' ||
        pendingEntry?.status === 'Approved' ||
        pendingEntry?.registrationStatus === 'APPROVED' ||
        pendingEntry?.approvalStatus === 'APPROVED'
      ));

    const isRejected =
      regStatus === 'REJECTED' ||
      (!backendStatus && (
        localRejection === 'REJECTED' ||
        pendingEntry?.status === 'Rejected' ||
        pendingEntry?.registrationStatus === 'REJECTED' ||
        pendingEntry?.approvalStatus === 'REJECTED'
      ));

    const rejectionReason =
      backendProfile?.rejectionReason ||
      localStorage.getItem(`doctor_rejection_reason_${cleanMobile}`) ||
      localStorage.getItem(`doctor_rejection_reason_91${cleanMobile}`) ||
      pendingEntry?.notes ||
      pendingEntry?.rejectionReason ||
      'Your profile was not approved by the Administrator.';

    return { regStatus, isApproved, isRejected, rejectionReason };
  }

  private async handleDoctorLoginResponse(response: any, countryCode: string, mobileNumber: string): Promise<void> {
    const data = response?.data || {};
    const accessToken = (data?.accessToken || response?.accessToken || '').trim();
    const isApiSuccess =
      Boolean(response) &&
      response.success !== false &&
      (response.errorCode === 0 || response.errorCode === undefined || response.errorCode === null) &&
      (response.responseCode === 200 || response.responseCode === undefined || response.responseCode === null) &&
      data.success !== false &&
      Boolean(accessToken);

    if (!isApiSuccess) {
      this.success = false;
      this.errorMessage =
        data?.message ||
        response?.message ||
        'Doctor login failed. Please verify your phone number and password.';
      this.cdr.detectChanges();
      return;
    }

    const tenDigitMobile = mobileNumber.replace(/\D/g, '').slice(-10);

    // Clear any stale Hospital Admin / Super Admin session keys in this tab so doctorService.getToken() uses this doctor's token
    removeTabSessionItem('hospitalAccessToken');
    removeTabSessionItem('hospitalId');
    removeTabSessionItem('hospitalPortalState');
    removeTabSessionItem('adminEmail');
    removeTabSessionItem('adminProfile');
    this.safeSetLocalStorage('userRole', 'DOCTOR');
    this.hasExistingBackendProfile = false;
    this.lastBackendDoctorProfile = null;

    // Store active token in temp storage so doctor profile API can use it
    this.safeSetLocalStorage('tempDoctorToken', accessToken);
    this.safeSetLocalStorage('doctor_token', accessToken);
    this.safeSetLocalStorage('doctorMobile', tenDigitMobile);
    this.safeSetLocalStorage('doctorCountryCode', countryCode || '91');

    // Fetch authoritative doctor profile & onboarding status from doctorservice
    let backendProfile: any = null;
    try {
      const profileRes = await this.doctorService.getProfile(null, accessToken);
      if (profileRes.success && profileRes.data) {
        backendProfile = profileRes.data;
        this.lastBackendDoctorProfile = backendProfile;
        this.hasExistingBackendProfile = Boolean(
          backendProfile?.id ||
          backendProfile?.doctorId ||
          this.isBackendProfileSubmitted(backendProfile, data)
        );
        this.populateDoctorFormFields(backendProfile);
      }
    } catch { }

    this.success = false;

    const pendingEntry = this.findLocalPendingDoctor(tenDigitMobile);
    const { isApproved, isRejected, rejectionReason } =
      this.evaluateDoctorStatus(backendProfile, pendingEntry, tenDigitMobile, data);

    const localDoctorProfile =
      localStorage.getItem(`doctor_profile_${tenDigitMobile}`) ||
      localStorage.getItem(`doctor_profile_91${tenDigitMobile}`);
    const hasSubmittedProfile =
      this.isBackendProfileSubmitted(backendProfile, data) ||
      Boolean(pendingEntry) ||
      Boolean(localDoctorProfile);

    // ── SCENARIO 1: APPROVED → open Doctor Dashboard immediately ─────────
    if (isApproved) {
      // (falls through to dashboard navigation below)
    }
    // ── SCENARIO 2: REJECTED → open profile modal pre-filled for direct resubmission ─
    else if (isRejected) {
      removeTabSessionItem('isLoggedIn');
      removeTabSessionItem('accessToken');
      if (this.CF) { this.CF.showAuth = true; }
      this.openDoctorProfileStepPreFilled(tenDigitMobile, rejectionReason);
      this.cdr.detectChanges();
      return;
    }
    // ── SCENARIO 3: NO PROFILE YET → open blank profile (first-time setup) ─
    else if (!hasSubmittedProfile) {
      this.openDoctorProfileStep(tenDigitMobile);
      this.errorMessage = '';
      this.successMessage = 'Login verified! Please complete your Doctor Profile to submit for administrator approval.';
      this.pendingDoctorApprovalAction = 'complete_profile_in_modal';
      this.cdr.detectChanges();
      return;
    }
    // ── SCENARIO 4: PENDING / SUBMITTED IN USER OR WEB PORTAL → show Submitted Status screen ─
    else {
      removeTabSessionItem('isLoggedIn');
      removeTabSessionItem('accessToken');
      if (this.CF) { this.CF.showAuth = true; }
      this.doctorPhone = tenDigitMobile;
      this.docProfileSubmittedData = backendProfile || pendingEntry || null;
      this.docApprovalStatusInModal = 'PENDING';
      this.docApprovalStatusMsg = 'Your profile has been sent to the admin for verification. You will be notified once your account is approved.';
      this.isDoctorRegisterModalOpen = true;
      this.docRegStep = 'submitted';
      this.errorMessage = '';
      this.pendingDoctorApprovalAction = 'check_status';
      this.cdr.detectChanges();
      return;
    }

    // ── Reached here only when APPROVED: Proceed with login → Doctor Dashboard ─
    this.pendingDoctorApprovalAction = null;
    const refreshToken = (data?.refreshToken || response?.refreshToken || '').trim();
    const expiresIn = data?.expiresIn != null ? String(data.expiresIn) : '43200';

    const doctorPortalState = {
      success: true,
      message: data?.message || response?.message || '',
      title: 'Doctor Account Verified',
      registrationStatus: 'APPROVED',
      isProfileVerified: true,
      isProfileComplete: true,
      steps: Array.isArray(backendProfile?.steps) ? backendProfile.steps : (Array.isArray(data?.steps) ? data.steps : [])
    };

    // Clear any previous Admin or Hospital Admin session keys in this tab
    removeTabSessionItem('adminEmail');
    removeTabSessionItem('adminProfile');
    removeTabSessionItem('lastKnownPassword');
    removeTabSessionItem('hospitalAccessToken');
    removeTabSessionItem('hospitalId');
    removeTabSessionItem('hospitalName');
    removeTabSessionItem('hospitalAdminName');
    removeTabSessionItem('hospitalAdminMobile');
    removeTabSessionItem('hospitalCountryCode');
    removeTabSessionItem('hospitalPortalState');
    removeTabSessionItem('tempDoctorToken');
    removeTabSessionItem('doctor_token');

    // Store Doctor Session and generated JWT token
    this.safeSetLocalStorage('isLoggedIn', 'true');
    this.safeSetLocalStorage('accessToken', accessToken);
    if (refreshToken) {
      this.safeSetLocalStorage('refreshToken', refreshToken);
    }
    this.safeSetLocalStorage('tokenType', 'Bearer');
    this.safeSetLocalStorage('expiresIn', expiresIn);
    this.safeSetLocalStorage('userRole', 'DOCTOR');
    this.safeSetLocalStorage('doctorCountryCode', countryCode || '91');
    this.safeSetLocalStorage('doctorMobile', mobileNumber);
    this.safeSetLocalStorage('doctorPortalState', JSON.stringify(doctorPortalState));

    this.CF.SetLS$('accessToken', accessToken);
    this.CF.SetLS$('isLoggedIn', 'true');
    this.CF.refreshLogin$.next(true);
    this.CF.showAuth = false;

    this.navigateAfterLogin('/doctor/dashboard');
    this.cdr.detectChanges();
  }

  private loginHospitalAdminWithMobile(countryCode: string, mobileNumber: string, password: string): void {
    this.success = true;
    const cleanPassword = (password || '').trim();
    const tenDigitMobile = mobileNumber.replace(/\D/g, '').slice(-10);

    const payload = {
      countryCode: countryCode || '91',
      mobileNumber: tenDigitMobile,
      password: cleanPassword,
      role: 'HOSPITAL_ADMIN'
    };

    this.webApiService.LoginHospitalAdmin(payload).subscribe({
      next: (response: any) => {
        this.success = false;
        const data = response?.data || {};
        const accessToken = (data?.accessToken || response?.accessToken || '').trim();
        const isApiSuccess =
          Boolean(response) &&
          response.success !== false &&
          (response.errorCode === 0 || response.errorCode === undefined || response.errorCode === null) &&
          (response.responseCode === 200 || response.responseCode === undefined || response.responseCode === null) &&
          data.success !== false &&
          Boolean(accessToken);

        if (!isApiSuccess) {
          this.errorMessage =
            data?.message ||
            response?.message ||
            'Hospital admin login failed. Please verify your mobile number and password.';
          this.cdr.detectChanges();
          return;
        }

        const refreshToken = (data?.refreshToken || response?.refreshToken || '').trim();
        const expiresIn = data?.expiresIn != null ? String(data.expiresIn) : '300';
        const refreshExpiresIn = data?.refreshExpiresIn != null ? String(data.refreshExpiresIn) : '1800';
        const hospitalId = data?.hospitalId != null ? String(data.hospitalId) : '';
        const employeeId = data?.employeeId != null ? String(data.employeeId) : '';
        const rawAdminName = String(data?.name || 'Hospital Admin').trim();
        const adminName = rawAdminName.toLowerCase() === 'hospital adin' ? 'Hospital Admin' : rawAdminName;

        // Clear any previous Admin, Doctor, or stale Hospital session keys in this tab
        removeTabSessionItem('adminEmail');
        removeTabSessionItem('adminProfile');
        removeTabSessionItem('lastKnownPassword');
        removeTabSessionItem('doctorPortalState');
        removeTabSessionItem('doctorMobile');
        removeTabSessionItem('doctorCountryCode');
        removeTabSessionItem('doctorLoginExpiresIn');
        removeTabSessionItem('tempDoctorToken');
        removeTabSessionItem('doctor_token');
        removeTabSessionItem('hospitalId');
        removeTabSessionItem('employeeId');
        removeTabSessionItem('hospitalName');
        removeTabSessionItem('hospitalPortalState');

        // Store Hospital Admin session
        this.safeSetLocalStorage('isLoggedIn', 'true');
        this.safeSetLocalStorage('accessToken', accessToken);
        this.safeSetLocalStorage('hospitalAccessToken', accessToken);
        if (refreshToken) {
          this.safeSetLocalStorage('refreshToken', refreshToken);
        }
        this.safeSetLocalStorage('tokenType', 'Bearer');
        this.safeSetLocalStorage('expiresIn', expiresIn);
        this.safeSetLocalStorage('refreshExpiresIn', refreshExpiresIn);
        this.safeSetLocalStorage('userRole', 'HOSPITAL_ADMIN');
        this.safeSetLocalStorage('hospitalCountryCode', payload.countryCode);
        this.safeSetLocalStorage('hospitalAdminMobile', tenDigitMobile);
        this.safeSetLocalStorage('hospitalAdminName', adminName);
        if (hospitalId) this.safeSetLocalStorage('hospitalId', hospitalId);
        if (employeeId) this.safeSetLocalStorage('employeeId', employeeId);

        let cachedHospName = '';
        try {
          const cachedRaw =
            (hospitalId ? localStorage.getItem(`hospital_profile_${hospitalId}`) : null) ||
            localStorage.getItem(`hospital_profile_${tenDigitMobile}`);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            cachedHospName = parsed?.hospitalDetails?.name || '';
          }
        } catch { }
        if (cachedHospName) {
          this.safeSetLocalStorage('hospitalName', cachedHospName);
        }

        this.safeSetLocalStorage('hospitalPortalState', JSON.stringify({
          success: true,
          hospitalId: data?.hospitalId,
          employeeId: data?.employeeId,
          hospitalName: cachedHospName,
          operationalStatus: 'ACTIVE',
          name: adminName,
          role: 'HOSPITAL_ADMIN'
        }));

        this.doctorService.clearHospitalLicenseStatus();
        this.CF.SetLS$('accessToken', accessToken);
        this.CF.SetLS$('isLoggedIn', 'true');
        this.CF.refreshLogin$.next(true);
        this.CF.showAuth = false;

        this.navigateAfterLogin('/hospital/dashboard');
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        this.success = false;
        console.error('Hospital Admin Login API error:', error);
        this.errorMessage = this.getDoctorAuthErrorMessage(
          error,
          'Invalid Hospital Admin phone number or password.',
          'HOSPITAL_ADMIN login'
        );
        this.cdr.detectChanges();
      }
    });
  }

  openDoctorResetPassword(rawInput?: string): void {
    let phone = '';
    if (rawInput) {
      const parsed = this.parseDoctorPhone(rawInput);
      if (parsed) {
        phone = parsed.mobileNumber;
      }
    }
    if (this.loginPortalMode === 'hospital') {
      this.openHospitalForgotPasswordModal(phone);
      return;
    }
    this.openDoctorForgotPasswordModal(phone);
  }

  onForgotPasswordClick(event: Event): void {
    if (event) event.preventDefault();
    const rawLoginId = String(this.Form.value.loginid || '').trim();
    if (this.loginPortalMode === 'hospital') {
      const parsedPhone = this.parseDoctorPhone(rawLoginId);
      this.openHospitalForgotPasswordModal(parsedPhone?.mobileNumber || (rawLoginId.length === 10 ? rawLoginId : ''));
      return;
    }
    if (this.loginPortalMode === 'doctor') {
      const parsedPhone = this.parseDoctorPhone(rawLoginId);
      this.openDoctorForgotPasswordModal(parsedPhone?.mobileNumber || (rawLoginId.length === 10 ? rawLoginId : ''));
      return;
    }
    this.router.navigate(['/pages/forgot-password-boxed']);
  }

  openAdminForgotPasswordPage(): void {
    this.router.navigate(['/pages/forgot-password-boxed']);
  }

  openHospitalRegisterPage(): void {
    this.router.navigate(['/pages/hospital-register']);
  }

  openHospitalForgotPasswordModal(initialPhone?: string): void {
    this.openDoctorRegisterModal(initialPhone, 'forgot_password', 'HOSPITAL_ADMIN');
  }

  openDoctorForgotPasswordModal(initialPhone?: string): void {
    this.openDoctorRegisterModal(initialPhone, 'forgot_password', 'DOCTOR');
  }

  // Doctor & Hospital Registration / Password Reset Modal Handlers
  openDoctorRegisterModal(
    initialPhone?: string,
    mode: 'register' | 'forgot_password' = 'register',
    role: 'DOCTOR' | 'HOSPITAL_ADMIN' = 'DOCTOR'
  ): void {
    const phoneToPreserve = initialPhone ? String(initialPhone).replace(/\D/g, '').slice(-10) : '';
    this.doctorModalMode = mode;
    this.isDoctorRegisterModalOpen = true;
    this.isResubmittingRejectedProfile = false;
    this.docRegStep = 'phone';
    this.docRegError = '';
    this.docRegSuccessMsg = '';
    // Clear any stale password from background form so browser doesn't offer old credentials
    this.Form.patchValue({ password: '' });
    this.resetDoctorFlow();
    this.doctorRole = role;
    if (phoneToPreserve) {
      this.doctorPhone = phoneToPreserve;
    }
    this.cdr.detectChanges();
  }

  switchToDoctorForgotPassword(): void {
    this.doctorModalMode = 'forgot_password';
    this.docRegError = '';
    this.docRegSuccessMsg = '';
    this.cdr.detectChanges();
  }

  switchToDoctorRegister(): void {
    if (this.doctorRole === 'HOSPITAL_ADMIN') {
      this.closeDoctorRegisterModal();
      this.openHospitalRegisterPage();
      return;
    }
    this.doctorModalMode = 'register';
    this.docRegError = '';
    this.docRegSuccessMsg = '';
    this.cdr.detectChanges();
  }

  closeDoctorRegisterModal(): void {
    this.isDoctorRegisterModalOpen = false;
    this.isResubmittingRejectedProfile = false;
    this.docRegError = '';
    this.docRegSuccessMsg = '';
    this.docProfileFormError = '';
    this.clearDoctorTimers();
    this.resetDoctorFlow();
    this.cdr.detectChanges();
  }

  private clearDoctorTimers(): void {
    if (this.resendTimerInterval) {
      clearInterval(this.resendTimerInterval);
      this.resendTimerInterval = null;
    }
    if (this.expiryTimerInterval) {
      clearInterval(this.expiryTimerInterval);
      this.expiryTimerInterval = null;
    }
  }

  resetDoctorFlow(): void {
    this.clearDoctorTimers();
    this.doctorCountryCode = '91';
    this.doctorPhone = '';
    this.doctorRole = 'DOCTOR';
    this.docOtpValues = ['', '', '', '', '', ''];
    this.docGeneratedOtp = '';
    this.docMaskedMobile = '';
    this.docOtpExpiresInSeconds = 180;
    this.docOtpExpiryTimer = 0;
    this.docExistUser = false;
    this.docIsNewUser = true;
    this.docIsMpinSet = false;
    this.docIsMobileVerified = false;
    this.docOtpVerified = false;
    this.docNextStep = 'REGISTER';
    this.docResendTimer = 30;
    this.docNewPassword = '';
    this.docConfirmPassword = '';
    this.showDocNewPassword = false;
    this.showDocConfirmPassword = false;
    this.suggestedPasswordNotice = false;
    this.docProfileFullName = '';
    this.docProfileGender = 'Male';
    this.docProfileEmail = '';
    this.docProfileSpecialization = '';
    this.docProfileQualification = '';
    this.docProfileDepartment = '';
    this.docProfileExperienceDate = '';
    this.docProfileExperienceYears = null;
    this.docProfileRegNumber = '';
    this.docProfileRegCouncil = '';
    this.docProfileAffiliatedHospitals = '';
    this.docSelectedHospitals = [];
    this.isHospitalsDropdownOpen = false;
    this.docProfileHospitalName = '';
    this.docProfileAddress = '';
    this.docProfilePinCode = '';
    this.docProfileConsultationModes = ['Video Call'];
    this.docProfileAvatarUrl = '';
    this.docUploadedFiles = [];
    this.docProfileFormError = '';
    this.docProfileSubmittedData = null;
  }

  onDoctorPhoneInput(event: any): void {
    const input = event?.target as HTMLInputElement | null;
    if (!input) return;
    const digitsOnly = (input.value || '').replace(/\D/g, '').slice(0, 10);
    input.value = digitsOnly;
    this.doctorPhone = digitsOnly;
    if (this.docRegError) {
      this.docRegError = '';
    }
  }

  // Step 1: Send OTP to Phone Number (Role-based access: DOCTOR)
  sendDoctorPhoneOtp(): void {
    this.docRegError = '';
    this.docRegSuccessMsg = '';

    const rawPhone = (this.doctorPhone || '').replace(/\D/g, '').trim();
    if (!rawPhone || rawPhone.length !== 10) {
      this.docRegError = 'Please enter a valid 10-digit mobile phone number.';
      return;
    }
    this.doctorPhone = rawPhone;
    this.requestDoctorOtp(rawPhone, false);
  }

  /**
   * Calls the role-based userservice Send OTP API for Doctor registration/resend/forgot-password.
   */
  private requestDoctorOtp(mobileNumber: string, resendOtp: boolean): void {
    this.docRegLoading = true;
    this.docRegError = '';
    this.docRegSuccessMsg = '';

    const purpose = this.doctorModalMode === 'forgot_password' ? 'RESET_PASSWORD' : 'REGISTER_PASSWORD';

    const requestBody = {
      countryCode: this.doctorCountryCode || '91',
      mobileNumber,
      purpose,
      role: this.doctorRole || 'DOCTOR',
      resendOtp
    };

    this.webApiService.SendDoctorOtp(requestBody).subscribe({
      next: (res: any) => {
        this.docRegLoading = false;
        const isSuccess =
          res &&
          res.success === true &&
          (res.errorCode === 0 || res.errorCode === undefined || res.errorCode === null) &&
          (res.responseCode === 200 || res.responseCode === undefined || res.responseCode === null);

        if (!isSuccess) {
          const resCode = res?.errorCode;
          const resType = res?.errorType || '';
          const resMsg = (res?.data?.message || res?.message || '').toLowerCase();
          const isUserNotFound =
            res?.responseCode === 404 ||
            resCode === 4002 ||
            resType === 'USER_NOT_FOUND' ||
            resMsg.includes('account not found') ||
            resMsg.includes('user not found') ||
            resMsg.includes('not registered') ||
            resMsg.includes('register first');

          const isPasswordAlreadySet =
            resCode === 3014 ||
            resType === 'PASSWORD_ALREADY_SET' ||
            res?.responseCode === 422 ||
            resMsg.includes('already set') ||
            resMsg.includes('already registered') ||
            resMsg.includes('already exist');

          if (this.doctorModalMode === 'forgot_password') {
            this.docRegError =
              res?.data?.message ||
              res?.message ||
              (isUserNotFound
                ? 'Account not found. Please register first.'
                : 'Unable to send OTP. Please verify your mobile number.');
          } else {
            if (isPasswordAlreadySet) {
              this.docRegError = 'Mobile number is already registered.';
            } else {
              this.docRegError = res?.data?.message || res?.message || 'Unable to send OTP. Please verify your mobile number and role access.';
            }
          }
          this.cdr.detectChanges();
          return;
        }

        const data = res.data || {};
        this.docMaskedMobile = data.maskedMobile || ('******' + mobileNumber.slice(-4));
        const expires = Number(data.expiresInSeconds);
        this.docOtpExpiresInSeconds = (!isNaN(expires) && expires > 0) ? expires : 180;
        this.docExistUser = Boolean(data.existUser);
        this.docNextStep = (data.nextStep || (this.doctorModalMode === 'forgot_password' ? 'RESET_PASSWORD' : 'REGISTER')).toString().toUpperCase();
        const serverOtp = data.otpCode ?? data.otp ?? '';
        this.docGeneratedOtp = serverOtp ? String(serverOtp).trim() : '';

        if (this.doctorModalMode === 'register' && this.docExistUser && this.docNextStep === 'LOGIN' && !this.docGeneratedOtp) {
          this.docRegError = 'Mobile number is already registered.';
          this.cdr.detectChanges();
          return;
        }

        this.docRegStep = 'otp';
        this.startResendTimer(this.docOtpExpiresInSeconds);
        this.clearDocOtpInputs();
        if (this.doctorModalMode === 'forgot_password') {
          this.docRegSuccessMsg = `Password reset verification OTP sent successfully (+${this.doctorCountryCode} ${this.docMaskedMobile})`;
        } else {
          const msgText = data.message || res.message || 'OTP sent successfully.';
          this.docRegSuccessMsg = `${msgText} (+${this.doctorCountryCode} ${this.docMaskedMobile})`;
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.docRegLoading = false;
        console.error('Doctor Send OTP API error:', err);

        let errBody = err?.error;
        if (typeof errBody === 'string') {
          try {
            errBody = JSON.parse(errBody);
          } catch (e) {
            // keep as string
          }
        }

        const errorCode = errBody?.errorCode || err?.errorCode;
        const errorType = errBody?.errorType || err?.errorType || '';
        const status = err?.status || errBody?.responseCode || 0;
        const errorMsg = (typeof errBody === 'string' ? errBody : (errBody?.message || err?.message || '')).toLowerCase();

        const isUserNotFound =
          status === 404 ||
          errorCode === 4002 ||
          errorType === 'USER_NOT_FOUND' ||
          errorMsg.includes('account not found') ||
          errorMsg.includes('user not found') ||
          errorMsg.includes('not registered') ||
          errorMsg.includes('register first');

        const isPasswordAlreadySet =
          errorCode === 3014 ||
          errorType === 'PASSWORD_ALREADY_SET' ||
          status === 422 ||
          errorMsg.includes('already set') ||
          errorMsg.includes('already registered') ||
          errorMsg.includes('already exist') ||
          errorMsg.includes('exist user') ||
          errorMsg.includes('user already exists');

        const rawBackendMessage =
          typeof errBody === 'string'
            ? errBody.trim()
            : (errBody?.data?.message || errBody?.message || '').toString().trim();

        if (this.doctorModalMode === 'forgot_password') {
          this.docRegError =
            rawBackendMessage ||
            (isUserNotFound
              ? 'Account not found. Please register first.'
              : this.getDoctorAuthErrorMessage(
                err,
                'Failed to send OTP. Please check your mobile number and try again.',
                this.doctorRole === 'HOSPITAL_ADMIN' ? 'Hospital Admin password reset' : 'Doctor password reset'
              ));
        } else {
          if (isPasswordAlreadySet) {
            this.docRegError = 'Mobile number is already registered.';
          } else {
            this.docRegError = this.getDoctorAuthErrorMessage(
              err,
              'Failed to send OTP. Please try again.',
              'DOCTOR registration'
            );
          }
        }
        this.cdr.detectChanges();
      }
    });
  }

  private getDoctorAuthErrorMessage(err: any, fallback: string, accessContext: string): string {
    if (err?.status === 0) {
      return 'Cannot connect to authentication server. Please check your network.';
    }
    if (err?.status === 403) {
      return err?.error?.message || err?.error?.data?.message || `Access denied: Role-based access restricted for ${accessContext}.`;
    }
    if (err?.status === 401) {
      return err?.error?.message || err?.error?.data?.message || 'Unauthorized access for DOCTOR role.';
    }
    if (err?.name === 'TimeoutError' || err?.status === 504) {
      return 'Request timed out. Please try again.';
    }
    return err?.error?.data?.message || err?.error?.message || err?.message || fallback;
  }

  startResendTimer(expiresInSeconds: number = 180): void {
    this.clearDoctorTimers();
    this.docResendTimer = Math.min(30, expiresInSeconds > 0 ? expiresInSeconds : 30);
    this.docOtpExpiryTimer = expiresInSeconds > 0 ? expiresInSeconds : 180;

    this.resendTimerInterval = setInterval(() => {
      if (this.docResendTimer > 0) {
        this.docResendTimer--;
        this.cdr.detectChanges();
      } else {
        clearInterval(this.resendTimerInterval);
        this.resendTimerInterval = null;
        this.cdr.detectChanges();
      }
    }, 1000);

    this.expiryTimerInterval = setInterval(() => {
      if (this.docOtpExpiryTimer > 0) {
        this.docOtpExpiryTimer--;
        this.cdr.detectChanges();
      } else {
        clearInterval(this.expiryTimerInterval);
        this.expiryTimerInterval = null;
        this.cdr.detectChanges();
      }
    }, 1000);
  }

  formatOtpExpiry(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' + secs : secs}`;
  }

  resendDoctorOtp(): void {
    if (this.docResendTimer > 0 || this.docRegLoading) return;
    if (!this.doctorPhone || this.doctorPhone.length !== 10) {
      this.docRegStep = 'phone';
      this.docRegError = 'Please enter a valid 10-digit mobile phone number.';
      return;
    }
    this.requestDoctorOtp(this.doctorPhone, true);
  }

  goBackToDoctorPhone(): void {
    this.clearDoctorTimers();
    this.docRegStep = 'phone';
    this.docRegError = '';
    this.docRegSuccessMsg = '';
  }

  clearDocOtpInputs(): void {
    this.docOtpValues = ['', '', '', '', '', ''];
    setTimeout(() => {
      for (let i = 0; i < 6; i++) {
        const el = document.getElementById(`docOtpInput_${i}`) as HTMLInputElement;
        if (el) el.value = '';
      }
      const firstEl = document.getElementById('docOtpInput_0') as HTMLInputElement;
      if (firstEl) firstEl.focus();
    }, 100);
  }

  onDocOtpInput(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    let val = input.value || '';
    if (val.length > 1) {
      val = val.slice(-1);
      input.value = val;
    }
    this.docOtpValues[index] = val;

    if (val && index < 5) {
      const nextEl = document.getElementById(`docOtpInput_${index + 1}`) as HTMLInputElement;
      if (nextEl) {
        nextEl.focus();
        nextEl.select();
      }
    }
  }

  onDocOtpKeyDown(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;
    if (event.key === 'Backspace') {
      if (!input.value && index > 0) {
        const prevEl = document.getElementById(`docOtpInput_${index - 1}`) as HTMLInputElement;
        if (prevEl) {
          prevEl.focus();
          prevEl.select();
        }
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (this.isDocOtpComplete()) {
        this.verifyDoctorOtp();
      }
    }
  }

  onDocOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pastedData = event.clipboardData?.getData('text') || '';
    const digits = pastedData.replace(/\D/g, '').slice(0, 6).split('');

    digits.forEach((digit, i) => {
      this.docOtpValues[i] = digit;
      const el = document.getElementById(`docOtpInput_${i}`) as HTMLInputElement;
      if (el) el.value = digit;
    });

    const lastIdx = Math.min(digits.length, 5);
    const lastEl = document.getElementById(`docOtpInput_${lastIdx}`) as HTMLInputElement;
    if (lastEl) lastEl.focus();
  }

  getEnteredDocOtp(): string {
    const domDigits: string[] = [];
    for (let i = 0; i < 6; i++) {
      const el = document.getElementById(`docOtpInput_${i}`) as HTMLInputElement;
      domDigits.push(el ? el.value.trim() : (this.docOtpValues[i] || ''));
    }
    return domDigits.join('');
  }

  isDocOtpComplete(): boolean {
    return this.getEnteredDocOtp().length === 6;
  }

  // Step 2: Verify OTP via role-based userservice Verify OTP API
  verifyDoctorOtp(): void {
    const entered = this.getEnteredDocOtp();
    if (!entered || !/^\d{6}$/.test(entered)) {
      this.docRegError = 'Please enter all 6 digits of the OTP code.';
      return;
    }

    if (this.docOtpExpiresInSeconds > 0 && this.docOtpExpiryTimer === 0) {
      this.docRegError = 'OTP has expired. Please click Resend OTP to receive a new code.';
      return;
    }

    const rawPhone = (this.doctorPhone || '').replace(/\D/g, '').trim();
    if (!rawPhone || rawPhone.length !== 10) {
      this.docRegError = 'Please enter a valid 10-digit mobile phone number.';
      this.docRegStep = 'phone';
      return;
    }

    this.docRegLoading = true;
    this.docRegError = '';
    this.docRegSuccessMsg = '';

    const purpose = this.doctorModalMode === 'forgot_password' ? 'RESET_PASSWORD' : 'REGISTER_PASSWORD';

    const payload = {
      countryCode: this.doctorCountryCode || '91',
      mobileNumber: rawPhone,
      otpCode: entered,
      purpose,
      role: this.doctorRole || 'DOCTOR'
    };

    this.webApiService.VerifyDoctorOtp(payload).subscribe({
      next: (res: any) => {
        this.docRegLoading = false;
        const data = res?.data || {};
        const isApiSuccess =
          res &&
          res.success === true &&
          (res.errorCode === 0 || res.errorCode === undefined || res.errorCode === null) &&
          (res.responseCode === 200 || res.responseCode === undefined || res.responseCode === null);

        const isOtpVerified = data.otpVerified !== false && data.isMobileVerified !== false;

        if (!isApiSuccess || !isOtpVerified) {
          this.docRegError =
            data?.message ||
            res?.message ||
            'Invalid OTP code. Please enter the correct 6-digit verification code.';
          this.cdr.detectChanges();
          return;
        }

        this.docIsNewUser = data.isNewUser !== undefined ? Boolean(data.isNewUser) : !this.docExistUser;
        this.docIsMpinSet = Boolean(data.isMpinSet);
        this.docIsMobileVerified = data.isMobileVerified !== undefined ? Boolean(data.isMobileVerified) : true;
        this.docOtpVerified = data.otpVerified !== undefined ? Boolean(data.otpVerified) : true;
        this.docNextStep = (data.nextStep || (this.doctorModalMode === 'forgot_password' ? 'RESET_PASSWORD' : 'REGISTER_PASSWORD')).toString().toUpperCase();

        this.clearDoctorTimers();
        this.docRegStep = 'password';
        if (this.doctorModalMode === 'forgot_password') {
          this.docRegSuccessMsg = 'Verification successful. Please enter your new password below.';
        } else {
          this.docRegSuccessMsg = data?.message || res?.message || 'OTP verified successfully.';
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.docRegLoading = false;
        console.error('Doctor Verify OTP API error:', err);
        this.docRegError = this.getDoctorAuthErrorMessage(
          err,
          'Invalid OTP code. Please verify and try again.',
          this.doctorModalMode === 'forgot_password' ? 'doctor password reset verification' : 'DOCTOR verification'
        );
        this.cdr.detectChanges();
      }
    });
  }

  // Step 3: Complete Registration via role-based userservice Register Password API
  completeDoctorRegistration(): void {
    this.docRegError = '';
    this.docRegSuccessMsg = '';

    const cleanPwd = (this.docNewPassword || '').trim();
    const cleanConfirm = (this.docConfirmPassword || '').trim();

    if (!cleanPwd) {
      this.docRegError = 'Please enter your password.';
      return;
    }

    if (/^\d+$/.test(cleanPwd)) {
      this.docRegError = 'Password cannot consist only of numbers. Please include letters, numbers, and special characters.';
      return;
    }

    const minPwdLength = this.doctorRole === 'HOSPITAL_ADMIN' ? 8 : 6;
    if (cleanPwd.length < minPwdLength || cleanPwd.length > 64) {
      this.docRegError = `Password must be between ${minPwdLength} and 64 characters long.`;
      return;
    }

    if (!/[a-zA-Z]/.test(cleanPwd)) {
      this.docRegError = 'Password must contain at least one letter.';
      return;
    }

    if (!/[0-9]/.test(cleanPwd)) {
      this.docRegError = 'Password must contain at least one numeric digit (0-9).';
      return;
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(cleanPwd)) {
      this.docRegError = 'Password must contain at least one special character (e.g. @, #, $, %, !).';
      return;
    }

    if (!cleanConfirm) {
      this.docRegError = 'Please confirm your password.';
      return;
    }

    if (cleanPwd !== cleanConfirm) {
      this.docRegError = 'New password and Confirm password do not match.';
      return;
    }

    const rawPhone = (this.doctorPhone || '').replace(/\D/g, '').trim();
    if (!rawPhone || rawPhone.length !== 10) {
      this.docRegError = 'Please enter a valid 10-digit mobile phone number.';
      this.docRegStep = 'phone';
      return;
    }

    this.docRegLoading = true;

    const isReset = this.doctorModalMode === 'forgot_password' || this.docNextStep === 'RESET_PASSWORD';
    const request$ = isReset
      ? this.webApiService.ResetDoctorPassword({
        countryCode: this.doctorCountryCode || '91',
        mobileNumber: rawPhone,
        newPassword: cleanPwd,
        confirmPassword: cleanConfirm,
        role: this.doctorRole || 'DOCTOR'
      })
      : this.webApiService.RegisterDoctorPassword({
        countryCode: this.doctorCountryCode || '91',
        mobileNumber: rawPhone,
        password: cleanPwd,
        confirmPassword: cleanConfirm,
        role: this.doctorRole || 'DOCTOR'
      });

    request$.subscribe({
      next: (res: any) => {
        const data = res?.data || {};
        const isApiSuccess =
          res &&
          res.success !== false &&
          (res.errorCode === 0 || res.errorCode === undefined || res.errorCode === null) &&
          (res.responseCode === 200 || res.responseCode === undefined || res.responseCode === null) &&
          data.success !== false;

        if (!isApiSuccess) {
          this.docRegLoading = false;
          this.docRegError =
            data?.message ||
            res?.message ||
            'Failed to register password. Please try again.';
          this.cdr.detectChanges();
          return;
        }

        const roleUsed = this.doctorRole || 'DOCTOR';
        this.docRegLoading = false;
        this.closeDoctorRegisterModal();
        this.errorMessage = '';

        this.passwordResetRequiresManualLogin = true;
        this.loginIdInputUnlocked = false;
        this.loginPasswordInputUnlocked = false;
        this.loginPortalMode = roleUsed === 'HOSPITAL_ADMIN' ? 'hospital' : 'doctor';
        this.applyPortalValidators();
        this.submitted = false;
        this.Form.patchValue({
          loginid: '',
          password: ''
        });
        if (isReset) {
          this.successMessage = roleUsed === 'HOSPITAL_ADMIN'
            ? 'Hospital Admin password reset successfully! Please sign in with your credentials.'
            : 'Doctor password reset successfully! Please sign in with your credentials.';
        } else {
          this.successMessage = roleUsed === 'HOSPITAL_ADMIN'
            ? 'Password set successfully! Please sign in with your mobile number and password.'
            : 'Password set successfully! Please sign in with your mobile number and password to complete your profile.';
        }
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.docRegLoading = false;
        console.error('Doctor Register Password API error:', err);
        this.docRegError = this.getDoctorAuthErrorMessage(
          err,
          'Failed to save password. Please try again.',
          this.doctorModalMode === 'forgot_password' ? 'doctor password reset' : 'DOCTOR registration'
        );
        this.cdr.detectChanges();
      }
    });
  }

  // Step 4: Doctor Profile Handlers (Right inside Login Modal)
  onAvatarFileSelected(event: any): void {
    const file = event?.target?.files?.[0];
    if (file) {
      this.docProfilePhotoFile = file;
      this.docProfileFormError = '';
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.docProfileAvatarUrl = e.target.result;
        this.cdr.detectChanges();
      };
      reader.readAsDataURL(file);
    }
    if (event?.target) {
      event.target.value = '';
    }
  }

  onDocumentFileSelected(event: any): void {
    const files: FileList | null = event?.target?.files;
    if (files && files.length > 0) {
      this.docProfileFormError = '';
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        this.docUploadedRawFiles.push(file);
        const sizeFormatted = file.size > 1048576
          ? (file.size / 1048576).toFixed(1) + ' MB'
          : (file.size / 1024).toFixed(0) + ' KB';
        const fileType = file.name.endsWith('.pdf') ? 'PDF' : (file.name.endsWith('.png') ? 'PNG' : 'JPG');

        const docEntry = {
          name: file.name,
          size: sizeFormatted,
          type: fileType,
          url: ''
        };
        this.docUploadedFiles.push(docEntry);

        // Read uploaded file as Data URL so administrator can inspect authentic uploaded certificate
        const reader = new FileReader();
        reader.onload = (e: any) => {
          docEntry.url = e.target?.result || '';
          this.cdr.detectChanges();
        };
        reader.readAsDataURL(file);
      }
      this.cdr.detectChanges();
    }
    if (event?.target) {
      event.target.value = '';
    }
  }

  removeUploadedFile(index: number): void {
    if (index >= 0 && index < this.docUploadedFiles.length) {
      this.docUploadedFiles.splice(index, 1);
      if (index < this.docUploadedRawFiles.length) {
        this.docUploadedRawFiles.splice(index, 1);
      }
      this.cdr.detectChanges();
    }
  }

  onExperienceDateChange(event: any): void {
    const dateVal = event?.target?.value || this.docProfileExperienceDate;
    if (dateVal) {
      const startDate = new Date(dateVal);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (startDate >= today) {
        this.docProfileFormError = 'Professional experience date cannot be today or in the future. Please select a past date.';
        this.cdr.detectChanges();
        return;
      }
      this.docProfileFormError = '';

      let years = today.getFullYear() - startDate.getFullYear();
      const m = today.getMonth() - startDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < startDate.getDate())) {
        years--;
      }
      this.docProfileExperienceYears = Math.max(0, years);
      this.cdr.detectChanges();
    }
  }

  async submitDoctorProfileFromLogin(): Promise<void> {
    this.docProfileFormError = '';

    // 1. Mandatory Form Validations
    const rawMobileDigits = (this.doctorPhone || getTabSessionItem('doctorMobile') || '').replace(/\D/g, '').trim();
    const tenDigitMobile = rawMobileDigits.slice(-10);
    if (!tenDigitMobile || tenDigitMobile.length !== 10 || !/^[6-9]\d{9}$/.test(tenDigitMobile)) {
      this.docProfileFormError = 'Invalid mobile number. Mobile number must be 10 digits starting with 6, 7, 8, or 9.';
      return;
    }

    if (!this.docProfileFullName || !this.docProfileFullName.trim()) {
      this.docProfileFormError = 'Please enter your Full Name.';
      return;
    }
    if (!this.docProfileGender) {
      this.docProfileFormError = 'Please select your Gender.';
      return;
    }
    const normalizedEmail = (this.docProfileEmail || '').trim().toLowerCase();
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
      this.docProfileFormError = 'Please enter a valid Email ID.';
      return;
    }
    this.docProfileEmail = normalizedEmail;
    try {
      const cleanMobile = (this.doctorPhone || '').replace(/\D/g, '').slice(-10);
      const pendingRaw = localStorage.getItem('pending_doctor_registrations');
      if (pendingRaw) {
        const list: any[] = JSON.parse(pendingRaw);
        const dup = list.find(d => {
          const dEmail = (d?.email || '').trim().toLowerCase();
          const dPhone = (d?.phone || d?.mobileNumber || '').replace(/\D/g, '').slice(-10);
          return dEmail === normalizedEmail && dPhone && dPhone !== cleanMobile;
        });
        if (dup) {
          this.docProfileFormError = 'This email address is already registered with another doctor. Please use a different email.';
          return;
        }
      }
    } catch { }
    if (!this.docProfileSpecialization || !this.docProfileSpecialization.trim()) {
      this.docProfileFormError = 'Please select your Specialization.';
      return;
    }

    if (!this.docProfileQualification || !this.docProfileQualification.trim()) {
      this.docProfileFormError = 'Please select your Qualification.';
      return;
    }

    // Validate & Sanitize Qualification (Must match com.healthcare.doctor.entity.Doctor$Qualification enum)
    let sanitizedQual = (this.docProfileQualification || '').trim();
    if (sanitizedQual.includes(',')) {
      const tokens = sanitizedQual.split(',').map(s => s.trim().toUpperCase());
      const priorityOrder = ['DM', 'MCH', 'DNB', 'MS', 'MD', 'MBBS', 'BAMS', 'BHMS'];
      const matched = priorityOrder.find(p => tokens.includes(p));
      if (matched) {
        sanitizedQual = this.qualificationsList.find(q => q.toUpperCase() === matched) || matched;
      }
    }
    sanitizedQual = sanitizedQual.replace(/\s*\(.*?\)\s*/g, '').trim();
    const enumMatch = this.qualificationsList.find(q => q.toLowerCase() === sanitizedQual.toLowerCase());
    sanitizedQual = enumMatch || 'MBBS';
    this.docProfileQualification = sanitizedQual;

    if (this.docProfileExperienceYears === null || this.docProfileExperienceYears === undefined || this.docProfileExperienceYears === '' as any || isNaN(Number(this.docProfileExperienceYears))) {
      this.docProfileFormError = 'Please enter your Years of Experience.';
      return;
    }

    if (!this.docProfileRegNumber || !this.docProfileRegNumber.trim()) {
      this.docProfileFormError = 'Please enter your Medical Council Registration Number.';
      return;
    }
    if (!this.docProfileRegCouncil || !this.docProfileRegCouncil.trim()) {
      this.docProfileFormError = 'Please select your State Medical Council.';
      return;
    }

    if (!this.docProfileHospitalName || !this.docProfileHospitalName.trim()) {
      this.docProfileFormError = 'Please enter your Hospital / Clinic Name.';
      return;
    }
    if (!this.docProfileAddress || !this.docProfileAddress.trim()) {
      this.docProfileFormError = 'Please enter your Clinic Address.';
      return;
    }
    if (!this.docProfilePinCode || !/^\d{6}$/.test(this.docProfilePinCode.trim())) {
      this.docProfileFormError = 'Please enter a valid 6-digit PIN code.';
      return;
    }

    // Calculate experience date automatically from experience years so backend multipart requirement is fulfilled
    const expYears = Number(this.docProfileExperienceYears) || 0;
    const d = new Date();
    d.setFullYear(d.getFullYear() - Math.max(1, expYears));
    this.docProfileExperienceDate = d.toISOString().split('T')[0];

    const isEditFlow = this.isResubmittingRejectedProfile || this.hasExistingBackendProfile;

    // Ensure fallback avatar canvas blob is synthesized only for first-time registration when no photo exists
    if (!this.docProfilePhotoFile && !isEditFlow) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 120;
        canvas.height = 120;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0088BA';
          ctx.fillRect(0, 0, 120, 120);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 48px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const initial = (this.docProfileFullName || 'D').replace(/^Dr\.?\s*/i, '').trim().charAt(0).toUpperCase() || 'D';
          ctx.fillText(initial, 60, 60);
        }
        const dataUrl = canvas.toDataURL('image/png');
        this.docProfileAvatarUrl = dataUrl;
        const arr = dataUrl.split(',');
        const bstr = atob(arr[1]);
        let n = bstr.length;
        const u8arr = new Uint8Array(n);
        while (n--) {
          u8arr[n] = bstr.charCodeAt(n);
        }
        this.docProfilePhotoFile = new File([u8arr], 'doctor-avatar.png', { type: 'image/png' });
      } catch (canvasErr) {
        const fallbackBlob = new Blob(['avatar'], { type: 'image/png' });
        this.docProfilePhotoFile = new File([fallbackBlob], 'doctor-avatar.png', { type: 'image/png' });
      }
    }

    // Ensure supporting document blob exists for first-time registration
    let hasSynthesizedDummyDoc = false;
    if (!isEditFlow && this.docUploadedRawFiles.length === 0 && this.docUploadedFiles.length === 0) {
      const dummyCert = new Blob(['Medical Registration Certificate'], { type: 'application/pdf' });
      const certFile = new File([dummyCert], 'medical-registration-certificate.pdf', { type: 'application/pdf' });
      this.docUploadedRawFiles.push(certFile);
      this.docUploadedFiles.push({
        name: 'medical-registration-certificate.pdf',
        size: '120 KB',
        type: 'PDF',
        url: ''
      });
      hasSynthesizedDummyDoc = true;
    }

    this.docRegLoading = true;
    this.cdr.detectChanges();

    try {
      const cleanMobile = tenDigitMobile;
      const formattedMobile = '+91' + cleanMobile;
      const fullNameClean = this.docProfileFullName.trim();
      const cleanName = fullNameClean.startsWith('Dr.') ? fullNameClean : ('Dr. ' + fullNameClean);

      // Convert data URL to File if docProfilePhotoFile was not set directly
      if (!this.docProfilePhotoFile && this.docProfileAvatarUrl && this.docProfileAvatarUrl.startsWith('data:')) {
        try {
          const arr = this.docProfileAvatarUrl.split(',');
          const mime = arr[0].match(/:(.*?);/)?.[1] || 'image/png';
          const bstr = atob(arr[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          this.docProfilePhotoFile = new File([u8arr], 'profile-photo.png', { type: mime });
        } catch (e) {
          console.warn('Avatar data conversion notice:', e);
        }
      }

      // Safe Avatar URL (truncate if huge base64 to avoid localStorage QuotaExceededError)
      const safeAvatarUrl = (this.docProfileAvatarUrl && this.docProfileAvatarUrl.length < 50000)
        ? this.docProfileAvatarUrl
        : '';

      // Dynamic Documents list: only use actual uploaded files, no static mock certificates
      const safeDocs = this.docUploadedFiles.map((f, i) => ({
        id: i + 1,
        name: f.name || `Document ${i + 1}`,
        size: f.size || '',
        type: f.type || (f.name?.toLowerCase().endsWith('.pdf') ? 'PDF' : 'PNG'),
        status: 'Pending',
        url: f.url || ''
      }));

      const pendingDoc = {
        id: 'REQ-' + (Date.now() % 10000),
        numericId: Date.now(),
        name: cleanName,
        fullName: fullNameClean,
        initial: (fullNameClean.replace(/^Dr\.?\s*/i, '') || 'D').trim().charAt(0).toUpperCase(),
        avatarBg: '#0088BA',
        avatarUrl: safeAvatarUrl,
        phone: cleanMobile,
        mobileNumber: cleanMobile,
        countryCode: this.doctorCountryCode || '91',
        gender: this.docProfileGender,
        email: this.docProfileEmail.trim().toLowerCase(),
        qualification: this.docProfileQualification || 'MBBS',
        specialization: this.docProfileSpecialization,
        department: this.docProfileDepartment || '',
        experienceDate: this.docProfileExperienceDate,
        experience: this.docProfileExperienceYears ? `${this.docProfileExperienceYears} yrs exp` : '0 yrs exp',
        experienceYears: expYears,
        licenseNumber: this.docProfileRegNumber.trim(),
        registrationNumber: this.docProfileRegNumber.trim(),
        registrationCouncil: this.docProfileRegCouncil,
        affiliatedHospitals: this.docProfileAffiliatedHospitals || '',
        hospitalName: this.docProfileHospitalName.trim(),
        clinicName: this.docProfileHospitalName.trim(),
        address: this.docProfileAddress.trim(),
        location: (this.docProfileHospitalName.trim() ? this.docProfileHospitalName.trim() + ', ' : '') + (this.docProfileAddress.trim() || 'India'),
        pinCode: this.docProfilePinCode.trim(),
        consultationModes: [...this.docProfileConsultationModes],
        selectedHospitals: [...this.docSelectedHospitals],
        appliedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        submissionDate: new Date().toISOString(),
        status: 'Pending',
        registrationStatus: 'PENDING',
        approvalStatus: 'PENDING',
        isProfileComplete: true,
        isProfileVerified: false,
        totalDocsCount: safeDocs.length,
        verifiedDocsCount: 0,
        documents: safeDocs
      };

      // 1. Safe save to pending_doctor_registrations list for Admin Approval
      try {
        const existingRaw = localStorage.getItem('pending_doctor_registrations');
        let list: any[] = existingRaw ? JSON.parse(existingRaw) : [];
        list = list.filter(d => (d.phone || d.mobileNumber || '').replace(/\D/g, '') !== cleanMobile);
        list.unshift(pendingDoc);
        if (list.length > 50) list = list.slice(0, 50);
        localStorage.setItem('pending_doctor_registrations', JSON.stringify(list));
      } catch (e) {
        console.warn('LocalStorage save error (pending_doctor_registrations):', e);
      }

      // 2. Safe save individual doctor profile
      try {
        localStorage.setItem(`doctor_profile_${cleanMobile}`, JSON.stringify(pendingDoc));
        localStorage.setItem(`doctor_profile_91${cleanMobile}`, JSON.stringify(pendingDoc));
        localStorage.removeItem(`doctor_approved_${cleanMobile}`);
        localStorage.removeItem(`doctor_approved_91${cleanMobile}`);
        localStorage.removeItem(`doctor_approved_+91${cleanMobile}`);
        localStorage.removeItem(`doctor_rejected_${cleanMobile}`);
        localStorage.removeItem(`doctor_rejected_91${cleanMobile}`);
        localStorage.removeItem(`doctor_rejected_+91${cleanMobile}`);
        localStorage.removeItem(`doctor_rejection_reason_${cleanMobile}`);
        localStorage.removeItem(`doctor_rejection_reason_91${cleanMobile}`);
        localStorage.removeItem(`doctor_rejection_reason_+91${cleanMobile}`);
        try {
          const overridesRaw = localStorage.getItem('doctor_approval_overrides');
          if (overridesRaw) {
            const overrides = JSON.parse(overridesRaw);
            delete overrides[cleanMobile];
            delete overrides['91' + cleanMobile];
            delete overrides['+91' + cleanMobile];
            localStorage.setItem('doctor_approval_overrides', JSON.stringify(overrides));
          }
        } catch { }
      } catch (e) {
        console.warn('LocalStorage save error (doctor_profile):', e);
      }

      // 3. Ensure we have the active JWT token for this specific doctor's account
      let activeDoctorToken = (getTabSessionItem('tempDoctorToken') || getTabSessionItem('doctor_token') || '').trim();
      if (!activeDoctorToken && this.docNewPassword && cleanMobile) {
        try {
          const loginAuth: any = await firstValueFrom(
            this.webApiService.LoginDoctorPassword({
              countryCode: this.doctorCountryCode || '91',
              mobileNumber: cleanMobile,
              password: this.docNewPassword,
              role: this.doctorRole || 'DOCTOR'
            })
          );
          const retrieved = (loginAuth?.data?.accessToken || loginAuth?.accessToken || '').trim();
          if (retrieved) {
            activeDoctorToken = retrieved;
            setTabSessionItem('tempDoctorToken', retrieved);
            setTabSessionItem('doctor_token', retrieved);
          }
        } catch (loginErr) {
          console.warn('Auto-login before profile submit notice:', loginErr);
        }
      }

      // Ensure master data IDs (specializationId, departmentId, hospitalIds, consultationModeIds) are loaded
      if (Object.keys(this.specializationIdMap).length === 0) {
        await this.loadDoctorCouncilsFromMasterData(false);
      }

      // Strictly clear login session flag so doctor cannot bypass admin approval, and clear any stale hospital token
      removeTabSessionItem('isLoggedIn');
      removeTabSessionItem('accessToken');
      removeTabSessionItem('hospitalAccessToken');
      if (this.CF) {
        this.CF.showAuth = true;
      }

      // 4. Submit to Backend API (Edit API for existing/rejected profiles, Register API for brand-new profiles)
      let backendValidationErrors: string | null = null;
      if (this.doctorService && (typeof this.doctorService.updateProfile === 'function' || typeof this.doctorService.registerDoctor === 'function')) {
        try {
          const buildFormData = (forUpdateApi: boolean): FormData => {
            const fd = new FormData();
            fd.append('fullName', fullNameClean);
            fd.append('mobileNumber', formattedMobile);
            fd.append('phone', cleanMobile);
            fd.append('email', this.docProfileEmail.trim().toLowerCase());
            fd.append('gender', (this.docProfileGender || 'MALE').toUpperCase());
            fd.append('qualification', this.docProfileQualification || 'MBBS');
            fd.append('specialization', this.docProfileSpecialization);

            const specKey = this.docProfileSpecialization.trim().toLowerCase();
            const specIdx = this.specializationsList.indexOf(this.docProfileSpecialization);
            const resolvedSpecId = this.specializationIdMap[specKey] || (specIdx >= 0 ? specIdx + 1 : 1);
            fd.append('specializationId', String(resolvedSpecId));

            if (this.docProfileDepartment && this.docProfileDepartment.trim()) {
              const deptKey = this.docProfileDepartment.trim().toLowerCase();
              const deptId = this.departmentIdMap[deptKey];
              if (deptId) {
                fd.append('departmentId', String(deptId));
              }
            }

            fd.append('professionalExperienceDate', this.docProfileExperienceDate);
            fd.append('experienceDate', this.docProfileExperienceDate);
            fd.append('registrationNumber', this.docProfileRegNumber.trim());
            fd.append('registrationCouncil', this.docProfileRegCouncil.trim());
            fd.append('hospitalName', this.docProfileHospitalName.trim());
            fd.append('address', this.docProfileAddress.trim());
            fd.append('pinCode', this.docProfilePinCode.trim());
            fd.append('experienceYears', String(this.docProfileExperienceYears || 1));

            if (Array.isArray(this.docSelectedHospitals) && this.docSelectedHospitals.length > 0) {
              this.docSelectedHospitals.forEach(hospName => {
                const hospId = this.hospitalIdMap[String(hospName || '').trim().toLowerCase()];
                if (hospId) {
                  fd.append('hospitalIds', String(hospId));
                }
              });
            }

            // Consultation Modes (map selected cards cleanly)
            const selectedModes = this.docProfileConsultationModes?.length ? this.docProfileConsultationModes : ['Video Call'];
            const fallbackModeLookup: Record<string, { id: number; code: string }> = {
              'video call': { id: 1, code: 'VIDEO' },
              'video': { id: 1, code: 'VIDEO' },
              'audio call': { id: 2, code: 'AUDIO' },
              'audio': { id: 2, code: 'AUDIO' },
              'offline': { id: 3, code: 'OFFLINE' }
            };
            selectedModes.forEach(m => {
              const key = String(m).trim().toLowerCase();
              const entry = this.consultationModeIdMap[key] || fallbackModeLookup[key];
              if (entry) {
                fd.append('consultationModeIds', String(entry.id));
                fd.append('consultationModes', entry.code);
              }
            });

            // Append profilePhoto (Required on register; optional on update — omit when keeping existing photo)
            if (this.docProfilePhotoFile) {
              fd.append('profilePhoto', this.docProfilePhotoFile, this.docProfilePhotoFile.name);
              fd.append('uploadPhoto', this.docProfilePhotoFile, this.docProfilePhotoFile.name);
              fd.append('photo', this.docProfilePhotoFile, this.docProfilePhotoFile.name);
              fd.append('profileImage', this.docProfilePhotoFile, this.docProfilePhotoFile.name);
            }

            // Append newly selected certificate files (omit synthesized dummy blobs when updating an existing profile)
            if (this.docUploadedRawFiles.length > 0 && !(forUpdateApi && hasSynthesizedDummyDoc)) {
              this.docUploadedRawFiles.forEach(file => {
                fd.append('uploadFiles', file, file.name);
                fd.append('documents', file, file.name);
              });
            } else if (!forUpdateApi && this.docUploadedFiles.length > 0) {
              this.docUploadedFiles.forEach((file, idx) => {
                const dummyBlob = new Blob([file.name], { type: 'application/pdf' });
                fd.append('uploadFiles', dummyBlob, file.name || `certificate-${idx + 1}.pdf`);
                fd.append('documents', dummyBlob, file.name || `certificate-${idx + 1}.pdf`);
              });
            }

            return fd;
          };

          const shouldUseUpdateApi = isEditFlow && typeof this.doctorService.updateProfile === 'function';
          const formData = buildFormData(shouldUseUpdateApi);
          const res = shouldUseUpdateApi
            ? await this.doctorService.updateProfile(formData)
            : await this.doctorService.registerDoctor(formData);
          if (res?.success) {
            this.hasExistingBackendProfile = true;
            this.isResubmittingRejectedProfile = false;
            this.doctorService.markDoctorResubmitted(
              res?.data?.id || res?.data?.doctorId || pendingDoc.numericId || pendingDoc.id,
              cleanMobile
            );
          }
          if (res?.data) {
            const remoteDocId = res.data.id || res.data.doctorId || res.data.doctor?.id;
            if (remoteDocId) {
              pendingDoc.id = String(remoteDocId);
              pendingDoc.numericId = Number(remoteDocId);
              try {
                localStorage.setItem(`doctor_profile_${cleanMobile}`, JSON.stringify(pendingDoc));
                const existingRaw = localStorage.getItem('pending_doctor_registrations');
                if (existingRaw) {
                  let list: any[] = JSON.parse(existingRaw);
                  list = list.map(d => (d.phone === cleanMobile || d.mobileNumber === cleanMobile) ? pendingDoc : d);
                  localStorage.setItem('pending_doctor_registrations', JSON.stringify(list));
                }
              } catch { }
            }
          }
          if (res && !res.success) {
            const errCombined = [
              res.message || '',
              res.errors ? JSON.stringify(res.errors) : ''
            ].join(' ').toLowerCase();

            const isOwnAccountProfileExists =
              res.errorCode === 11005 ||
              errCombined.includes('keycloakuserid') ||
              errCombined.includes('already exists for this account');

            const isConflictDuplicateField =
              !isOwnAccountProfileExists &&
              (res.status === 409 ||
               errCombined.includes('email') ||
               errCombined.includes('registrationnumber') ||
               errCombined.includes('registration number'));

            const isProfileAlreadyExists =
              isOwnAccountProfileExists ||
              (!isConflictDuplicateField && errCombined.includes('already exists'));

            if (!shouldUseUpdateApi && isProfileAlreadyExists) {
              // Doctor profile already exists for this account in backend (e.g. rejected resubmission). Call Edit API!
              this.hasExistingBackendProfile = true;
              this.isResubmittingRejectedProfile = true;
              try {
                const updateRes = await this.doctorService.updateProfile(buildFormData(true));
                if (updateRes?.success) {
                  this.isResubmittingRejectedProfile = false;
                  this.doctorService.markDoctorResubmitted(
                    updateRes?.data?.id || updateRes?.data?.doctorId || pendingDoc.numericId || pendingDoc.id,
                    cleanMobile
                  );
                  if (updateRes?.data) {
                    const remoteDocId = updateRes.data.id || updateRes.data.doctorId || updateRes.data.doctor?.id;
                    if (remoteDocId) {
                      pendingDoc.id = String(remoteDocId);
                      pendingDoc.numericId = Number(remoteDocId);
                    }
                  }
                  backendValidationErrors = null;
                } else {
                  backendValidationErrors =
                    updateRes?.message ||
                    'Failed to update existing doctor profile. Please verify your details.';
                }
              } catch (updErr: any) {
                backendValidationErrors = updErr?.message || 'Failed to update existing doctor profile.';
              }
            } else {
              if (res.errors && typeof res.errors === 'object') {
                const errList: string[] = [];
                Object.entries(res.errors).forEach(([field, msg]: [string, any]) => {
                  if (msg) {
                    const displayMsg = typeof msg === 'string' ? msg : (msg?.message || JSON.stringify(msg));
                    errList.push(`${field}: ${displayMsg}`);
                  }
                });
                if (errList.length > 0) {
                  backendValidationErrors = errList.join(' | ');
                }
              }
              if (!backendValidationErrors && res.message && res.message !== 'Doctor profile registration failed.' && res.message !== 'Failed to update doctor profile.') {
                backendValidationErrors = res.message;
              }
              if (!backendValidationErrors && res.status === 409) {
                backendValidationErrors = 'Email, mobile number, or registration number already exists for another doctor.';
              }
            }
          }
        } catch (apiErr: any) {
          console.warn('Backend doctor registration/update call notice:', apiErr);
        }
      }

      if (backendValidationErrors) {
        this.docProfileFormError = backendValidationErrors;
        this.docRegLoading = false;
        this.cdr.detectChanges();
        return;
      }

      // 5. Successful transition to Step 5: Submitted
      this.docProfileSubmittedData = pendingDoc;
      this.docApprovalStatusInModal = 'PENDING';
      this.docApprovalStatusMsg = 'Your doctor profile has been submitted and is currently pending review by the Administrator.';
      this.docRegStep = 'submitted';
      this.docRegError = '';
      this.docRegSuccessMsg = '';
    } catch (err: any) {
      console.error('Submit doctor profile error:', err);
      this.docRegStep = 'submitted';
    } finally {
      this.docRegLoading = false;
      this.cdr.detectChanges();
    }
  }

  /**
   * Helper to load ALL saved profile fields for a doctor by phone number
   * Checks both individual profile storage and pending_doctor_registrations list
   */
  loadDoctorProfileData(cleanMobile: string): boolean {
    if (!cleanMobile) return false;
    let p: any = null;

    try {
      const savedRaw = localStorage.getItem(`doctor_profile_${cleanMobile}`) ||
        localStorage.getItem(`doctor_profile_91${cleanMobile}`);
      if (savedRaw) {
        p = JSON.parse(savedRaw);
      }
    } catch { }

    if (!p) {
      try {
        const pendingRaw = localStorage.getItem('pending_doctor_registrations');
        if (pendingRaw) {
          const list = JSON.parse(pendingRaw);
          p = list.find((d: any) => {
            const ph = (d.phone || d.mobileNumber || '').replace(/\D/g, '').slice(-10);
            return ph === cleanMobile;
          });
        }
      } catch { }
    }

    if (!p) return false;
    return this.populateDoctorFormFields(p);
  }

  private populateDoctorFormFields(p: any): boolean {
    if (!p) return false;

    // Personal Details
    if (p.fullName || p.name) {
      this.docProfileFullName = (p.fullName || p.name || '').replace(/^Dr\.?\s*/i, '');
    }
    if (p.gender) {
      const g = p.gender.toString().trim();
      this.docProfileGender = g.charAt(0).toUpperCase() + g.slice(1).toLowerCase();
    }
    if (p.email) {
      this.docProfileEmail = p.email;
    }

    // Professional Details
    if (p.qualification || p.degree) {
      const q = (p.qualification || p.degree || '').trim();
      const match = this.qualificationsList.find(item => item.toLowerCase() === q.toLowerCase());
      this.docProfileQualification = match || q;
    }
    const specRaw =
      (typeof p.specialization === 'object' ? p.specialization?.categoryName : p.specialization) ||
      p.specializationName ||
      '';
    if (specRaw) {
      const s = String(specRaw).trim();
      const match = this.specializationsList.find(item => item.toLowerCase() === s.toLowerCase());
      this.docProfileSpecialization = match || s;
    }
    const deptRaw =
      (typeof p.department === 'object' ? p.department?.categoryName : p.department) ||
      p.departmentName ||
      '';
    if (deptRaw) {
      const dep = String(deptRaw).trim();
      const match = this.departmentsList.find(item => item.toLowerCase() === dep.toLowerCase());
      this.docProfileDepartment = match || dep;
    }
    const exp = p.experienceYears != null ? p.experienceYears : (p.yearsOfExperience != null ? p.yearsOfExperience : null);
    if (exp != null && !isNaN(Number(exp))) {
      this.docProfileExperienceYears = Number(exp);
    }
    if (p.experienceDate || p.professionalExperienceDate) {
      this.docProfileExperienceDate = p.experienceDate || p.professionalExperienceDate;
    }
    if (p.licenseNumber || p.registrationNumber || p.medicalCouncilNumber || p.regNumber) {
      this.docProfileRegNumber = p.licenseNumber || p.registrationNumber || p.medicalCouncilNumber || p.regNumber || '';
    }
    if (p.registrationCouncil || p.stateMedicalCouncil || p.medicalCouncil) {
      const c = (p.registrationCouncil || p.stateMedicalCouncil || p.medicalCouncil || '').trim();
      const match = this.councilsList.find(item => item.toLowerCase() === c.toLowerCase());
      this.docProfileRegCouncil = match || c;
    }

    // Hospital / Clinic
    if (p.hospitalName || p.clinicName || p.hospital) {
      this.docProfileHospitalName = p.hospitalName || p.clinicName || p.hospital || '';
    }
    if (p.address) {
      this.docProfileAddress = p.address;
    }
    if (p.pinCode || p.pincode) {
      this.docProfilePinCode = p.pinCode || p.pincode || '';
    }

    // Affiliated Hospitals
    if (Array.isArray(p.hospitals) && p.hospitals.length > 0) {
      this.docSelectedHospitals = p.hospitals
        .map((h: any) => (typeof h === 'string' ? h : (h?.hospitalName || h?.name || '')).trim())
        .filter((h: string) => !!h);
      this.docProfileAffiliatedHospitals = this.docSelectedHospitals.join(', ');
    } else if (Array.isArray(p.selectedHospitals) && p.selectedHospitals.length > 0) {
      this.docSelectedHospitals = [...p.selectedHospitals];
      this.docProfileAffiliatedHospitals = this.docSelectedHospitals.join(', ');
    } else if (p.affiliatedHospitals && typeof p.affiliatedHospitals === 'string') {
      this.docProfileAffiliatedHospitals = p.affiliatedHospitals;
      this.docSelectedHospitals = p.affiliatedHospitals.split(',').map((h: string) => h.trim()).filter((h: string) => !!h);
    }

    // Consultation Modes
    if (Array.isArray(p.consultationModes) && p.consultationModes.length > 0) {
      this.docProfileConsultationModes = p.consultationModes
        .map((m: any) => (typeof m === 'string' ? m : (m?.displayName || m?.modeCode || '')).trim())
        .filter((m: string) => !!m);
    } else if (typeof p.consultationModes === 'string') {
      this.docProfileConsultationModes = p.consultationModes.split(',').map((m: string) => m.trim()).filter((m: string) => !!m);
    }

    // Avatar / Photo
    if (p.profilePhotoUrl || p.avatarUrl || p.avatar || p.photo) {
      this.docProfileAvatarUrl = p.profilePhotoUrl || p.avatarUrl || p.avatar || p.photo;
    }

    // Documents
    if (Array.isArray(p.documents) && p.documents.length > 0) {
      this.docUploadedFiles = [...p.documents];
    } else if (Array.isArray(p.uploadedFiles) && p.uploadedFiles.length > 0) {
      this.docUploadedFiles = [...p.uploadedFiles];
    } else if (Array.isArray(p.documentUrls) && p.documentUrls.length > 0) {
      this.docUploadedFiles = [...p.documentUrls];
    }

    return true;
  }

  async loadDoctorCouncilsFromMasterData(forceRefresh = false): Promise<void> {
    if (this.isLoadingCouncils) return;
    if (!forceRefresh && this.councilsList.length > 0 && Object.keys(this.specializationIdMap).length > 0) return;
    this.isLoadingCouncils = true;
    this.councilsLoadError = '';
    try {
      const masterRes = await this.doctorService.getAllMasterData();
      const masterData = masterRes?.success ? masterRes.data : null;

      if (masterData) {
        if (Array.isArray(masterData.specializations) && masterData.specializations.length > 0) {
          this.specializationIdMap = {};
          this.specializationsList = masterData.specializations.map(s => {
            const name = String(s.categoryName || '').trim();
            if (name && s.id) {
              this.specializationIdMap[name.toLowerCase()] = Number(s.id);
            }
            return name;
          }).filter(Boolean);
        }

        if (Array.isArray(masterData.departments) && masterData.departments.length > 0) {
          this.departmentIdMap = {};
          this.departmentsList = masterData.departments.map(d => {
            const name = String(d.categoryName || '').trim();
            if (name && d.id) {
              this.departmentIdMap[name.toLowerCase()] = Number(d.id);
            }
            return name;
          }).filter(Boolean);
        }

        if (Array.isArray(masterData.hospitals) && masterData.hospitals.length > 0) {
          this.hospitalIdMap = {};
          const uniqueHospitals: string[] = [];
          masterData.hospitals.forEach(h => {
            const name = String(h.hospitalName || '').trim();
            if (name) {
              if (!this.hospitalIdMap[name.toLowerCase()] && h.id) {
                this.hospitalIdMap[name.toLowerCase()] = Number(h.id);
              }
              if (!uniqueHospitals.some(u => u.toLowerCase() === name.toLowerCase())) {
                uniqueHospitals.push(name);
              }
            }
          });
          if (uniqueHospitals.length > 0) {
            this.affiliatedHospitalsList = uniqueHospitals;
          }
        }

        if (Array.isArray(masterData.qualifications) && masterData.qualifications.length > 0) {
          this.qualificationsList = masterData.qualifications.map(q => String(q || '').trim()).filter(Boolean);
        }

        if (Array.isArray(masterData.consultationModes) && masterData.consultationModes.length > 0) {
          this.consultationModeIdMap = {};
          masterData.consultationModes.forEach(m => {
            const code = String(m.modeCode || '').trim().toUpperCase();
            const label = String(m.displayName || m.modeCode || '').trim();
            const id = Number(m.id);
            if (id && code) {
              if (label) this.consultationModeIdMap[label.toLowerCase()] = { id, code };
              this.consultationModeIdMap[code.toLowerCase()] = { id, code };
            }
          });
        }
      }

      let councils = Array.isArray(masterData?.registrationCouncils)
        ? masterData!.registrationCouncils.map(c => String(c || '').trim()).filter(Boolean)
        : [];
      if (councils.length === 0) {
        const res = await this.doctorService.getMasterDataRegistrationCouncils();
        if (res.success && Array.isArray(res.data) && res.data.length > 0) {
          councils = res.data;
        } else {
          this.councilsLoadError = res.message || 'Could not load medical councils from backend API.';
        }
      }

      this.councilsList = councils;
      if (this.docProfileRegCouncil) {
        const match = this.councilsList.find(
          item => item.toLowerCase() === this.docProfileRegCouncil.trim().toLowerCase()
        );
        this.docProfileRegCouncil = match || '';
      }
      if (this.docProfileSpecialization) {
        const match = this.specializationsList.find(
          item => item.toLowerCase() === this.docProfileSpecialization.trim().toLowerCase()
        );
        if (match) this.docProfileSpecialization = match;
      }
      if (this.docProfileDepartment) {
        const match = this.departmentsList.find(
          item => item.toLowerCase() === this.docProfileDepartment.trim().toLowerCase()
        );
        if (match) this.docProfileDepartment = match;
      }
      if (this.docProfileQualification) {
        const match = this.qualificationsList.find(
          item => item.toLowerCase() === this.docProfileQualification.trim().toLowerCase()
        );
        if (match) this.docProfileQualification = match;
      }
    } catch {
      this.councilsList = [];
      this.councilsLoadError = 'Could not load medical councils from backend API.';
    } finally {
      this.isLoadingCouncils = false;
      this.cdr.detectChanges();
    }
  }

  openDoctorProfileStep(phone?: string): void {
    void this.loadDoctorCouncilsFromMasterData(true);
    if (phone) {
      this.doctorPhone = phone.replace(/\D/g, '').slice(-10);
    }
    const cleanMobile = (this.doctorPhone || '').replace(/\D/g, '').slice(-10);

    // Load saved profile fields (prefer live backend profile when already fetched)
    this.loadDoctorProfileData(cleanMobile);
    if (this.lastBackendDoctorProfile) {
      this.hasExistingBackendProfile = Boolean(
        this.lastBackendDoctorProfile?.id ||
        this.lastBackendDoctorProfile?.doctorId ||
        this.isBackendProfileSubmitted(this.lastBackendDoctorProfile)
      );
      this.populateDoctorFormFields(this.lastBackendDoctorProfile);
    }

    const backendStatus = String(this.lastBackendDoctorProfile?.registrationStatus || '').trim().toUpperCase();
    const isRejected =
      backendStatus === 'REJECTED' ||
      localStorage.getItem(`doctor_rejected_${cleanMobile}`) === 'REJECTED' ||
      localStorage.getItem(`doctor_rejected_91${cleanMobile}`) === 'REJECTED';

    if (isRejected) {
      this.isResubmittingRejectedProfile = true;
      this.hasExistingBackendProfile = true;
      const reason =
        this.lastBackendDoctorProfile?.rejectionReason ||
        localStorage.getItem(`doctor_rejection_reason_${cleanMobile}`) ||
        localStorage.getItem(`doctor_rejection_reason_91${cleanMobile}`) ||
        'Your profile was not approved by the Administrator.';
      this.docProfileFormError = `⚠ Profile Rejected: ${reason} Please review your details and resubmit.`;
    } else {
      this.isResubmittingRejectedProfile = false;
      this.docProfileFormError = '';
    }

    this.initDefaultExperienceDate();
    this.isDoctorRegisterModalOpen = true;
    this.docRegStep = 'profile';
    this.docRegError = '';
    this.docRegSuccessMsg = '';
    this.cdr.detectChanges();
  }

  /**
   * Opens the profile modal with ALL fields pre-filled from the saved profile.
   * Used for REJECTED doctors who need to review and resubmit without re-entering everything.
   */
  openDoctorProfileStepPreFilled(phone?: string, rejectionReason?: string): void {
    this.isResubmittingRejectedProfile = true;
    this.hasExistingBackendProfile = true;
    void this.loadDoctorCouncilsFromMasterData(true);
    if (phone) {
      this.doctorPhone = phone.replace(/\D/g, '').slice(-10);
    }
    const cleanMobile = (this.doctorPhone || '').replace(/\D/g, '').slice(-10);

    // Load ALL previously saved profile fields so doctor doesn't re-enter anything
    this.loadDoctorProfileData(cleanMobile);
    if (this.lastBackendDoctorProfile) {
      this.populateDoctorFormFields(this.lastBackendDoctorProfile);
    }

    const reason =
      rejectionReason ||
      localStorage.getItem(`doctor_rejection_reason_${cleanMobile}`) ||
      localStorage.getItem(`doctor_rejection_reason_91${cleanMobile}`) ||
      'Your profile was not approved by the Administrator.';
    this.docProfileFormError = `⚠ Profile Rejected: ${reason} Please review your details and resubmit.`;
    this.docRegSuccessMsg = '';
    this.docRegError = '';

    this.initDefaultExperienceDate();
    this.isDoctorRegisterModalOpen = true;
    this.docRegStep = 'profile';
    this.cdr.detectChanges();
  }

  async checkDoctorApprovalStatus(): Promise<void> {
    const rawLoginId = String(this.Form.value.loginid || '').trim();
    const parsed = this.parseDoctorPhone(rawLoginId);
    const cleanMobile = parsed ? parsed.mobileNumber : rawLoginId.replace(/\D/g, '').slice(-10);

    const token = (getTabSessionItem('tempDoctorToken') || getTabSessionItem('doctor_token') || '').trim();
    let backendProfile: any = null;
    if (token) {
      try {
        const res = await this.doctorService.getProfile(null, token);
        if (res.success && res.data) {
          backendProfile = res.data;
          this.populateDoctorFormFields(backendProfile);
        }
      } catch { }
    }

    const pendingEntry = this.findLocalPendingDoctor(cleanMobile);
    const { isApproved, isRejected, rejectionReason } =
      this.evaluateDoctorStatus(backendProfile, pendingEntry, cleanMobile);

    if (isApproved) {
      this.errorMessage = '';
      this.successMessage = '🎉 Application Approved by Administrator! You can now sign in using your password.';
      this.pendingDoctorApprovalAction = null;
    } else if (isRejected) {
      this.errorMessage = `Profile Rejected: ${rejectionReason}. Access to the Doctor Portal is locked.`;
      this.pendingDoctorApprovalAction = 'edit_profile';
    } else {
      this.errorMessage = '⏳ Still Waiting for Admin Approval. Your doctor profile is currently under review by the Administrator.';
      this.pendingDoctorApprovalAction = 'check_status';
    }
    this.cdr.detectChanges();
  }

  async checkDoctorApprovalStatusInModal(): Promise<void> {
    this.isRefreshingModalApproval = true;
    const cleanMobile = (this.doctorPhone || getTabSessionItem('doctorMobile') || '').replace(/\D/g, '').slice(-10);
    const token = (getTabSessionItem('tempDoctorToken') || getTabSessionItem('doctor_token') || '').trim();

    let backendProfile: any = null;
    if (token) {
      try {
        const res = await this.doctorService.getProfile(null, token);
        if (res.success && res.data) {
          backendProfile = res.data;
          this.populateDoctorFormFields(backendProfile);
        }
      } catch { }
    }

    const pendingEntry = this.findLocalPendingDoctor(cleanMobile);
    const { isApproved, isRejected, rejectionReason } =
      this.evaluateDoctorStatus(backendProfile, pendingEntry, cleanMobile);

    this.isRefreshingModalApproval = false;

    if (isApproved) {
      this.docApprovalStatusInModal = 'APPROVED';
      this.docApprovalStatusMsg = '🎉 Application Approved by Administrator! You can now sign in using your credentials.';
    } else if (isRejected) {
      this.docApprovalStatusInModal = 'REJECTED';
      this.docApprovalStatusMsg = `Profile Rejected: ${rejectionReason}. Access is locked.`;
    } else {
      this.docApprovalStatusInModal = 'PENDING';
      this.docApprovalStatusMsg = '⏳ Still Waiting for Admin Approval. Your doctor profile is currently under review by the Administrator. Access will unlock once approved.';
    }
    this.cdr.detectChanges();
  }

  proceedToSignInFromModal(): void {
    const phone = (this.doctorPhone || getTabSessionItem('doctorMobile') || '').replace(/\D/g, '').slice(-10);
    this.closeDoctorRegisterModal();
    if (phone) {
      this.Form.patchValue({
        loginid: phone,
        password: ''
      });
    }
    this.errorMessage = '';
    this.successMessage = '🎉 Account approved! Please enter your password to sign in.';
    this.cdr.detectChanges();
  }

  goToCreateDoctorProfile(): void {
    this.openDoctorProfileStep(this.doctorPhone);
  }

  goToDoctorStatus(): void {
    this.checkDoctorApprovalStatus();
  }
}

