import {Component, afterNextRender, ChangeDetectionStrategy} from '@angular/core';
import {Observable} from 'rxjs';
import { ConfigService } from '../../ThemeOptions/store/config.service';
import { ConfigState } from '../../ThemeOptions/store/config.state';
import {ThemeOptions} from '../../theme-options';
import { ActiveConsultationCallService } from '../../services/active-consultation-call.service';

@Component({
  selector: 'app-base-layout',
  templateUrl: './base-layout.component.html',
  
  standalone: false,
})
export class BaseLayoutComponent {

  public config$: Observable<ConfigState>;
  public showToast = true;

  constructor(
    public globals: ThemeOptions,
    private configService: ConfigService,
    public callService: ActiveConsultationCallService
  ) {
    this.config$ = this.configService.config$;

    afterNextRender(() => {
      const bootstrap = typeof window !== 'undefined' ? window.bootstrap : undefined;
      if (bootstrap) {
        const tooltipTriggers = document.querySelectorAll('[data-bs-toggle="tooltip"]');
        tooltipTriggers.forEach(el => new bootstrap.Tooltip(el));
      }

      document.body.classList.add('animations-ready');

      // Auto dismiss login success toast after 4 seconds
      setTimeout(() => {
        this.showToast = false;
      }, 4000);
    });
  }

  toggleSidebarMobile() {
    this.globals.toggleSidebarMobile.set(!this.globals.toggleSidebarMobile());
  }
}



