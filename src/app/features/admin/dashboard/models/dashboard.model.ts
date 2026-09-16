export interface DashboardStatisticsResponse {
  totalEvents: number;
  activeEvents: number;
  totalUsers: number;
  totalBookings: number;
  paidBookings: number;
  totalRevenue: number;
  upcomingSessionsNext30Days: number;
}