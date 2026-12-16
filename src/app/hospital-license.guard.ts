import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { DoctorService } from './services/doctor.service';

@Injectable({
  providedIn: 'root'
})
export class HospitalLicenseGuard implements CanActivate {
  constructor(
    private doctorService: DoctorService,
    private router: Router
  ) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const res = await this.doctorService.getHospitalLicenseStatus(true);
    const isExpired = res.success
      ? Boolean(res.data?.licenseExpired)
      : Boolean(this.doctorService.currentHospitalLicenseStatus?.licenseExpired);
    if (isExpired) {
      return this.router.parseUrl('/hospital/dashboard');
    }
    return true;
  }
}
