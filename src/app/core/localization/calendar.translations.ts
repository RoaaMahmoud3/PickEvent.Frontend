export const calendarEn = {
  // Page heading
  'calendar.heading': 'Your activities',
  'calendar.subtitle': 'Your confirmed events, all in one place.',

  // Actions
  'calendar.refresh': 'Refresh',
  'calendar.today': 'Today',
  'calendar.previousMonth': 'Previous month',
  'calendar.nextMonth': 'Next month',
  'calendar.viewBooking': 'View Booking',
  'calendar.viewBookings': 'View My Bookings',

  // Summary
  'calendar.upcoming': 'Upcoming',
  'calendar.past': 'Past',
  'calendar.totalEvents': 'Total Events',
  'calendar.both': 'Both',

  // Weekdays
  'calendar.weekday.mon': 'Mon',
  'calendar.weekday.tue': 'Tue',
  'calendar.weekday.wed': 'Wed',
  'calendar.weekday.thu': 'Thu',
  'calendar.weekday.fri': 'Fri',
  'calendar.weekday.sat': 'Sat',
  'calendar.weekday.sun': 'Sun',

  // Selected day
  'calendar.selectedDay': 'Selected Day',
  'calendar.noEvents': 'No events for this day',

  'calendar.eventCount.single': '{count} event',
  'calendar.eventCount.multiple': '{count} events',

  'calendar.ticketCount.single': '{count} ticket',
  'calendar.ticketCount.multiple': '{count} tickets',

  // Calendar manager
  'calendar.confirmedBookings': 'Confirmed Bookings',
  'calendar.manageEvents': 'Manage Calendar Events',
  'calendar.manageDescription': 'Choose which events you want to see in your calendar.',

  'calendar.noConfirmedBookings': 'No confirmed bookings found.',

  'calendar.showingEvents': 'Showing {start}–{end} of {total} loaded events',

  // Loading
  'calendar.loading': 'Loading calendar...',
  'calendar.loadingConfirmed': 'Loading confirmed bookings...',
  'calendar.loadingMore': 'Loading more bookings...',

  // Errors
  'calendar.errorTitle': 'Calendar unavailable',
  'calendar.loadError': 'Could not load your calendar. Please try again.',

  'calendar.savedBookingsWarning': 'Some saved bookings could not be loaded.',

  'calendar.partialDataWarning': 'Some calendar data could not be loaded. Please try refreshing.',

  'calendar.bookingsWarning': 'Some bookings could not be loaded. Try refreshing.',

  'calendar.loadMoreError': 'Could not load more bookings. Please try again.',

  // Calendar feedback
  'calendar.addError': 'Could not add event to calendar.',

  'calendar.removeError': 'Could not remove event from calendar.',

  'calendar.added': 'Event added to My Calendar.',

  'calendar.removed': 'Event removed from My Calendar.',
} as const;

export const calendarAr: Record<keyof typeof calendarEn, string> = {
  // Page heading
  'calendar.heading': 'أنشطتك',
  'calendar.subtitle': 'كل فعالياتك المؤكدة في مكان واحد.',

  // Actions
  'calendar.refresh': 'تحديث',
  'calendar.today': 'النهارده',
  'calendar.previousMonth': 'الشهر السابق',
  'calendar.nextMonth': 'الشهر التالي',
  'calendar.viewBooking': 'عرض الحجز',
  'calendar.viewBookings': 'عرض حجوزاتي',

  // Summary
  'calendar.upcoming': 'القادمة',
  'calendar.past': 'السابقة',
  'calendar.totalEvents': 'إجمالي الفعاليات',
  'calendar.both': 'النوعين',

  // Weekdays
  'calendar.weekday.mon': 'الاثنين',
  'calendar.weekday.tue': 'الثلاثاء',
  'calendar.weekday.wed': 'الأربعاء',
  'calendar.weekday.thu': 'الخميس',
  'calendar.weekday.fri': 'الجمعة',
  'calendar.weekday.sat': 'السبت',
  'calendar.weekday.sun': 'الأحد',

  // Selected day
  'calendar.selectedDay': 'اليوم المختار',
  'calendar.noEvents': 'مفيش فعاليات في اليوم ده',

  'calendar.eventCount.single': 'فعالية واحدة',
  'calendar.eventCount.multiple': 'الفعاليات: {count}',

  'calendar.ticketCount.single': 'تذكرة واحدة',
  'calendar.ticketCount.multiple': 'التذاكر: {count}',

  // Calendar manager
  'calendar.confirmedBookings': 'الحجوزات المؤكدة',
  'calendar.manageEvents': 'إدارة فعاليات التقويم',
  'calendar.manageDescription': 'اختار الفعاليات اللي تحب تظهر في تقويمك.',

  'calendar.noConfirmedBookings': 'مفيش حجوزات مؤكدة حاليًا.',

  'calendar.showingEvents': 'عرض {start}–{end} من أصل {total} فعالية محملة',

  // Loading
  'calendar.loading': 'جاري تحميل التقويم...',
  'calendar.loadingConfirmed': 'جاري تحميل الحجوزات المؤكدة...',
  'calendar.loadingMore': 'جاري تحميل حجوزات إضافية...',

  // Errors
  'calendar.errorTitle': 'التقويم غير متاح',
  'calendar.loadError': 'معرفناش نحمّل تقويمك. حاول مرة تانية.',

  'calendar.savedBookingsWarning': 'معرفناش نحمّل بعض الحجوزات المحفوظة.',

  'calendar.partialDataWarning': 'بعض بيانات التقويم متحملتش. حاول تحدّث الصفحة.',

  'calendar.bookingsWarning': 'معرفناش نحمّل بعض الحجوزات. حاول تعمل تحديث.',

  'calendar.loadMoreError': 'معرفناش نحمّل حجوزات إضافية. حاول مرة تانية.',

  // Calendar feedback
  'calendar.addError': 'معرفناش نضيف الفعالية للتقويم.',

  'calendar.removeError': 'معرفناش نشيل الفعالية من التقويم.',

  'calendar.added': 'تمت إضافة الفعالية لتقويمي.',

  'calendar.removed': 'تمت إزالة الفعالية من تقويمي.',
};
