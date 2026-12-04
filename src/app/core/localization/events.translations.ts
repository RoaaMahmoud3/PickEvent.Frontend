export const eventsEn = {
  // Page heading
  'events.headingStart': 'Find Your Next',
  'events.headingHighlight': 'Event',
  'events.discover': "Discover What's Happening",
  'events.moodTitle': 'Find something that fits your mood',

  // Search
  'events.search': 'Search events',
  'events.searchPlaceholder':
    'Search events, venues or organizers...',

  // Sorting
  'events.sort': 'Sort',
  'events.clearSort': 'Clear sort',
  'events.sort.newest': 'Newest',
  'events.sort.oldest': 'Oldest',
  'events.sort.titleAsc': 'Title A–Z',
  'events.sort.titleDesc': 'Title Z–A',
  'events.sort.priceAsc': 'Price Low–High',
  'events.sort.priceDesc': 'Price High–Low',

  // Category filter
  'events.category': 'Category',
  'events.allCategories': 'All Categories',

  // City filter
  'events.city': 'City',
  'events.allCities': 'All Cities',
  'events.city.cairo': 'Cairo',
  'events.city.giza': 'Giza',

  // Date filter
  'events.date': 'Date',
  'events.chooseDate': 'Choose Date',

  // Price filter
  'events.price': 'Price',
  'events.currency.egp': 'EGP',
  'events.maximumPrice': 'Maximum Price',
  'events.upToPrice': 'Up to {price}',
  'events.pricePlaceholder': 'e.g. 500',
  'events.freeOnly': 'Free only',

  // Results
  'events.show': 'Show',
  'events.perPage': 'per page',
  'events.eventsPerPage': 'Events per page',

  // Errors and empty states
  'events.errorTitle': "Couldn't load events",
  'events.errorMessage':
    'Could not load events. Please try again.',
  'events.emptyTitle': 'No events found',
  'events.emptyMessage':
    'Try changing your search or filters.',

  // Favorite feedback
  'favorites.added': 'Event added to your favorites',
  'favorites.removed': 'Event removed from your favorites',
  'favorites.addError':
    'Could not add this event to your favorites.',
  'favorites.removeError':
    'Could not remove this event from your favorites.',
} as const;

export const eventsAr: Record<keyof typeof eventsEn, string> = {
  // Page heading
  'events.headingStart': 'اكتشف فعاليتك',
  'events.headingHighlight': 'الجاية',
  'events.discover': 'اكتشف الفعاليات المتاحة',
  'events.moodTitle': 'اختار تجربة تناسب مزاجك',

  // Search
  'events.search': 'البحث عن الفعاليات',
  'events.searchPlaceholder':
    'ابحث عن فعالية أو مكان أو منظم...',

  // Sorting
  'events.sort': 'ترتيب',
  'events.clearSort': 'إلغاء الترتيب',
  'events.sort.newest': 'الأحدث',
  'events.sort.oldest': 'الأقدم',
  'events.sort.titleAsc': 'الاسم أبجديًا (تصاعدي)',
  'events.sort.titleDesc': 'الاسم أبجديًا (تنازلي)',
  'events.sort.priceAsc': 'السعر من الأقل للأعلى',
  'events.sort.priceDesc': 'السعر من الأعلى للأقل',

  // Category filter
  'events.category': 'التصنيف',
  'events.allCategories': 'كل التصنيفات',

  // City filter
  'events.city': 'المدينة',
  'events.allCities': 'كل المدن',
  'events.city.cairo': 'القاهرة',
  'events.city.giza': 'الجيزة',

  // Date filter
  'events.date': 'التاريخ',
  'events.chooseDate': 'اختار التاريخ',

  // Price filter
  'events.price': 'السعر',
  'events.currency.egp': 'ج.م.',
  'events.maximumPrice': 'الحد الأقصى للسعر',
  'events.upToPrice': 'حتى {price}',
  'events.pricePlaceholder': 'مثلاً ٥٠٠',
  'events.freeOnly': 'مجانية فقط',

  // Results
  'events.show': 'عرض',
  'events.perPage': 'في الصفحة',
  'events.eventsPerPage': 'عدد الفعاليات في الصفحة',

  // Errors and empty states
  'events.errorTitle': 'معرفناش نحمّل الفعاليات',
  'events.errorMessage':
    'حصلت مشكلة أثناء تحميل الفعاليات. حاول مرة تانية.',
  'events.emptyTitle': 'مفيش فعاليات مطابقة',
  'events.emptyMessage':
    'جرب تغير كلمة البحث أو الفلاتر.',

  // Favorite feedback
  'favorites.added': 'تمت إضافة الفعالية للمفضلة',
  'favorites.removed': 'تمت إزالة الفعالية من المفضلة',
  'favorites.addError':
    'معرفناش نضيف الفعالية للمفضلة.',
  'favorites.removeError':
    'معرفناش نشيل الفعالية من المفضلة.',
};