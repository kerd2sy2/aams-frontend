export type ReportPlatform = 'ninja' | 'keeta';

export interface NinjaOrderRecord {
  id: string;
  orderId: string;
  captainId: string;
  captainName: string;
  platform: string;
  status: 'DELIVERED' | 'CANCELED' | string;
  totalTimeMinutes: number;
  paymentMethod: string;
  pickupDistanceKm: number;
  deliveryDistanceKm: number;
  totalDistanceKm: number;
  createdAt: string;
}

export interface CaptainSummary {
  captainId: string;
  captainNameAr?: string;
  captainNameEn?: string;
  displayName: string;
  avatar?: string;
  mobile?: string;
  employeeName?: string;
  isLinked?: boolean;
  avatarFallback: string;
  totalOrders: number;
  deliveredOrders: number;
  canceledOrders: number;
  avgTimeMinutes: number;
  totalDistanceKm: number;
  avgDistanceKm: number;
}

export interface KeetaRow {
  date: string;
  driverId: string;
  driverNameEn: string;
  driverNameAr?: string;
  vehicleType: string;
  onlineDurationStr: string;
  peakHoursStr: string;
  acceptedTasks: number;
  deliveredTasks: number;
  rejectedTasks: number;
  punctualityRate: number | null;
  avgDeliveryDurationMinutes: number | null;
  delayedTasks: number;
  veryDelayedTasks: number;
  avatar?: string;
  mobile?: string;
  employeeName?: string;
}
