export const bookingEn = {
  // Page title
  'booking.detailsPageTitle': 'Booking Details',

  // My Bookings
  'booking.heading': 'Your Activity',

  'booking.subtitle': 'View your bookings, payment status and booking details.',

  // Booking information
  'booking.booking': 'Booking',
  'booking.payment': 'Payment',
  'booking.created': 'Created',
  'booking.createdAt': 'Created {date}',
  'booking.items': 'Items',
  'booking.total': 'Total',
  'booking.bookingTotal': 'Booking Total',
  'booking.bookingItems': 'Booking Items',
  'booking.session': 'Session',
  'booking.location': 'Location',
  'booking.quantity': 'Quantity',
  'booking.unitPrice': 'Unit Price',
  'booking.itemTotal': 'Item Total',

  // Booking statuses
  'booking.status.pending': 'Pending',
  'booking.status.confirmed': 'Confirmed',
  'booking.status.expired': 'Expired',

  // Payment statuses
  'booking.paymentStatus.pending': 'Pending',
  'booking.paymentStatus.paid': 'Paid',
  'booking.paymentStatus.failed': 'Failed',
  'booking.paymentStatus.expired': 'Expired',

  // Empty state
  'booking.emptyTitle': 'No bookings yet',

  'booking.emptyMessage': 'Your bookings will appear here after you complete a booking.',

  // Bookings loading errors
  'booking.listErrorTitle': "Couldn't load bookings",

  'booking.listError': 'Could not load your bookings. Please try again.',

  'booking.listRefreshError': 'Could not refresh your bookings.',

  // Booking details errors
  'booking.detailsErrorTitle': 'Booking unavailable',

  'booking.invalidLink':
    'This booking link is invalid. Please return to My Bookings and select a booking.',

  'booking.notFound': 'This booking could not be found. Please check My Bookings.',

  'booking.accessDenied': 'You do not have permission to view this booking.',

  'booking.detailsError': 'Could not load your booking details. Please try again.',

  // Calendar actions
  'booking.calendar.add': 'Add to Calendar',

  'booking.calendar.remove': 'Remove from Calendar',

  'booking.calendar.close': 'Close Calendar Options',

  'booking.calendar.chooseEvents': 'Choose events for My Calendar',

  'booking.calendar.description': 'Each event is added separately. Your booking stays unchanged.',

  'booking.calendar.open': 'Open My Calendar',

  'booking.calendar.loading': 'Loading event options...',

  'booking.calendar.loadError': 'Could not load calendar options. Please try again.',

  'booking.calendar.updateError': 'Could not update your calendar.',

  'booking.calendar.added': 'Added to My Calendar.',

  'booking.calendar.removed': 'Removed from My Calendar.',

  'booking.calendar.noTimeSlot': 'No specific time slot',

  // Timezone
  'booking.timezone.cairo': 'Cairo',

  // Payment retry
  'booking.retryPayment': 'Try Payment Again',

  'booking.redirectingToPayment': 'Redirecting to payment...',

  'booking.retryPaymentError': 'Could not restart the payment process. Please try again.',

  // QR code
  'booking.qrTitle': 'Your QR Code',

  'booking.qrAlt': 'Booking QR Code',

  'booking.qrError': 'Could not generate the booking QR code.',
} as const;

export const bookingAr: Record<keyof typeof bookingEn, string> = {
  // Page title
  'booking.detailsPageTitle': 'تفاصيل الحجز',

  // My Bookings
  'booking.heading': 'نشاطك',

  'booking.subtitle': 'تابع حجوزاتك وحالة الدفع وتفاصيل كل حجز.',

  // Booking information
  'booking.booking': 'الحجز',
  'booking.payment': 'الدفع',
  'booking.created': 'تاريخ الحجز',
  'booking.createdAt': 'تاريخ الحجز: {date}',
  'booking.items': 'العناصر',
  'booking.total': 'الإجمالي',
  'booking.bookingTotal': 'إجمالي الحجز',
  'booking.bookingItems': 'عناصر الحجز',
  'booking.session': 'الموعد',
  'booking.location': 'المكان',
  'booking.quantity': 'الكمية',
  'booking.unitPrice': 'سعر الوحدة',
  'booking.itemTotal': 'إجمالي العنصر',

  // Booking statuses
  'booking.status.pending': 'قيد الانتظار',
  'booking.status.confirmed': 'مؤكد',
  'booking.status.expired': 'منتهي الصلاحية',

  // Payment statuses
  'booking.paymentStatus.pending': 'قيد الانتظار',
  'booking.paymentStatus.paid': 'تم الدفع',
  'booking.paymentStatus.failed': 'فشل الدفع',
  'booking.paymentStatus.expired': 'منتهي الصلاحية',

  // Empty state
  'booking.emptyTitle': 'لسه مفيش حجوزات',

  'booking.emptyMessage': 'حجوزاتك هتظهر هنا بعد ما تكمل أول حجز.',

  // Bookings loading errors
  'booking.listErrorTitle': 'معرفناش نحمّل الحجوزات',

  'booking.listError': 'معرفناش نحمّل حجوزاتك. حاول مرة تانية.',

  'booking.listRefreshError': 'معرفناش نحدّث حجوزاتك.',

  // Booking details errors
  'booking.detailsErrorTitle': 'الحجز غير متاح',

  'booking.invalidLink': 'رابط الحجز غير صحيح. ارجع لحجوزاتك واختار الحجز المطلوب.',

  'booking.notFound': 'الحجز ده مش موجود. راجع صفحة حجوزاتي.',

  'booking.accessDenied': 'معندكش صلاحية لعرض الحجز ده.',

  'booking.detailsError': 'معرفناش نحمّل تفاصيل الحجز. حاول مرة تانية.',

  // Calendar actions
  'booking.calendar.add': 'إضافة للتقويم',

  'booking.calendar.remove': 'إزالة من التقويم',

  'booking.calendar.close': 'إغلاق خيارات التقويم',

  'booking.calendar.chooseEvents': 'اختار الفعاليات اللي تحب تضيفها لتقويمك',

  'booking.calendar.description': 'كل فعالية بتتضاف بشكل منفصل، وحجزك هيفضل زي ما هو.',

  'booking.calendar.open': 'افتح تقويمي',

  'booking.calendar.loading': 'جاري تحميل خيارات التقويم...',

  'booking.calendar.loadError': 'معرفناش نحمّل خيارات التقويم. حاول مرة تانية.',

  'booking.calendar.updateError': 'معرفناش نحدّث تقويمك.',

  'booking.calendar.added': 'تمت الإضافة لتقويمي.',

  'booking.calendar.removed': 'تمت الإزالة من تقويمي.',

  'booking.calendar.noTimeSlot': 'مفيش وقت محدد',

  // Timezone
  'booking.timezone.cairo': 'القاهرة',

  // Payment retry
  'booking.retryPayment': 'إعادة محاولة الدفع',

  'booking.redirectingToPayment': 'جاري تحويلك للدفع...',

  'booking.retryPaymentError': 'معرفناش نبدأ عملية الدفع مرة تانية. حاول مجددًا.',

  // QR code
  'booking.qrTitle': 'رمز الحجز QR',

  'booking.qrAlt': 'رمز الاستجابة السريعة للحجز',

  'booking.qrError': 'معرفناش نحمّل رمز QR الخاص بالحجز.',
};
