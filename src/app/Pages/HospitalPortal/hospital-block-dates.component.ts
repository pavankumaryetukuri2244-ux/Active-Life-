import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DoctorService } from '../../services/doctor.service';
import { BlockDateEntry, DoctorProfileData } from '../../core/models/doctor-api.models';

@Component({
  selector: 'app-hospital-block-dates',
  templateUrl: './hospital-block-dates.component.html',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .hb-page {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1180px;
      margin: 0 auto;
      color: #0F172A;
    }

    .hb-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 18px;
      padding: 24px 26px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      margin-bottom: 20px;
    }

    .hb-label {
      font-size: 12.5px;
      font-weight: 600;
      color: #475569;
      margin-bottom: 6px;
      display: block;
    }

    .hb-input {
      width: 100%;
      border: 1px solid #CBD5E1;
      background: #F8FAFC;
      border-radius: 10px;
      padding: 10px 13px;
      font-size: 14px;
      color: #0F172A;
      outline: none;
    }

    .hb-input:focus {
      border-color: #0284C7;
      background: #FFFFFF;
    }

    .hb-block-row {
      border: 1px solid #E2E8F0;
      border-radius: 14px;
      padding: 16px 18px;
      background: #F8FAFC;
    }
  `]
})
export class HospitalBlockDatesComponent implements OnInit {
  doctors: DoctorProfileData[] = [];
  blockedDates: BlockDateEntry[] = [];
  filterDoctorId: string = '';

  selectedDoctorId: string = '';
  blockType: 'SINGLE' | 'RANGE' = 'SINGLE';
  startDate = '';
  endDate = '';
  reason = '';
  note = '';

  todayMin = new Date().toISOString().split('T')[0];
  isLoading = true;
  isSubmitting = false;
  unblockingId: number | null = null;
  errorMsg = '';
  successMsg = '';

  constructor(private doctorService: DoctorService) {}

  ngOnInit(): void {
    this.loadData();
  }

  async loadData(): Promise<void> {
    this.isLoading = true;
    this.errorMsg = '';

    const [docRes, blockRes] = await Promise.all([
      this.doctorService.getDoctorsList(),
      this.doctorService.getBlockDates()
    ]);

    if (docRes.success && Array.isArray(docRes.data)) {
      this.doctors = docRes.data;
    }

    if (blockRes.success && Array.isArray(blockRes.data)) {
      this.blockedDates = blockRes.data;
    } else if (blockRes.message) {
      this.errorMsg = blockRes.message;
    }

    this.isLoading = false;
  }

  get filteredBlocks(): BlockDateEntry[] {
    if (!this.filterDoctorId) return this.blockedDates;
    return this.blockedDates.filter(b => String(b.doctorId || '') === String(this.filterDoctorId));
  }

  async addBlock(): Promise<void> {
    this.errorMsg = '';
    this.successMsg = '';

    const docIdNum = Number(this.selectedDoctorId);
    if (!docIdNum || docIdNum <= 0) {
      this.errorMsg = 'Please select a doctor from your hospital.';
      return;
    }

    if (!this.startDate) {
      this.errorMsg = 'Start date is required.';
      return;
    }

    if (this.startDate < this.todayMin) {
      this.errorMsg = 'Start date cannot be in the past.';
      return;
    }

    if (this.blockType === 'RANGE') {
      if (!this.endDate) {
        this.errorMsg = 'End date is required for a date range block.';
        return;
      }
      if (this.endDate < this.startDate) {
        this.errorMsg = 'End date must be on or after the start date.';
        return;
      }
    }

    const cleanReason = (this.reason || '').trim();
    if (!cleanReason || cleanReason.length > 100) {
      this.errorMsg = 'Reason is required (maximum 100 characters).';
      return;
    }

    if (this.note && this.note.length > 500) {
      this.errorMsg = 'Note cannot exceed 500 characters.';
      return;
    }

    this.isSubmitting = true;
    const res = await this.doctorService.addBlockDate(
      this.blockType,
      this.startDate,
      this.blockType === 'RANGE' ? this.endDate : undefined,
      cleanReason,
      (this.note || '').trim(),
      docIdNum
    );
    this.isSubmitting = false;

    if (!res.success) {
      this.errorMsg = res.message || 'Failed to add blocked date.';
      return;
    }

    this.successMsg = res.message || 'Date blocked successfully. Overlapping appointments cancelled.';
    this.startDate = '';
    this.endDate = '';
    this.reason = '';
    this.note = '';
    await this.loadData();
  }

  async unblock(blockId: number): Promise<void> {
    this.errorMsg = '';
    this.successMsg = '';
    this.unblockingId = blockId;

    const res = await this.doctorService.unblockDate(blockId);
    this.unblockingId = null;

    if (!res.success) {
      this.errorMsg = res.message || 'Failed to unblock date.';
      return;
    }

    this.successMsg = res.message || 'Date unblocked successfully. Cancelled appointments restored.';
    this.blockedDates = this.blockedDates.filter(b => b.id !== blockId);
  }
}
