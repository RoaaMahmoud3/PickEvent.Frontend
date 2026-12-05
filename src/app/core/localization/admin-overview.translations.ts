export const adminOverviewEn = {
  // ========================================
  // SHARED ADMIN
  // ========================================

  'admin.common.sessionExpired': 'Your session has expired. Please sign in again.',

  'admin.common.forbidden': 'You do not have permission to access this content.',

  'admin.common.showingPage': 'Showing page',
  'admin.common.ofPages': 'of {total}',

  // ========================================
  // DASHBOARD
  // ========================================

  'admin.dashboard.overview': 'Admin overview',

  'admin.dashboard.subtitle': 'Overview of platform activity and performance.',

  'admin.dashboard.errorTitle': 'Dashboard unavailable',

  'admin.dashboard.loadError': 'Could not load dashboard statistics. Please try again.',

  'admin.dashboard.totalEvents': 'Total events',
  'admin.dashboard.activeEvents': 'Active events',
  'admin.dashboard.totalUsers': 'Total users',
  'admin.dashboard.totalBookings': 'Total bookings',
  'admin.dashboard.paidBookings': 'Paid bookings',
  'admin.dashboard.totalRevenue': 'Total revenue',
  'admin.dashboard.upcomingSessions': 'Upcoming sessions',
  'admin.dashboard.next30Days': 'Next {days} days',

  // ========================================
  // USERS
  // ========================================

  'admin.users.management': 'User management',

  'admin.users.subtitle': 'Review registered users and their contact information.',

  'admin.users.totalUsers': 'Total users',
  'admin.users.errorTitle': 'Users unavailable',

  'admin.users.loadError': 'Could not load users. Please try again.',

  'admin.users.user': 'User',
  'admin.users.phone': 'Phone',
  'admin.users.noPhone': 'No phone number',
  'admin.users.joined': 'Joined',
  'admin.users.joinedAt': 'Joined {date}',
  'admin.users.empty': 'No users found',
} as const;

export const adminOverviewAr: Record<keyof typeof adminOverviewEn, string> = {
  // ========================================
  // SHARED ADMIN
  // ========================================

  'admin.common.sessionExpired': 'انتهت صلاحية الجلسة. من فضلك سجل الدخول مرة تانية.',

  'admin.common.forbidden': 'معندكش صلاحية للوصول إلى المحتوى ده.',

  'admin.common.showingPage': 'عرض صفحة',
  'admin.common.ofPages': 'من {total}',

  // ========================================
  // DASHBOARD
  // ========================================

  'admin.dashboard.overview': 'نظرة عامة على الإدارة',

  'admin.dashboard.subtitle': 'نظرة عامة على نشاط المنصة وأدائها.',

  'admin.dashboard.errorTitle': 'لوحة التحكم غير متاحة',

  'admin.dashboard.loadError': 'معرفناش نحمّل إحصائيات لوحة التحكم. حاول مرة تانية.',

  'admin.dashboard.totalEvents': 'إجمالي الفعاليات',
  'admin.dashboard.activeEvents': 'الفعاليات النشطة',
  'admin.dashboard.totalUsers': 'إجمالي المستخدمين',
  'admin.dashboard.totalBookings': 'إجمالي الحجوزات',
  'admin.dashboard.paidBookings': 'الحجوزات المدفوعة',
  'admin.dashboard.totalRevenue': 'إجمالي الإيرادات',
  'admin.dashboard.upcomingSessions': 'المواعيد القادمة',
  'admin.dashboard.next30Days': 'الـ {days} يوم القادمة',

  // ========================================
  // USERS
  // ========================================

  'admin.users.management': 'إدارة المستخدمين',

  'admin.users.subtitle': 'عرض المستخدمين المسجلين وبيانات التواصل الخاصة بيهم.',

  'admin.users.totalUsers': 'إجمالي المستخدمين',
  'admin.users.errorTitle': 'المستخدمون غير متاحين',

  'admin.users.loadError': 'معرفناش نحمّل المستخدمين. حاول مرة تانية.',

  'admin.users.user': 'المستخدم',
  'admin.users.phone': 'رقم الموبايل',
  'admin.users.noPhone': 'مفيش رقم موبايل',
  'admin.users.joined': 'تاريخ التسجيل',
  'admin.users.joinedAt': 'تاريخ التسجيل: {date}',
  'admin.users.empty': 'مفيش مستخدمين',
};
