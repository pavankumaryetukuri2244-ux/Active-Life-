import { Component, OnInit, ChangeDetectorRef, ViewChildren, QueryList } from '@angular/core';
import 'chart.js/auto';
import { ChartConfiguration } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { WebapiService } from '../../services/webapi.service';

export interface MetricCard {
  title: string;
  value: string;
  colorTheme: 'green' | 'blue' | 'purple' | 'amber';
}

@Component({
  selector: 'app-reports-analytics',
  templateUrl: './reports-analytics.component.html',
  standalone: false,
  styles: [`
    .ra-container {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0F172A;
    }

    /* Page Header */
    .ra-page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 16px;
    }

    .ra-page-title {
      font-size: 26px;
      font-weight: 700;
      color: #0F172A;
      margin: 0 0 4px 0;
      letter-spacing: -0.02em;
    }

    .ra-page-subtitle {
      font-size: 14px;
      color: #64748B;
      margin: 0;
      font-weight: 400;
    }

    /* Time filter select dropdown */
    .ra-time-select {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 9px 16px;
      font-size: 13.5px;
      font-weight: 500;
      color: #1E293B;
      outline: none;
      cursor: pointer;
      box-shadow: 0 1px 2px rgba(0,0,0,0.03);
      transition: all 0.2s ease;
    }

    .ra-time-select:focus {
      border-color: #3B82F6;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
    }

    /* 4 Stat Cards */
    .ra-stat-card {
      background: #FFFFFF !important;
      border: 1px solid #E2E8F0 !important;
      border-radius: 16px !important;
      padding: 20px 24px !important;
      min-height: 105px !important;
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02) !important;
      transition: all 0.15s ease !important;
    }

    .ra-stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.04) !important;
    }

    .ra-stat-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }

    .ra-stat-label {
      font-size: 14px;
      font-weight: 500;
      color: #64748B;
    }

    .ra-icon-circle {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .ra-icon-circle-green { background: #ECFDF5; }
    .ra-icon-circle-blue { background: #EFF6FF; }
    .ra-icon-circle-purple { background: #F5F3FF; }
    .ra-icon-circle-amber { background: #FFFBEB; }

    .ra-stat-value {
      font-size: 30px;
      font-weight: 700;
      line-height: 1.1;
      margin: 4px 0 0 0;
      letter-spacing: -0.02em;
    }

    .ra-stat-val-green { color: #10B981; }
    .ra-stat-val-blue { color: #2563EB; }
    .ra-stat-val-purple { color: #8B5CF6; }
    .ra-stat-val-amber { color: #F59E0B; }

    /* Chart Cards */
    .ra-chart-card {
      background: #FFFFFF !important;
      border: 1px solid #E2E8F0 !important;
      border-radius: 18px !important;
      padding: 24px !important;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02) !important;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .ra-chart-header {
      margin-bottom: 20px;
    }

    .ra-chart-title {
      font-size: 16.5px;
      font-weight: 700;
      color: #0F172A;
      margin: 0;
      letter-spacing: -0.01em;
    }

    .ra-chart-body {
      flex: 1;
      min-height: 280px;
      position: relative;
    }

    /* Legend Pills */
    .ra-legend-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 20px;
      margin-top: 14px;
      flex-wrap: wrap;
    }

    .ra-legend-item {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12.5px;
      color: #475569;
      font-weight: 500;
    }

    .ra-legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      display: inline-block;
    }

    .ra-legend-line {
      width: 20px;
      height: 3px;
      border-radius: 2px;
      display: inline-block;
      position: relative;
    }

    .ra-legend-line::after {
      content: '';
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #FFFFFF;
      border: 2px solid currentColor;
      position: absolute;
      top: -2px;
      left: 6.5px;
    }

    .ra-legend-blue {
      background: #3B82F6;
      color: #3B82F6;
    }

    .ra-legend-emerald {
      background: #10B981;
      color: #10B981;
    }

    .ra-legend-box {
      width: 12px;
      height: 12px;
      border-radius: 3px;
      display: inline-block;
    }
    .ra-box-blue { background: #2563EB; }
    .ra-box-green { background: #10B981; }
    .ra-box-red { background: #EF4444; }
  `]
})
export class ReportsAnalyticsComponent implements OnInit {
  @ViewChildren(BaseChartDirective) charts?: QueryList<BaseChartDirective>;

  selectedRange: string = 'Last 30 days';
  ranges: string[] = ['Last 7 days', 'Last 30 days', 'Last 90 days', 'This Year'];
  public liveAnalyticsData: any = null;
  public isLoading: boolean = true;
  public hasRealActiveDoctors: boolean = false;

  private readonly monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  private getRecentMonthLabels(count: number = 6): string[] {
    const now = new Date();
    const labels: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(this.monthNames[d.getMonth()]);
    }
    return labels;
  }

  // Four Stat Cards initialized to zero until live API data arrives
  metrics: MetricCard[] = [
    {
      title: 'Total Revenue',
      value: '₹0',
      colorTheme: 'green'
    },
    {
      title: 'Active Users',
      value: '0',
      colorTheme: 'blue'
    },
    {
      title: 'Active Doctors',
      value: '0',
      colorTheme: 'purple'
    },
    {
      title: 'Monthly Appointments',
      value: '0',
      colorTheme: 'amber'
    }
  ];

  // 1. User Engagement Trends (Area Line Chart)
  public engagementData: ChartConfiguration<'line'>['data'] = {
    labels: this.getRecentMonthLabels(6),
    datasets: [
      {
        label: 'Total Users',
        data: [0, 0, 0, 0, 0, 0],
        borderColor: '#3B82F6',
        backgroundColor: 'rgba(59, 130, 246, 0.40)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#3B82F6',
        pointBorderWidth: 2,
        pointHoverRadius: 6
      },
      {
        label: 'Active Users',
        data: [0, 0, 0, 0, 0, 0],
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.45)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: '#FFFFFF',
        pointBorderColor: '#10B981',
        pointBorderWidth: 2,
        pointHoverRadius: 6
      }
    ]
  };

  public engagementOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 12 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 10,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        border: {
          display: false
        },
        ticks: {
          color: '#94A3B8',
          font: { family: 'Inter', size: 12 }
        }
      },
      y: {
        min: 0,
        max: 140,
        ticks: {
          stepSize: 35,
          color: '#94A3B8',
          font: { family: 'Inter', size: 11 }
        },
        grid: {
          color: '#F1F5F9'
        },
        border: {
          display: false
        }
      }
    }
  };

  // 2. Appointment Breakdown (Grouped Bar Chart)
  public appointmentBreakdownData: ChartConfiguration<'bar'>['data'] = {
    labels: this.getRecentMonthLabels(6),
    datasets: [
      {
        label: 'Consultations',
        data: [0, 0, 0, 0, 0, 0],
        backgroundColor: '#2563EB',
        hoverBackgroundColor: '#1D4ED8',
        borderRadius: 4,
        barPercentage: 0.7,
        categoryPercentage: 0.6
      },
      {
        label: 'Follow-ups',
        data: [0, 0, 0, 0, 0, 0],
        backgroundColor: '#10B981',
        hoverBackgroundColor: '#059669',
        borderRadius: 4,
        barPercentage: 0.7,
        categoryPercentage: 0.6
      }
    ]
  };

  public appointmentBreakdownOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 12 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 10,
        cornerRadius: 8
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        border: {
          display: false
        },
        ticks: {
          color: '#94A3B8',
          font: { family: 'Inter', size: 12 }
        }
      },
      y: {
        min: 0,
        max: 4,
        ticks: {
          stepSize: 1,
          color: '#94A3B8',
          font: { family: 'Inter', size: 11 }
        },
        grid: {
          color: '#F1F5F9'
        },
        border: {
          display: false
        }
      }
    }
  };

  // 4. Revenue Trends (Line Chart)
  public revenueTrendsData: ChartConfiguration<'line'>['data'] = {
    labels: this.getRecentMonthLabels(6),
    datasets: [
      {
        label: 'Revenue',
        data: [0, 0, 0, 0, 0, 0],
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245, 158, 11, 0.08)',
        borderWidth: 2.5,
        fill: true,
        tension: 0.25,
        pointRadius: 5,
        pointBackgroundColor: '#F59E0B',
        pointBorderColor: '#FFFFFF',
        pointBorderWidth: 2,
        pointHoverRadius: 7
      }
    ]
  };

  public revenueTrendsOptions: ChartConfiguration<'line'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      },
      tooltip: {
        backgroundColor: '#0F172A',
        titleFont: { family: 'Inter', size: 12 },
        bodyFont: { family: 'Inter', size: 13 },
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => ` Revenue: ₹${Number(ctx.raw).toLocaleString()}`
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false
        },
        border: {
          display: false
        },
        ticks: {
          color: '#94A3B8',
          font: { family: 'Inter', size: 12 }
        }
      },
      y: {
        min: 0,
        max: 600,
        ticks: {
          stepSize: 150,
          color: '#94A3B8',
          font: { family: 'Inter', size: 11 },
          callback: (value) => `₹${value}`
        },
        grid: {
          color: '#F1F5F9'
        },
        border: {
          display: false
        }
      }
    }
  };

  constructor(
    private webApiService: WebapiService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.fetchLiveStats();
    this.loadRealActiveDoctorsCount();
  }

  fetchLiveStats(): void {
    this.isLoading = true;
    this.webApiService.GetAnalytics({}).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res && res.success && res.data) {
          this.applyAnalyticsData(res.data);
        } else {
          this.fallbackDashboardStats();
        }
      },
      error: (err: any) => {
        this.isLoading = false;
        console.warn('[ReportsAnalytics] Analytics API error, checking live dashboard stats', err);
        this.fallbackDashboardStats();
      }
    });
  }

  public loadRealActiveDoctorsCount(): void {
    this.webApiService.GetDoctors({ page: 0, size: 200 }).subscribe({
      next: (res: any) => {
        let rawList: any[] = [];
        if (res?.data?.data && Array.isArray(res.data.data)) rawList = res.data.data;
        else if (res?.data?.content && Array.isArray(res.data.content)) rawList = res.data.content;
        else if (Array.isArray(res?.data)) rawList = res.data;
        else if (Array.isArray(res)) rawList = res;
        else if (res?.data?.data && typeof res.data.data === 'object') rawList = [res.data.data];
        else if (Array.isArray(res?.data?.doctors)) rawList = res.data.doctors;
        else if (Array.isArray(res?.doctors)) rawList = res.doctors;

        if (rawList && rawList.length > 0) {
          const count = this.computeActiveDoctorsCount(rawList);
          this.hasRealActiveDoctors = true;
          this.metrics[2].title = 'Active Doctors';
          this.metrics[2].value = count.toLocaleString();
          this.cdr.detectChanges();
        } else {
          this.loadActiveDoctorsFromApprovals();
        }
      },
      error: () => {
        this.loadActiveDoctorsFromApprovals();
      }
    });
  }

  private loadActiveDoctorsFromApprovals(): void {
    this.webApiService.GetDoctorApprovals({ page: 0, size: 200 }).subscribe({
      next: (res: any) => {
        let rawList: any[] = [];
        const d = res?.data || res || {};
        if (Array.isArray(d.data)) rawList = d.data;
        else if (Array.isArray(d.content)) rawList = d.content;
        else if (Array.isArray(d.doctors)) rawList = d.doctors;
        else if (Array.isArray(d.doctorApprovals)) rawList = d.doctorApprovals;
        else if (Array.isArray(d.approvals)) rawList = d.approvals;
        else if (Array.isArray(d.list)) rawList = d.list;
        else if (Array.isArray(d.items)) rawList = d.items;
        else if (Array.isArray(d)) rawList = d;
        else if (Array.isArray(res?.content)) rawList = res.content;
        else if (Array.isArray(res?.data)) rawList = res.data;
        else if (Array.isArray(res)) rawList = res;

        if (rawList && rawList.length > 0) {
          const count = this.computeActiveDoctorsCount(rawList);
          this.hasRealActiveDoctors = true;
          this.metrics[2].title = 'Active Doctors';
          this.metrics[2].value = count.toLocaleString();
          this.cdr.detectChanges();
        } else if (d.stats && d.stats.approved !== undefined) {
          this.hasRealActiveDoctors = true;
          this.metrics[2].title = 'Active Doctors';
          this.metrics[2].value = Number(d.stats.approved).toLocaleString();
          this.cdr.detectChanges();
        }
      },
      error: () => {}
    });
  }

  private computeActiveDoctorsCount(rawList: any[]): number {
    return rawList.filter((doc: any) => {
      const regStatus = (doc.registrationStatus || doc.approvalStatus || doc.approval || doc.status || '').toString().toUpperCase();
      let isApproved = false;
      if (regStatus === 'APPROVED') {
        isApproved = true;
      } else if (regStatus === 'REJECTED' || regStatus === 'PENDING') {
        isApproved = false;
      } else if (doc.isVerified === true) {
        isApproved = true;
      } else if (doc.isVerified === false) {
        isApproved = false;
      } else {
        isApproved = (doc.status === 'Active' || doc.isActive === true);
      }

      const rawStatus = (doc.status || '').toString().trim().toUpperCase();
      const isActive = (rawStatus === 'ACTIVE' || rawStatus === 'TRUE' || doc.isActive === true || doc.status === 'Active' || !doc.status);

      return isApproved && isActive && regStatus !== 'PENDING' && regStatus !== 'REJECTED';
    }).length;
  }

  private fallbackDashboardStats(): void {
    this.webApiService.GetDashboardStatistics().subscribe({
      next: (res: any) => {
        if (res && res.success && res.data) {
          if (res.data.totalUsers !== undefined && res.data.totalUsers !== null) {
            this.metrics[1].value = Number(res.data.totalUsers).toLocaleString();
          }
          if (!this.hasRealActiveDoctors && res.data.activeDoctors !== undefined && res.data.activeDoctors !== null && Number(res.data.activeDoctors) !== 55) {
            this.metrics[2].title = 'Active Doctors';
            this.metrics[2].value = Number(res.data.activeDoctors).toLocaleString();
          }
          if (res.data.appointmentsCount !== undefined && res.data.appointmentsCount !== null) {
            this.metrics[3].value = Number(res.data.appointmentsCount).toLocaleString();
          }
          this.cdr.detectChanges();
        }
      },
      error: (err: any) => {
        console.warn('[ReportsAnalytics] Dashboard stats API failed', err);
      }
    });
  }

  applyAnalyticsData(d: any): void {
    if (!d) return;
    this.liveAnalyticsData = d;

    const currency = d.currency || 'INR';
    const symbol = currency === 'INR' ? '₹' : (currency === 'USD' ? '$' : currency + ' ');

    // 1. Metric Cards
    if (d.totalRevenue !== undefined && d.totalRevenue !== null) {
      this.metrics[0].value = `${symbol}${Number(d.totalRevenue).toLocaleString()}`;
    }
    if (d.activeUsers !== undefined && d.activeUsers !== null) {
      this.metrics[1].value = Number(d.activeUsers).toLocaleString();
    }
    if (!this.hasRealActiveDoctors && d.activeDoctors !== undefined && d.activeDoctors !== null && Number(d.activeDoctors) !== 55) {
      this.metrics[2].title = 'Active Doctors';
      this.metrics[2].value = Number(d.activeDoctors).toLocaleString();
    }
    if (d.monthlyAppointments !== undefined && d.monthlyAppointments !== null) {
      this.metrics[3].value = Number(d.monthlyAppointments).toLocaleString();
    }

    // 2. User Engagement Trends (Area Line Chart)
    if (Array.isArray(d.userEngagementTrends) && d.userEngagementTrends.length > 0) {
      const labels = d.userEngagementTrends.map((t: any) => t.month);
      const totalUsers = d.userEngagementTrends.map((t: any) => Number(t.totalUsers ?? 0));
      const activeUsers = d.userEngagementTrends.map((t: any) => Number(t.activeUsers ?? 0));

      const maxVal = Math.max(...totalUsers, ...activeUsers, 10);
      const niceMax = Math.ceil((maxVal * 1.25) / 10) * 10;
      const stepSize = Math.max(Math.ceil(niceMax / 4), 1);

      this.engagementData = {
        labels: labels,
        datasets: [
          {
            label: 'Total Users',
            data: totalUsers,
            borderColor: '#3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.40)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#3B82F6',
            pointBorderWidth: 2,
            pointHoverRadius: 6
          },
          {
            label: 'Active Users',
            data: activeUsers,
            borderColor: '#10B981',
            backgroundColor: 'rgba(16, 185, 129, 0.45)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: '#10B981',
            pointBorderWidth: 2,
            pointHoverRadius: 6
          }
        ]
      };

      if (this.engagementOptions && this.engagementOptions.scales && this.engagementOptions.scales['y']) {
        const yScale: any = this.engagementOptions.scales['y'];
        yScale.min = 0;
        yScale.max = niceMax;
        if (yScale.ticks) {
          yScale.ticks.stepSize = stepSize;
        }
      }
    }

    // 3. Revenue Trends (Line Chart)
    if (Array.isArray(d.revenueTrends) && d.revenueTrends.length > 0) {
      const revLabels = d.revenueTrends.map((t: any) => t.month);
      const revValues = d.revenueTrends.map((t: any) => Number(t.revenue ?? 0));

      const maxRev = Math.max(...revValues, 100);
      const niceRevMax = Math.ceil((maxRev * 1.2) / 100) * 100;
      const revStep = Math.max(Math.ceil(niceRevMax / 4), 25);

      this.revenueTrendsData = {
        labels: revLabels,
        datasets: [
          {
            label: 'Revenue',
            data: revValues,
            borderColor: '#F59E0B',
            backgroundColor: 'rgba(245, 158, 11, 0.08)',
            borderWidth: 2.5,
            fill: true,
            tension: 0.25,
            pointRadius: 5,
            pointBackgroundColor: '#F59E0B',
            pointBorderColor: '#FFFFFF',
            pointBorderWidth: 2,
            pointHoverRadius: 7
          }
        ]
      };

      if (this.revenueTrendsOptions) {
        if (this.revenueTrendsOptions.plugins?.tooltip?.callbacks) {
          this.revenueTrendsOptions.plugins.tooltip.callbacks.label = (ctx) => ` Revenue: ${symbol}${Number(ctx.raw).toLocaleString()}`;
        }
        if (this.revenueTrendsOptions.scales && this.revenueTrendsOptions.scales['y']) {
          const revYScale: any = this.revenueTrendsOptions.scales['y'];
          revYScale.min = 0;
          revYScale.max = niceRevMax;
          if (revYScale.ticks) {
            revYScale.ticks.stepSize = revStep;
            revYScale.ticks.callback = (val: any) => `${symbol}${val}`;
          }
        }
      }
    }

    // 4. Appointment Breakdown (Grouped Bar Chart)
    if (Array.isArray(d.appointmentBreakdown) && d.appointmentBreakdown.length > 0) {
      const aptLabels = d.appointmentBreakdown.map((t: any) => t.month);
      const consultations = d.appointmentBreakdown.map((t: any) => Number(t.consultations ?? 0));
      const followUps = d.appointmentBreakdown.map((t: any) => Number(t.followUps ?? 0));

      const maxApt = Math.max(...consultations, ...followUps, 3);
      const niceAptMax = Math.ceil(maxApt * 1.33) || 4;
      const aptStep = niceAptMax <= 5 ? 1 : Math.ceil(niceAptMax / 4);

      this.appointmentBreakdownData = {
        labels: aptLabels,
        datasets: [
          {
            label: 'Consultations',
            data: consultations,
            backgroundColor: '#2563EB',
            hoverBackgroundColor: '#1D4ED8',
            borderRadius: 4,
            barPercentage: 0.7,
            categoryPercentage: 0.6
          },
          {
            label: 'Follow-ups',
            data: followUps,
            backgroundColor: '#10B981',
            hoverBackgroundColor: '#059669',
            borderRadius: 4,
            barPercentage: 0.7,
            categoryPercentage: 0.6
          }
        ]
      };

      if (this.appointmentBreakdownOptions && this.appointmentBreakdownOptions.scales && this.appointmentBreakdownOptions.scales['y']) {
        const aptYScale: any = this.appointmentBreakdownOptions.scales['y'];
        aptYScale.min = 0;
        aptYScale.max = niceAptMax;
        if (aptYScale.ticks) {
          aptYScale.ticks.stepSize = aptStep;
        }
      }
    }

    this.cdr.detectChanges();
    if (this.charts) {
      this.charts.forEach(c => c.update());
    }
  }

  onRangeChange(range: string): void {
    this.selectedRange = range;
    if (this.liveAnalyticsData) {
      this.applyAnalyticsData(this.liveAnalyticsData);
      this.loadRealActiveDoctorsCount();
      return;
    }
    this.fetchLiveStats();
    this.loadRealActiveDoctorsCount();
  }
}
