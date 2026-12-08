export const adminLocationEn = {
  // ========================================
  // LOCATION TRANSLATIONS
  // ========================================

  'admin.location.title': 'Location translations',

  'admin.location.hint': 'Check the available translations for this location before saving.',

  'admin.location.original': 'Original location name',

  'admin.location.cityRequired': 'Select a city and enter a valid location name first.',

  'admin.location.check': 'Check translations',

  'admin.location.checking': 'Checking translations...',

  'admin.location.complete': 'Arabic and English translations are available.',

  'admin.location.incomplete': 'Arabic or English location translations are missing.',

  'admin.location.scope': 'Translation scope',

  'admin.location.scope.global': 'Global',

  'admin.location.scope.city': 'City',

  'admin.location.scope.parentVenue': 'Parent venue',

  'admin.location.scope.event': 'This event',

  'admin.location.scopeHint':
    'Changes to a shared translation may affect other events using the same location.',

  'admin.location.nameAr': 'Arabic location name',

  'admin.location.nameEn': 'English location name',

  'admin.location.existing': 'A translation already exists for this scope.',

  'admin.location.new': 'No translation exists for this scope yet.',

  'admin.location.create': 'Create translation',

  'admin.location.update': 'Update translation',

  'admin.location.created': 'Location translation created successfully.',

  'admin.location.updated': 'Location translation updated successfully.',

  'admin.location.noChanges': 'No translation changes to save.',

  'admin.location.loadError': 'Could not check location translations. Please try again.',

  'admin.location.saveError': 'Could not save the location translation.',

  'admin.location.invalidContext': 'The location name or scope is invalid.',

  'admin.location.invalidNames':
    'Enter Arabic and English location names, up to {length} characters each.',

  'admin.location.duplicate':
    'A translation already exists for this scope. Reload the translations before continuing.',

  'admin.location.notFound': 'The location translation is no longer available. Please reload.',

  'admin.location.relatedNotFound': 'The selected city or event is no longer available.',

  'admin.location.venueRequired': 'The venue must have Arabic and English translations.',

  'admin.location.hallRequired': 'The hall must have Arabic and English translations.',

  // ========================================
  // ADMIN LOOKUPS
  // ========================================

  'admin.lookup.city': 'City',

  'admin.lookup.area': 'Area',

  'admin.lookup.organizer': 'Organizer',

  'admin.lookup.newArea': 'New area',

  'admin.lookup.newOrganizer': 'New organizer',

  'admin.lookup.originalName': 'Original name',

  'admin.lookup.nameAr': 'Arabic name',

  'admin.lookup.nameEn': 'English name',

  'admin.lookup.nameRequired':
    'Enter the original, Arabic and English names, up to {length} characters each.',

  'admin.lookup.existingTranslations':
    'An existing record was returned. Its stored translations have not been changed.',

  'admin.lookup.areaError': 'Could not create the area.',

  'admin.lookup.organizerError': 'Could not create the organizer.',

  'admin.lookup.areasLoadError': 'Could not load areas.',
} as const;

export const adminLocationAr: Record<keyof typeof adminLocationEn, string> = {
  // ========================================
  // LOCATION TRANSLATIONS
  // ========================================

  'admin.location.title': 'ترجمات المكان',

  'admin.location.hint': 'اتأكد من الترجمات المتاحة للمكان قبل الحفظ.',

  'admin.location.original': 'اسم المكان الأصلي',

  'admin.location.cityRequired': 'اختار المدينة وأدخل اسم مكان صحيح الأول.',

  'admin.location.check': 'التحقق من الترجمات',

  'admin.location.checking': 'جاري التحقق من الترجمات...',

  'admin.location.complete': 'الترجمة بالعربي والإنجليزي متاحة.',

  'admin.location.incomplete': 'ترجمة المكان بالعربي أو الإنجليزي ناقصة.',

  'admin.location.scope': 'نطاق الترجمة',

  'admin.location.scope.global': 'عام',

  'admin.location.scope.city': 'المدينة',

  'admin.location.scope.parentVenue': 'المكان الرئيسي',

  'admin.location.scope.event': 'الفعالية دي',

  'admin.location.scopeHint': 'تعديل ترجمة مشتركة ممكن يأثر على فعاليات تانية بتستخدم نفس المكان.',

  'admin.location.nameAr': 'اسم المكان بالعربي',

  'admin.location.nameEn': 'اسم المكان بالإنجليزي',

  'admin.location.existing': 'في ترجمة موجودة بالفعل للنطاق ده.',

  'admin.location.new': 'لسه مفيش ترجمة للنطاق ده.',

  'admin.location.create': 'إنشاء الترجمة',

  'admin.location.update': 'تعديل الترجمة',

  'admin.location.created': 'تم إنشاء ترجمة المكان بنجاح.',

  'admin.location.updated': 'تم تعديل ترجمة المكان بنجاح.',

  'admin.location.noChanges': 'مفيش تعديلات جديدة للحفظ.',

  'admin.location.loadError': 'معرفناش نتحقق من ترجمات المكان. حاول مرة تانية.',

  'admin.location.saveError': 'معرفناش نحفظ ترجمة المكان.',

  'admin.location.invalidContext': 'اسم المكان أو نطاق الترجمة غير صحيح.',

  'admin.location.invalidNames':
    'أدخل اسم المكان بالعربي والإنجليزي، بحد أقصى {length} حرف لكل اسم.',

  'admin.location.duplicate': 'في ترجمة موجودة بالفعل للنطاق ده. أعد تحميل الترجمات قبل الاستكمال.',

  'admin.location.notFound': 'ترجمة المكان مش متاحة دلوقتي. أعد التحميل.',

  'admin.location.relatedNotFound': 'المدينة أو الفعالية المختارة مش متاحة دلوقتي.',

  'admin.location.venueRequired': 'لازم يكون للمكان ترجمة بالعربي والإنجليزي.',

  'admin.location.hallRequired': 'لازم يكون للقاعة ترجمة بالعربي والإنجليزي.',

  // ========================================
  // ADMIN LOOKUPS
  // ========================================

  'admin.lookup.city': 'المدينة',

  'admin.lookup.area': 'المنطقة',

  'admin.lookup.organizer': 'المنظم',

  'admin.lookup.newArea': 'منطقة جديدة',

  'admin.lookup.newOrganizer': 'منظم جديد',

  'admin.lookup.originalName': 'الاسم الأصلي',

  'admin.lookup.nameAr': 'الاسم بالعربي',

  'admin.lookup.nameEn': 'الاسم بالإنجليزي',

  'admin.lookup.nameRequired':
    'أدخل الاسم الأصلي والعربي والإنجليزي، بحد أقصى {length} حرف لكل اسم.',

  'admin.lookup.existingTranslations': 'تم اختيار سجل موجود بالفعل. الترجمات المحفوظة فيه متغيرتش.',

  'admin.lookup.areaError': 'معرفناش ننشئ المنطقة.',

  'admin.lookup.organizerError': 'معرفناش ننشئ المنظم.',

  'admin.lookup.areasLoadError': 'معرفناش نحمّل المناطق.',
};
