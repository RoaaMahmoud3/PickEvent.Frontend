export const notificationsEn = {
  // Page heading
  'notifications.heading': 'Stay Updated',
  'notifications.subtitle': 'Booking updates, reminders and important event changes.',

  // Actions
  'notifications.markRead': 'Mark as read',
  'notifications.markAllRead': 'Mark all as read',
  'notifications.markingRead': 'Marking as read...',
  'notifications.markingAllRead': 'Marking all as read...',

  // Accessibility
  'notifications.unread': 'Unread notification',
  'notifications.read': 'Read notification',

  // Empty state
  'notifications.emptyTitle': 'No notifications yet',
  'notifications.emptyMessage': 'Your booking updates and event reminders will appear here.',

  // Errors
  'notifications.errorTitle': 'Notifications unavailable',

  'notifications.loadError': 'Could not load your notifications. Please try again.',

  'notifications.markReadError': 'Could not mark this notification as read.',

  'notifications.markAllReadError': 'Could not mark all notifications as read.',

  'notifications.refreshError': 'Could not refresh your notifications.',
} as const;

export const notificationsAr: Record<keyof typeof notificationsEn, string> = {
  // Page heading
  'notifications.heading': 'خليك على اطلاع',
  'notifications.subtitle': 'تابع تحديثات الحجوزات والتذكيرات والتغييرات المهمة في الفعاليات.',

  // Actions
  'notifications.markRead': 'تحديد كمقروء',
  'notifications.markAllRead': 'تحديد الكل كمقروء',
  'notifications.markingRead': 'جاري التحديث...',
  'notifications.markingAllRead': 'جاري تحديث الإشعارات...',

  // Accessibility
  'notifications.unread': 'إشعار غير مقروء',
  'notifications.read': 'إشعار مقروء',

  // Empty state
  'notifications.emptyTitle': 'لسه مفيش إشعارات',
  'notifications.emptyMessage': 'تحديثات حجوزاتك وتذكيرات الفعاليات هتظهر هنا.',

  // Errors
  'notifications.errorTitle': 'الإشعارات غير متاحة',

  'notifications.loadError': 'معرفناش نحمّل إشعاراتك. حاول مرة تانية.',

  'notifications.markReadError': 'معرفناش نحدد الإشعار ده كمقروء.',

  'notifications.markAllReadError': 'معرفناش نحدد كل الإشعارات كمقروءة.',

  'notifications.refreshError': 'معرفناش نحدّث إشعاراتك.',
};
