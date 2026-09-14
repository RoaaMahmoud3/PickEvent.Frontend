export function getBookingStatusClass(status: string | null | undefined): string {
  switch (status?.toLowerCase()) {
    case 'confirmed':
      return 'bg-green-100 text-green-700';

    case 'pending':
      return 'bg-amber-100 text-amber-700';

    case 'expired':
      return 'bg-red-100 text-red-700';

    case 'cancelled':
      return 'bg-red-100 text-red-700';

    default:
      return 'bg-slate-100 text-slate-600';
  }
}

export function getPaymentStatusClass(status: string | null | undefined): string {
  switch (status?.toLowerCase()) {
    case 'paid':
      return 'bg-green-100 text-green-700';

    case 'pending':
      return 'bg-amber-100 text-amber-700';

    case 'failed':
      return 'bg-red-100 text-red-700';

    case 'expired':
      return 'bg-orange-100 text-orange-700';

    default:
      return 'bg-slate-100 text-slate-600';
  }
}
