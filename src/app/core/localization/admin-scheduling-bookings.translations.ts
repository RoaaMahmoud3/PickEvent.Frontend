export const adminSchedulingBookingsEn = {
  // ========================================
  // SESSIONS & PACKAGES
  // ========================================

  'admin.ops.sessions': 'Sessions',
  'admin.ops.sessionsHint': 'Manage manual and recurrence-generated sessions.',
  'admin.ops.packages': 'Ticket packages',
  'admin.ops.packagesHint': 'Manage ticket packages and their session links.',
  'admin.ops.newSession': 'New session',
  'admin.ops.newPackage': 'New package',
  'admin.ops.editSession': 'Edit session',
  'admin.ops.editPackage': 'Edit package',
  'admin.ops.manual': 'Manual',
  'admin.ops.generated': 'Generated',
  'admin.ops.generatedHint': 'Generated sessions are read-only and managed through Recurrence.',
  'admin.ops.start': 'Start date and time',
  'admin.ops.end': 'End date and time',
  'admin.ops.cairo': 'Dates and times use Cairo local time.',
  'admin.ops.venue': 'Venue',
  'admin.ops.hall': 'Hall',
  'admin.ops.locationHint':
    'Enter optional session-specific locations. Empty fields keep the parent event context.',
  'admin.ops.capacity': 'Capacity',
  'admin.ops.available': 'Availability',
  'admin.ops.price': 'Price',
  'admin.ops.bookable': 'Bookable separately',
  'admin.ops.bookableHint': 'Allow customers to book this session individually.',
  'admin.ops.name': 'Package name',
  'admin.ops.description': 'Description',
  'admin.ops.image': 'Image URL',
  'admin.ops.preview': 'Image preview',

  // ========================================
  // DETAILS TRANSLATIONS
  // ========================================

  'admin.ops.details': 'Details JSON',
  'admin.ops.detailsHint':
    'Translate supported display text only; technical JSON values remain unchanged.',
  'admin.ops.detailsTranslations': 'Details translations',
  'admin.ops.note': 'Note',
  'admin.ops.instructions': 'Instructions',
  'admin.ops.experience_level': 'Experience level',

  // ========================================
  // ACTIONS & FEEDBACK
  // ========================================

  'admin.ops.archive': 'Archive',
  'admin.ops.archiving': 'Archiving...',
  'admin.ops.archiveTitle': 'Archive this record?',
  'admin.ops.archiveHint':
    'The record will no longer appear as active, but will not be permanently deleted.',
  'admin.ops.archived': 'Archived successfully.',
  'admin.ops.created': 'Created successfully.',
  'admin.ops.updated': 'Updated successfully.',
  'admin.ops.loadError': 'Could not load the data. Please try again.',
  'admin.ops.saveError': 'Could not save the record.',
  'admin.ops.archiveError': 'Could not archive the record.',
  'admin.ops.invalidId': 'Invalid ID.',
  'admin.ops.notFound': 'The record no longer exists or is not active.',
  'admin.ops.invalidFields': 'Review the required fields and entered values.',
  'admin.ops.invalidRange': 'End date/time must be later than start date/time.',
  'admin.ops.invalidNumber': 'Enter a non-negative price and a positive whole-number capacity.',
  'admin.ops.capacityTooLow': 'Capacity cannot be lower than the booked ticket count.',
  'admin.ops.invalidDetails': 'Details must contain a valid JSON object.',
  'admin.ops.incompleteDetails':
    'Complete the Arabic and English translations for the supported details fields.',
  'admin.ops.invalidDetailsTranslation':
    'Review the details translations and their maximum lengths.',
  'admin.ops.uncertain':
    'The operation result could not be confirmed. Reload before making another change.',
  'admin.ops.reload': 'Reload latest data and discard changes',

  // ========================================
  // LOCATIONS
  // ========================================

  'admin.ops.locationBusy': 'Finish saving location translations first.',
  'admin.ops.locationCheckError': 'Could not verify location translations.',
  'admin.ops.locationSaveHint': 'Save location translations before submitting the session.',

  // ========================================
  // SESSION LINKS
  // ========================================

  'admin.ops.emptySessions': 'No active sessions',
  'admin.ops.emptyPackages': 'No active packages',
  'admin.ops.manageSessions': 'Manage sessions',
  'admin.ops.linksHint': 'Choose which active event sessions are linked to this package.',
  'admin.ops.linked': 'Linked',
  'admin.ops.link': 'Link session',
  'admin.ops.unlink': 'Unlink session',
  'admin.ops.linking': 'Updating link...',
  'admin.ops.linkSuccess': 'Session linked successfully.',
  'admin.ops.unlinkSuccess': 'Session unlinked successfully.',
  'admin.ops.linkError': 'Could not update the session link.',
  'admin.ops.linkConflict': 'The session link has changed. Reload the linked sessions.',
  'admin.ops.linkMismatch': 'The session and package must belong to the same event.',
  'admin.ops.manualConflict': 'Manual sessions cannot be created while a recurrence rule exists.',
  'admin.ops.packageGuide':
    'Packages have their own prices and capacity. Linking or unlinking a session does not delete either record.',
  'admin.ops.sessionGuide':
    'Manual sessions can be edited or archived here. Capacity must cover booked tickets.',

  // ========================================
  // BOOKINGS
  // ========================================

  'admin.ops.bookingManagement': 'Booking management',
  'admin.ops.bookings': 'Bookings',
  'admin.ops.bookingsHint': 'Review customer bookings, payment status and booking details.',
  'admin.ops.totalBookings': 'Total bookings',
  'admin.ops.filterBookings': 'Filter bookings',
  'admin.ops.filterHint': 'Narrow the list by booking status.',
  'admin.ops.bookingStatus': 'Booking status',
  'admin.ops.allStatuses': 'All statuses',
  'admin.ops.booking': 'Booking',
  'admin.ops.reference': 'Booking reference',
  'admin.ops.customer': 'Customer',
  'admin.ops.status': 'Status',
  'admin.ops.payment': 'Payment',
  'admin.ops.items': 'Items',
  'admin.ops.total': 'Total',
  'admin.ops.createdAt': 'Created',
  'admin.ops.action': 'Action',
  'admin.ops.emptyBookings': 'No bookings found',
  'admin.ops.emptyBookingsHint': 'There are no bookings matching the selected status.',

  // ========================================
  // BOOKING DETAILS
  // ========================================

  'admin.ops.bookingDetails': 'Booking details',
  'admin.ops.bookingDetailsHint': 'Review the customer, payment and booking item information.',
  'admin.ops.backBookings': 'Back to bookings',
  'admin.ops.bookingUnavailable': 'Booking unavailable',
  'admin.ops.bookingNotFound': 'Booking not found.',
  'admin.ops.invalidBooking': 'Invalid booking request.',
  'admin.ops.customerHint': 'Booking owner information',
  'admin.ops.userName': 'Name',
  'admin.ops.email': 'Email',
  'admin.ops.userId': 'User ID',
  'admin.ops.bookingInfo': 'Booking information',
  'admin.ops.bookingInfoHint': 'Date and order summary',
  'admin.ops.bookingItems': 'Booking items',
  'admin.ops.bookingItemsHint': 'Historical event and package information at the time of booking.',
  'admin.ops.eventId': 'Event ID',
  'admin.ops.sessionId': 'Session ID',
  'admin.ops.packageId': 'Package ID',
  'admin.ops.quantity': 'Quantity',
  'admin.ops.unitPrice': 'Unit price',
  'admin.ops.itemTotal': 'Item total',
  'admin.ops.noPayment': 'No payment',
  'admin.ops.noSession': 'No specific session',
  'admin.ops.noPackage': 'No package',

  // ========================================
  // STATUSES
  // ========================================

  'admin.ops.Pending': 'Pending',
  'admin.ops.Confirmed': 'Confirmed',
  'admin.ops.Expired': 'Expired',
  'admin.ops.Paid': 'Paid',
  'admin.ops.Failed': 'Failed',
  'admin.ops.Active': 'Active',
  'admin.ops.Archived': 'Archived',
} as const;

export const adminSchedulingBookingsAr: Record<keyof typeof adminSchedulingBookingsEn, string> = {
  // ========================================
  // SESSIONS & PACKAGES
  // ========================================

  'admin.ops.sessions': 'المواعيد',
  'admin.ops.sessionsHint': 'إدارة المواعيد اليدوية والتلقائية.',
  'admin.ops.packages': 'باقات التذاكر',
  'admin.ops.packagesHint': 'إدارة باقات التذاكر والمواعيد المرتبطة بيها.',
  'admin.ops.newSession': 'موعد جديد',
  'admin.ops.newPackage': 'باقة جديدة',
  'admin.ops.editSession': 'تعديل الموعد',
  'admin.ops.editPackage': 'تعديل الباقة',
  'admin.ops.manual': 'يدوي',
  'admin.ops.generated': 'تلقائي',
  'admin.ops.generatedHint': 'المواعيد التلقائية بتتدار من إعدادات التكرار ومينفعش تعديلها هنا.',
  'admin.ops.start': 'تاريخ ووقت البداية',
  'admin.ops.end': 'تاريخ ووقت النهاية',
  'admin.ops.cairo': 'التواريخ والأوقات بتوقيت القاهرة المحلي.',
  'admin.ops.venue': 'مكان الفعالية',
  'admin.ops.hall': 'القاعة',
  'admin.ops.locationHint':
    'أدخل مكان أو قاعة خاصة بالموعد لو موجودة. الحقول الفاضية بتستخدم سياق الفعالية الأساسية.',
  'admin.ops.capacity': 'السعة',
  'admin.ops.available': 'التوافر',
  'admin.ops.price': 'السعر',
  'admin.ops.bookable': 'قابل للحجز بشكل منفصل',
  'admin.ops.bookableHint': 'اسمح للمستخدم يحجز الموعد بشكل منفصل.',
  'admin.ops.name': 'اسم الباقة',
  'admin.ops.description': 'الوصف',
  'admin.ops.image': 'رابط الصورة',
  'admin.ops.preview': 'معاينة الصورة',

  // ========================================
  // DETAILS TRANSLATIONS
  // ========================================

  'admin.ops.details': 'التفاصيل JSON',
  'admin.ops.detailsHint': 'ترجم النصوص المدعومة فقط، والقيم التقنية تفضل زي ما هي.',
  'admin.ops.detailsTranslations': 'ترجمات التفاصيل',
  'admin.ops.note': 'ملاحظة',
  'admin.ops.instructions': 'التعليمات',
  'admin.ops.experience_level': 'مستوى الخبرة',

  // ========================================
  // ACTIONS & FEEDBACK
  // ========================================

  'admin.ops.archive': 'أرشفة',
  'admin.ops.archiving': 'جاري الأرشفة...',
  'admin.ops.archiveTitle': 'أرشفة السجل؟',
  'admin.ops.archiveHint': 'السجل مش هيظهر ضمن السجلات النشطة، لكنه مش هيتم حذفه نهائيًا.',
  'admin.ops.archived': 'تمت الأرشفة بنجاح.',
  'admin.ops.created': 'تم الإنشاء بنجاح.',
  'admin.ops.updated': 'تم التعديل بنجاح.',
  'admin.ops.loadError': 'معرفناش نحمّل البيانات. حاول مرة تانية.',
  'admin.ops.saveError': 'معرفناش نحفظ السجل.',
  'admin.ops.archiveError': 'معرفناش نأرشف السجل.',
  'admin.ops.invalidId': 'الرقم التعريفي غير صحيح.',
  'admin.ops.notFound': 'السجل مبقاش موجود أو نشط.',
  'admin.ops.invalidFields': 'راجع الحقول المطلوبة والقيم اللي أدخلتها.',
  'admin.ops.invalidRange': 'تاريخ ووقت النهاية لازم يكونوا بعد البداية.',
  'admin.ops.invalidNumber': 'أدخل سعر غير سالب وسعة بعدد صحيح موجب.',
  'admin.ops.capacityTooLow': 'السعة مينفعش تقل عن عدد التذاكر المحجوزة.',
  'admin.ops.invalidDetails': 'التفاصيل لازم تكون JSON Object صحيح.',
  'admin.ops.incompleteDetails': 'كمّل الترجمات بالعربي والإنجليزي للتفاصيل المدعومة.',
  'admin.ops.invalidDetailsTranslation': 'راجع ترجمات التفاصيل والحد الأقصى للحروف.',
  'admin.ops.uncertain': 'معرفناش نتأكد من نتيجة العملية. حمّل أحدث البيانات قبل أي تعديل تاني.',
  'admin.ops.reload': 'تحميل أحدث البيانات وتجاهل التعديلات',

  // ========================================
  // LOCATIONS
  // ========================================

  'admin.ops.locationBusy': 'كمّل حفظ ترجمات المكان الأول.',
  'admin.ops.locationCheckError': 'معرفناش نتحقق من ترجمات المكان.',
  'admin.ops.locationSaveHint': 'احفظ ترجمات المكان قبل حفظ الموعد.',

  // ========================================
  // SESSION LINKS
  // ========================================

  'admin.ops.emptySessions': 'مفيش مواعيد نشطة',
  'admin.ops.emptyPackages': 'مفيش باقات نشطة',
  'admin.ops.manageSessions': 'إدارة المواعيد',
  'admin.ops.linksHint': 'اختار المواعيد النشطة المرتبطة بالباقة.',
  'admin.ops.linked': 'مرتبط',
  'admin.ops.link': 'ربط الموعد',
  'admin.ops.unlink': 'إلغاء ربط الموعد',
  'admin.ops.linking': 'جاري تحديث الربط...',
  'admin.ops.linkSuccess': 'تم ربط الموعد بنجاح.',
  'admin.ops.unlinkSuccess': 'تم إلغاء ربط الموعد بنجاح.',
  'admin.ops.linkError': 'معرفناش نحدّث ربط الموعد.',
  'admin.ops.linkConflict': 'الربط اتغير. حمّل المواعيد المرتبطة من جديد.',
  'admin.ops.linkMismatch': 'الموعد والباقة لازم يكونوا لنفس الفعالية.',
  'admin.ops.manualConflict': 'مينفعش إنشاء مواعيد يدوية مع وجود قاعدة تكرار.',
  'admin.ops.packageGuide':
    'الباقات ليها أسعار وسعة خاصة بيها، والربط أو إلغاء الربط مش بيحذف أي سجل.',
  'admin.ops.sessionGuide':
    'المواعيد اليدوية ينفع تعديلها وأرشفتها هنا، والسعة لازم تغطي التذاكر المحجوزة.',

  // ========================================
  // BOOKINGS
  // ========================================

  'admin.ops.bookingManagement': 'إدارة الحجوزات',
  'admin.ops.bookings': 'الحجوزات',
  'admin.ops.bookingsHint': 'راجع حجوزات العملاء وحالات الدفع والتفاصيل.',
  'admin.ops.totalBookings': 'إجمالي الحجوزات',
  'admin.ops.filterBookings': 'تصفية الحجوزات',
  'admin.ops.filterHint': 'حدد الحجوزات حسب الحالة.',
  'admin.ops.bookingStatus': 'حالة الحجز',
  'admin.ops.allStatuses': 'كل الحالات',
  'admin.ops.booking': 'الحجز',
  'admin.ops.reference': 'مرجع الحجز',
  'admin.ops.customer': 'العميل',
  'admin.ops.status': 'الحالة',
  'admin.ops.payment': 'الدفع',
  'admin.ops.items': 'عناصر الحجز',
  'admin.ops.total': 'الإجمالي',
  'admin.ops.createdAt': 'تاريخ الإنشاء',
  'admin.ops.action': 'الإجراء',
  'admin.ops.emptyBookings': 'مفيش حجوزات مطابقة',
  'admin.ops.emptyBookingsHint': 'مفيش حجوزات بالحالة المختارة.',

  // ========================================
  // BOOKING DETAILS
  // ========================================

  'admin.ops.bookingDetails': 'تفاصيل الحجز',
  'admin.ops.bookingDetailsHint': 'راجع بيانات العميل والدفع وعناصر الحجز.',
  'admin.ops.backBookings': 'الرجوع للحجوزات',
  'admin.ops.bookingUnavailable': 'الحجز غير متاح',
  'admin.ops.bookingNotFound': 'الحجز غير موجود.',
  'admin.ops.invalidBooking': 'طلب الحجز غير صحيح.',
  'admin.ops.customerHint': 'بيانات صاحب الحجز',
  'admin.ops.userName': 'الاسم',
  'admin.ops.email': 'البريد الإلكتروني',
  'admin.ops.userId': 'رقم المستخدم',
  'admin.ops.bookingInfo': 'بيانات الحجز',
  'admin.ops.bookingInfoHint': 'التاريخ وملخص الحجز',
  'admin.ops.bookingItems': 'عناصر الحجز',
  'admin.ops.bookingItemsHint': 'بيانات الفعالية والباقة المحفوظة وقت الحجز.',
  'admin.ops.eventId': 'رقم الفعالية',
  'admin.ops.sessionId': 'رقم الموعد',
  'admin.ops.packageId': 'رقم الباقة',
  'admin.ops.quantity': 'العدد',
  'admin.ops.unitPrice': 'سعر الوحدة',
  'admin.ops.itemTotal': 'إجمالي العنصر',
  'admin.ops.noPayment': 'مفيش عملية دفع',
  'admin.ops.noSession': 'بدون موعد محدد',
  'admin.ops.noPackage': 'بدون باقة',

  // ========================================
  // STATUSES
  // ========================================

  'admin.ops.Pending': 'قيد الانتظار',
  'admin.ops.Confirmed': 'مؤكد',
  'admin.ops.Expired': 'منتهي',
  'admin.ops.Paid': 'مدفوع',
  'admin.ops.Failed': 'فشل',
  'admin.ops.Active': 'نشط',
  'admin.ops.Archived': 'مؤرشف',
};
