import { CANCELLATION_WINDOW_HOURS } from '../constants/wellnessData';
import type { SessionMode } from '../navigation/types';

export function formatRupees(amount: number): string {
  const safe = Math.max(0, Math.round(Number(amount) || 0));
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function formatModeLabel(mode: SessionMode, compact = false): string {
  if (mode === 'in_person') {
    return 'In person · Pune';
  }
  return compact ? 'Online' : 'Online · video';
}

export function formatRelativeDaysBadge(daysFromNow: number): string {
  if (daysFromNow <= 0) return 'Today';
  if (daysFromNow === 1) return 'Tomorrow';
  return `In ${daysFromNow} days`;
}

export function getGreetingByHour(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning,';
  if (hour < 17) return 'Good afternoon,';
  return 'Good evening,';
}

export function computeRefundBreakdown(
  amountPaid: number,
  pointsUsed: number,
  hoursUntilSession: number,
): {
  isFullRefund: boolean;
  refundAmount: number;
  pointsRestored: number;
} {
  const isFullRefund = hoursUntilSession >= CANCELLATION_WINDOW_HOURS;
  const refundAmount = isFullRefund ? amountPaid : Math.round(amountPaid * 0.5);
  const pointsRestored = isFullRefund ? pointsUsed : Math.round(pointsUsed * 0.5);

  return {
    isFullRefund,
    refundAmount,
    pointsRestored,
  };
}

export function generateBookingId(): string {
  const code = Math.floor(100000 + Math.random() * 900000);
  return `RP-${code}`;
}

export function generateRefundId(): string {
  const code = Math.floor(100000 + Math.random() * 900000);
  return `RF-${code}`;
}

export function generateComplaintId(): string {
  const code = Math.floor(10000 + Math.random() * 90000);
  return `WC-${code}`;
}

export function generateEnquiryId(): string {
  const code = Math.floor(10000 + Math.random() * 90000);
  return `WE-${code}`;
}
