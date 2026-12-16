import { Component, HostListener, OnDestroy, OnInit, afterNextRender, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ThemeOptions } from '../../../theme-options';
import { Observable, Subscription } from 'rxjs';
import { ConfigService } from '../../../ThemeOptions/store/config.service';
import { ConfigState } from '../../../ThemeOptions/store/config.state';
import { ActivatedRoute, Router } from '@angular/router';
import { WebapiService } from '../../../services/webapi.service';
import { DoctorService } from '../../../services/doctor.service';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  standalone: false,

  styles: [`
    /* Reset host sidebar background to light premium look */
    :host ::ng-deep .app-sidebar {
      background: #ffffff !important;
      border-right: 1px solid rgba(0, 0, 0, 0.06) !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02) !important;
      transition: all 0.3s ease !important;
      display: flex !important;
      flex-direction: column !important;
      height: 100vh !important;
      max-height: 100vh !important;
      overflow: hidden !important;
      position: fixed !important;
      top: 0 !important;
      bottom: 0 !important;
    }
    
    :host ::ng-deep .app-sidebar-content {
      background: #ffffff !important;
      flex: 1 1 auto !important;
      min-height: 0 !important;
      height: auto !important;
      display: flex !important;
      flex-direction: column !important;
      width: 100% !important;
      overflow: hidden !important;
    }

    :host ::ng-deep .app-sidebar-scroll {
      width: 100% !important;
      height: 100% !important;
      flex: 1 1 auto !important;
      min-height: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
    }

    :host ::ng-deep .sidebar-scrollbar {
      width: 100% !important;
      height: 100% !important;
      flex: 1 1 auto !important;
      min-height: 0 !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      scrollbar-width: thin !important;
      scrollbar-color: rgba(148, 163, 184, 0.4) transparent !important;
    }

    :host ::ng-deep .sidebar-scrollbar::-webkit-scrollbar {
      width: 5px !important;
    }

    :host ::ng-deep .sidebar-scrollbar::-webkit-scrollbar-track {
      background: transparent !important;
    }

    :host ::ng-deep .sidebar-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.4) !important;
      border-radius: 4px !important;
    }

    :host ::ng-deep .sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgba(100, 116, 139, 0.7) !important;
    }

    :host ::ng-deep .v-sidebar-menu {
      width: 100% !important;
      overflow-x: hidden !important;
    }

    :host ::ng-deep .vsm-list {
      padding: 6px 0 20px 0 !important;
      margin: 0 !important;
      width: 100% !important;
      overflow-x: hidden !important;
    }

    :host ::ng-deep .app-sidebar,
    :host ::ng-deep .app-sidebar-content,
    :host ::ng-deep .app-sidebar .scrollbar-container {
      overflow-x: hidden !important;
      padding-right: 0 !important;
    }

    :host ::ng-deep .app-header__logo {
      background: #ffffff !important;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06) !important;
      padding: 1rem 1.5rem !important;
      height: 65px !important;
      flex: 0 0 65px !important;
      display: flex !important;
      align-items: center !important;
    }

    .vsm-dropdown {
      max-height: 0 !important;
      overflow: hidden !important;
      opacity: 0 !important;
      transition: max-height 0.35s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.35s ease-in-out !important;
      position: relative !important;
    }
    
    .vsm-dropdown-show {
      max-height: 600px !important;
      opacity: 1 !important;
    }
    
    /* Arrow rotation - override existing transform */
    .vsm-item.has-sub .vsm-arrow {
      transition: transform 0.3s ease !important;
      transform: rotate(270deg) !important;  /* Point right */
    }
    
    .vsm-item.has-sub.vsm-open .vsm-arrow {
      transform: rotate(360deg) !important;  /* Point down */
    }
    
    /* ---- Sidebar item links: Expanded mode ---- */
    :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-list .vsm-item,
    :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-item {
      margin: 2px 14px !important;
      width: calc(100% - 28px) !important;
      height: 40px !important;
      box-sizing: border-box !important;
    }
    
    :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-list .vsm-link {
      width: 100% !important;
      height: 40px !important;
      border-radius: 12px !important;
      gap: 12px !important;
      transform: rotate(0deg) !important;
      opacity: 1 !important;
      padding: 8px 14px !important;
      box-sizing: border-box !important;
      color: #334155 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 500 !important;
      font-size: 14px !important;
      text-decoration: none !important;
      transition: all 0.2s ease !important;
      display: flex !important;
      align-items: center !important;
    }

    :host ::ng-deep .vsm-list .vsm-icon {
      font-size: 1.15rem !important;
      color: #1e293b !important;
      transition: all 0.2s ease !important;
    }

    /* ---- Sidebar titles ---- */
    :host ::ng-deep .vsm-list .vsm-title {
      color: #334155 !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-weight: 500 !important;
      font-style: normal !important;
      font-size: 14px !important;
      line-height: 20px !important;
      height: 20px !important;
      letter-spacing: -0.15px !important;
      transform: rotate(0deg) !important;
      opacity: 1 !important;
      display: inline-flex !important;
      align-items: center !important;
      transition: all 0.2s ease !important;
    }

    /* ---- Sidebar item links: Collapsed 76px mode ---- */
    :host-context(.closed-sidebar) ::ng-deep .v-sidebar-menu,
    :host-context(.closed-sidebar) ::ng-deep .vsm-list {
      padding: 12px 0 !important;
      width: 100% !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-item,
    :host-context(.closed-sidebar) ::ng-deep .vsm-item {
      margin: 6px auto !important;
      width: 44px !important;
      height: 44px !important;
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
      box-sizing: border-box !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-link {
      width: 44px !important;
      height: 44px !important;
      padding: 0 !important;
      margin: 0 auto !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      border-radius: 12px !important;
      box-sizing: border-box !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-title {
      display: none !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-icon-svg {
      margin: 0 !important;
      width: 20px !important;
      height: 20px !important;
      min-width: 20px !important;
      color: #475569 !important;
      stroke: #475569 !important;
      display: block !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-item.vsm-active .vsm-link,
    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-link.active-item {
      background: linear-gradient(135deg, #2563eb 0%, #8b5cf6 100%) !important;
      box-shadow: 0 4px 12px rgba(139, 92, 246, 0.25) !important;
      color: #ffffff !important;
    }

    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-item.vsm-active .vsm-link .vsm-icon-svg,
    :host-context(.closed-sidebar) ::ng-deep .vsm-list .vsm-link.active-item .vsm-icon-svg {
      color: #ffffff !important;
      stroke: #ffffff !important;
      stroke-width: 2.2 !important;
    }

    /* Active link item overrides - Gradient Blue-Purple style */
    :host ::ng-deep .vsm-list .vsm-item.vsm-active .vsm-link,
    :host ::ng-deep .vsm-list .vsm-link.active-item {
      background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%) !important;
      box-shadow: 0 4px 12px rgba(139, 92, 246, 0.2) !important;
      color: #ffffff !important;
    }

    :host ::ng-deep .vsm-list .vsm-item.vsm-active .vsm-link .vsm-title,
    :host ::ng-deep .vsm-list .vsm-link.active-item .vsm-title {
      color: #ffffff !important;
      font-weight: 600 !important;
    }

    :host ::ng-deep .vsm-list .vsm-icon-svg {
      color: #64748b !important;
      width: 18px !important;
      height: 18px !important;
      min-width: 18px !important;
      transition: all 0.2s ease !important;
    }

    :host ::ng-deep .vsm-list .vsm-item.vsm-active .vsm-link .vsm-icon-svg,
    :host ::ng-deep .vsm-list .vsm-link.active-item .vsm-icon-svg {
      color: #ffffff !important;
    }

    :host ::ng-deep .vsm-list .vsm-link:hover:not(.active-item) {
      background-color: #f1f5f9 !important;
      color: #0f172a !important;
    }

    :host ::ng-deep .vsm-list .vsm-link:hover:not(.active-item) .vsm-icon-svg {
      color: #0f172a !important;
    }

    /* Profile footer styling */
    .sidebar-profile-footer {
      border-top: 1px solid #EEF2F6 !important;
      background: #FFFFFF !important;
      height: 74px !important;
      min-height: 74px !important;
      max-height: 74px !important;
      padding: 14px 14px !important;
      position: relative !important;
      flex: 0 0 74px !important;
      margin-top: auto !important;
      bottom: auto !important;
      left: auto !important;
      right: auto !important;
      z-index: 10 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      box-sizing: border-box !important;
      gap: 6px !important;
      width: 100% !important;
    }

    .sidebar-user-avatar {
      width: 38px !important;
      height: 38px !important;
      border-radius: 50% !important;
      background: linear-gradient(135deg, #00D284 0%, #0084FF 100%) !important;
      color: #FFFFFF !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 15px !important;
      font-weight: 700 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex-shrink: 0 !important;
      box-shadow: 0 2px 6px rgba(0, 132, 255, 0.2) !important;
    }

    .sidebar-user-info {
      display: flex !important;
      flex-direction: column !important;
      margin-left: 8px !important;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      min-width: 0 !important;
      flex: 1 1 auto !important;
      overflow: hidden !important;
    }

    .sidebar-user-name {
      font-size: 13.5px !important;
      font-weight: 700 !important;
      color: #0F172A !important;
      line-height: 1.2 !important;
      letter-spacing: -0.01em !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      display: block !important;
    }

    .sidebar-user-email {
      font-size: 12px !important;
      font-weight: 400 !important;
      color: #64748B !important;
      line-height: 1.2 !important;
      margin-top: 3px !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      display: block !important;
    }

    .sidebar-logout-btn {
      background: transparent !important;
      border: none !important;
      padding: 6px !important;
      color: #64748B !important;
      cursor: pointer !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      border-radius: 8px !important;
      transition: all 0.2s ease !important;
      outline: none !important;
      flex-shrink: 0 !important;
      width: 34px !important;
      height: 34px !important;
    }

    .sidebar-logout-btn:hover {
      background: #F1F5F9 !important;
      color: #0F172A !important;
    }

    .sidebar-logout-btn svg {
      stroke: currentColor !important;
    }

    :host-context(.closed-sidebar) .sidebar-profile-footer {
      padding: 10px 4px !important;
      justify-content: center !important;
      flex-direction: column !important;
      gap: 6px !important;
      height: 84px !important;
      min-height: 84px !important;
      max-height: 84px !important;
      flex: 0 0 84px !important;
      position: relative !important;
      margin-top: auto !important;
      width: 100% !important;
    }

    :host-context(.closed-sidebar) .sidebar-user-info {
      display: none !important;
    }

    /* Responsive compact styles for laptop screens (<= 850px viewport height) */
    @media (max-height: 850px) {
      :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-list .vsm-item,
      :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-item {
        margin: 1px 12px !important;
        height: 36px !important;
      }

      :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-list .vsm-link {
        height: 36px !important;
        padding: 5px 12px !important;
        font-size: 13px !important;
        gap: 10px !important;
      }

      :host-context(.app-container:not(.closed-sidebar)) ::ng-deep .vsm-list .vsm-icon-svg {
        width: 17px !important;
        height: 17px !important;
        min-width: 17px !important;
      }

      :host ::ng-deep .app-header__logo {
        height: 56px !important;
        flex: 0 0 56px !important;
      }

      .sidebar-profile-footer {
        height: 64px !important;
        min-height: 64px !important;
        max-height: 64px !important;
        flex: 0 0 64px !important;
        padding: 8px 12px !important;
      }
    }

    .vsm-locked-badge {
      margin-left: auto;
      font-size: 10px;
      font-weight: 700;
      color: #DC2626;
      background: #FEE2E2;
      padding: 2px 7px;
      border-radius: 999px;
      flex-shrink: 0;
    }

    :host-context(.closed-sidebar:not(.closed-sidebar-open)) .vsm-locked-badge {
      display: none !important;
    }
  `]
})
export class SidebarComponent implements OnInit, OnDestroy {
  public extraParameter: string | undefined;
  public openMenus: string[] = [];
  public activeSubItem: string = '';

  public config$: Observable<ConfigState>;

  public isLoggingOut: boolean = false;
  public isDoctorPortal: boolean = false;
  public isHospitalPortal: boolean = false;
  public isHospitalLicenseExpired: boolean = false;
  private licenseSub?: Subscription;
  public adminName: string = 'Admin User';
  public adminEmail: string = 'admin@health.com';
  public adminInitial: string = 'A';

  public menuStructure: any[] = [
    {
      type: 'link',
      title: 'Dashboard',
      route: '/dashboards/analytics',
      icon: 'pe-7s-keypad',
      activeMenu: 'dashboardsMenu'
    },
    {
      type: 'link',
      title: 'Users',
      route: '/dashboards/users',
      icon: 'pe-7s-users',
      activeMenu: 'usersMenu'
    },
    {
      type: 'link',
      title: 'Doctors',
      route: '/dashboards/doctors',
      icon: 'pe-7s-id',
      activeMenu: 'doctorsMenu'
    },
    {
      type: 'link',
      title: 'Doctor Approvals',
      route: '/dashboards/doctor-approvals',
      icon: 'pe-7s-check',
      activeMenu: 'doctorApprovalsMenu'
    },
    {
      type: 'link',
      title: 'Appointments',
      route: '/dashboards/appointments',
      icon: 'pe-7s-date',
      activeMenu: 'appointmentsMenu'
    },
    {
      type: 'link',
      title: 'Content',
      route: '/dashboards/content',
      icon: 'pe-7s-note2',
      activeMenu: 'contentMenu'
    },
    {
      type: 'link',
      title: 'Notifications',
      route: '/dashboards/notifications',
      icon: 'pe-7s-bell',
      activeMenu: 'notificationsMenu'
    },
    {
      type: 'link',
      title: 'Preventive Care',
      route: '/dashboards/preventive-care',
      icon: 'pe-7s-like',
      activeMenu: 'preventiveCareMenu'
    },
    {
      type: 'link',
      title: 'Analytics',
      route: '/dashboards/reports-analytics',
      icon: 'pe-7s-graph1',
      activeMenu: 'analyticsMenu'
    },
    {
      type: 'link',
      title: 'Health Awareness',
      route: '/dashboards/health-awareness',
      icon: 'pe-7s-speaker',
      activeMenu: 'healthAwarenessMenu'
    },
    {
      type: 'link',
      title: 'Healthcare Champions',
      route: '/dashboards/healthcare-champions',
      icon: 'pe-7s-medal',
      activeMenu: 'healthcareChampionsMenu'
    },
    {
      type: 'link',
      title: 'Home Remedies',
      route: '/dashboards/home-remedies',
      icon: 'pe-7s-leaf',
      activeMenu: 'homeRemediesMenu'
    },
    {
      type: 'link',
      title: 'Support Groups',
      route: '/dashboards/support-groups',
      icon: 'pe-7s-chat',
      activeMenu: 'supportGroupsMenu'
    },
    {
      type: 'link',
      title: 'Audit Logs',
      route: '/dashboards/audit-logs',
      icon: 'pe-7s-search',
      activeMenu: 'auditLogsMenu'
    }
  ];

  constructor(
    public globals: ThemeOptions,
    private activatedRoute: ActivatedRoute,
    private configService: ConfigService,
    private router: Router,
    private webApiService: WebapiService,
    private doctorService: DoctorService,
    private cdr: ChangeDetectorRef
  ) {
    this.config$ = this.configService.config$;

    afterNextRender(() => {
      this.innerWidth = window.innerWidth;
      if (this.innerWidth < 1200) {
        this.globals.toggleSidebar.set(true);
      }
    });
  }

  private newInnerWidth = 0;
  private innerWidth = 0;
  activeId = 'dashboardsMenu';

  toggleSidebar() {
    this.globals.toggleSidebar.set(!this.globals.toggleSidebar());
    if (this.globals.toggleSidebar()) {
      this.globals.sidebarHover.set(false);
    }
  }

  onSidebarMouseEnter() {
    // Keep clean icon-only mode matching uploaded image
  }

  onSidebarMouseLeave() {
    // Keep clean icon-only mode matching uploaded image
  }

  ngOnInit() {
    this.loadAdminProfile();

    this.licenseSub = this.doctorService.hospitalLicenseStatus$.subscribe(status => {
      this.isHospitalLicenseExpired = Boolean(status?.licenseExpired);
      this.cdr.markForCheck();
    });
    if (this.isHospitalPortal) {
      this.doctorService.getHospitalLicenseStatus(true);
    }

    // Get the extraParameter from the route to determine which menu should be open
    this.extraParameter = this.activatedRoute.snapshot.firstChild?.data['extraParameter'];

    // Initialize open menus based on current route
    if (this.extraParameter) {
      this.openMenus = [this.extraParameter];
    }
  }

  ngOnDestroy(): void {
    this.licenseSub?.unsubscribe();
  }

  isHospitalMenuDisabled(item: any): boolean {
    const expired = this.isHospitalLicenseExpired || Boolean(this.doctorService.currentHospitalLicenseStatus?.licenseExpired);
    return this.isHospitalPortal && expired && item?.route !== '/hospital/dashboard';
  }

  loadAdminProfile(): void {
    try {
      const token = localStorage.getItem('accessToken') || '';
      const userRole = (localStorage.getItem('userRole') || '').trim().toUpperCase();
      const storedEmail = (localStorage.getItem('adminEmail') || '').trim().toLowerCase();
      const profileStr = localStorage.getItem('adminProfile');
      let profile: any = null;
      if (profileStr) {
        try {
          profile = JSON.parse(profileStr);
        } catch (e) { }
      }

      const email = storedEmail || (profile?.email || profile?.username || '').trim().toLowerCase();

      let decodedJwt: any = null;
      if (token && token.includes('.')) {
        try {
          const base64Url = token.split('.')[1];
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
          decodedJwt = JSON.parse(atob(padded));
        } catch {
          decodedJwt = null;
        }
      }

      const jwtRoles: string[] = Array.isArray(decodedJwt?.realm_access?.roles)
        ? decodedJwt.realm_access.roles.map((r: any) => String(r))
        : [];
      const hasDoctorRole = jwtRoles.includes('DOCTOR');
      const hasHospitalRole = jwtRoles.includes('HOSPITAL_ADMIN');

      if (userRole === 'HOSPITAL_ADMIN' || (hasHospitalRole && !storedEmail)) {
        this.isHospitalPortal = true;
        this.isDoctorPortal = false;
        const countryCode = localStorage.getItem('hospitalCountryCode') || '91';
        const mobile = localStorage.getItem('hospitalAdminMobile') || '';
        const rawAdminName = (localStorage.getItem('hospitalAdminName') || localStorage.getItem('hospitalName') || 'Hospital Admin').trim();
        const hospAdminName = rawAdminName.toLowerCase() === 'hospital adin' ? 'Hospital Admin' : rawAdminName;
        const displayMobile = mobile ? `+${countryCode} ${mobile}` : (decodedJwt?.preferred_username || 'Hospital Portal');

        this.adminName = hospAdminName;
        this.adminEmail = displayMobile;
        this.adminInitial = (hospAdminName.charAt(0) || 'H').toUpperCase();
        this.menuStructure = [
          {
            type: 'link',
            title: 'Home',
            route: '/hospital/dashboard',
            icon: 'pe-7s-home',
            activeMenu: 'hospitalDashboardMenu'
          },
          {
            type: 'link',
            title: 'Doctors',
            route: '/hospital/doctors',
            icon: 'pe-7s-id',
            activeMenu: 'hospitalDoctorsMenu'
          },
          {
            type: 'link',
            title: 'Block Dates',
            route: '/hospital/block-dates',
            icon: 'pe-7s-date',
            activeMenu: 'hospitalBlockDatesMenu'
          },
          {
            type: 'link',
            title: 'Consultations',
            route: '/hospital/consultations',
            icon: 'pe-7s-call',
            activeMenu: 'hospitalConsultationsMenu'
          },
          {
            type: 'link',
            title: 'Weekly Schedule',
            route: '/hospital/weekly-schedule',
            icon: 'pe-7s-date',
            activeMenu: 'hospitalWeeklyScheduleMenu'
          },
          {
            type: 'link',
            title: 'Patients',
            route: '/hospital/patients',
            icon: 'pe-7s-users',
            activeMenu: 'hospitalPatientsMenu'
          },
          {
            type: 'link',
            title: 'Hospital Profile',
            route: '/hospital/profile',
            icon: 'pe-7s-culture',
            activeMenu: 'hospitalProfileMenu'
          }
        ];
        return;
      }

      this.isHospitalPortal = false;

      if (userRole === 'DOCTOR' || (hasDoctorRole && !storedEmail)) {
        this.isDoctorPortal = true;
        const countryCode = localStorage.getItem('doctorCountryCode') || '91';
        const mobile = localStorage.getItem('doctorMobile') || '';
        const displayMobile = mobile ? `+${countryCode} ${mobile}` : (decodedJwt?.preferred_username || 'Doctor Account');

        this.adminName = 'Doctor Portal';
        this.adminEmail = displayMobile;
        this.adminInitial = 'D';
        this.menuStructure = [
          {
            type: 'link',
            title: 'Home',
            route: '/doctor/dashboard',
            icon: 'pe-7s-home',
            activeMenu: 'doctorDashboardMenu'
          },
          {
            type: 'link',
            title: 'Appointments',
            route: '/doctor/appointments',
            icon: 'pe-7s-date',
            activeMenu: 'doctorAppointmentsMenu'
          },
          {
            type: 'link',
            title: 'Consult',
            route: '/doctor/consult',
            icon: 'pe-7s-id',
            activeMenu: 'doctorConsultMenu'
          },
          {
            type: 'link',
            title: 'Patients',
            route: '/doctor/patients',
            icon: 'pe-7s-users',
            activeMenu: 'doctorPatientsMenu'
          }
        ];
        return;
      }

      this.isDoctorPortal = false;
      if (email) {
        this.adminEmail = email;
        this.adminName = profile?.name || profile?.username || email.split('@')[0];
      } else {
        this.adminEmail = 'admin@healthfamily.com';
        this.adminName = 'Admin User';
      }
      this.adminInitial = (this.adminName.charAt(0) || 'A').toUpperCase();

      // Role-based menu: testadmin@healthfamily.com only gets Users and Content
      if (this.adminEmail.toLowerCase().trim() === 'testadmin@healthfamily.com') {
        this.menuStructure = [
          {
            type: 'link',
            title: 'Users',
            route: '/dashboards/users',
            icon: 'pe-7s-users',
            activeMenu: 'usersMenu'
          },
          {
            type: 'link',
            title: 'Doctors',
            route: '/dashboards/doctors',
            icon: 'pe-7s-id',
            activeMenu: 'doctorsMenu'
          },
          {
            type: 'link',
            title: 'Content',
            route: '/dashboards/content',
            icon: 'pe-7s-note2',
            activeMenu: 'contentMenu'
          }
        ];
      }
    } catch (e) {
      // fallback defaults
    }
  }

  toggleSubmenu(menuId: string) {
    if (this.globals.toggleSidebar()) {
      this.globals.toggleSidebar.set(false);
    }
    // Toggle submenu: close if open, open if closed (and close all others)
    const index = this.openMenus.indexOf(menuId);
    if (index > -1) {
      this.openMenus.splice(index, 1);
    } else {
      this.openMenus = [menuId]; // Close others and open this one
    }
  }

  selectSubItem(title: string) {
    this.activeSubItem = title;
    this.onNavigate();
  }

  selectDashboard() {
    this.activeSubItem = '';
    this.onNavigate();
  }

  onNavigate() {
    if (this.globals.toggleSidebar()) {
      this.globals.toggleSidebar.set(false);
    }
    if (window.innerWidth < 1200) {
      this.globals.toggleSidebarMobile.set(true);
      this.globals.sidebarHover.set(false);
    }
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event) {
    this.newInnerWidth = (event.target as Window).innerWidth;
    this.globals.toggleSidebar.set(this.newInnerWidth < 1200);
  }

  logout(): void {
    if (this.isLoggingOut) return;
    this.isLoggingOut = true;

    const token = localStorage.getItem('accessToken') || '';

    if (token) {
      const logoutCall$ = this.isHospitalPortal
        ? this.webApiService.LogoutHospitalAdmin(token)
        : (this.isDoctorPortal
          ? this.webApiService.LogoutDoctor(token)
          : this.webApiService.Logout(token));
      logoutCall$.subscribe({
        next: (response: any) => {
          console.log('Logout response:', response);
          this.cleanupAndRedirect();
        },
        error: (error: any) => {
          console.warn('Logout error, clearing session anyway:', error);
          this.cleanupAndRedirect();
        }
      });
    } else {
      this.cleanupAndRedirect();
    }
  }

  private cleanupAndRedirect(): void {
    this.isLoggingOut = false;
    this.doctorService.clearHospitalLicenseStatus();
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('hospitalAccessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('tempDoctorToken');
    localStorage.removeItem('doctor_token');
    localStorage.removeItem('tokenType');
    localStorage.removeItem('expiresIn');
    localStorage.removeItem('adminProfile');
    localStorage.removeItem('adminEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem('doctorPortalState');
    localStorage.removeItem('doctorMobile');
    localStorage.removeItem('doctorCountryCode');
    localStorage.removeItem('doctorLoginExpiresIn');
    localStorage.removeItem('hospitalPortalState');
    localStorage.removeItem('hospitalId');
    localStorage.removeItem('employeeId');
    localStorage.removeItem('hospitalName');
    localStorage.removeItem('hospitalAdminName');
    localStorage.removeItem('hospitalAdminMobile');
    localStorage.removeItem('hospitalCountryCode');
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('hospitalAccessToken');
    sessionStorage.removeItem('refreshToken');
    this.router.navigate(['/pages/login-boxed']);
  }
}
