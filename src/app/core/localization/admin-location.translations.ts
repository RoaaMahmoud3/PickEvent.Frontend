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

  // ========================================
  // PLANNER LOCATION REGISTRY
  // ========================================

  'admin.plannerLocations.title': 'Planner locations',
  'admin.plannerLocations.description':
    'Manage persistent location evidence and review unresolved venues without changing the application configuration.',
  'admin.plannerLocations.registry': 'Location registry',
  'admin.plannerLocations.coverage': 'Dataset coverage',
  'admin.plannerLocations.reconcile': 'Reconcile catalogue',
  'admin.plannerLocations.reconciling': 'Reconciling catalogue...',
  'admin.plannerLocations.reconcileHint':
    'Reconciliation processes PickEvent catalogue data. It does not bulk-request Google Maps.',
  'admin.plannerLocations.reconciled': 'Catalogue reconciliation completed.',
  'admin.plannerLocations.processedEvents': 'Events processed',
  'admin.plannerLocations.processedIdentities': 'Location identities processed',
  'admin.plannerLocations.matchedMappings': 'Matched legacy mappings',
  'admin.plannerLocations.unmatchedMappings': 'Unmatched legacy mappings',
  'admin.plannerLocations.totalMappings': 'Legacy mappings',
  'admin.plannerLocations.needsAttention': 'Needs attention',
  'admin.plannerLocations.allLocations': 'All locations',
  'admin.plannerLocations.verified': 'Verified',
  'admin.plannerLocations.pending': 'Pending',
  'admin.plannerLocations.unresolved': 'Unresolved',
  'admin.plannerLocations.revoked': 'Revoked',
  'admin.plannerLocations.refresh': 'Reload registry',
  'admin.plannerLocations.identity': 'Effective location identity',
  'admin.plannerLocations.eventId': 'Representative event ID',
  'admin.plannerLocations.sessionId': 'Representative session ID',
  'admin.plannerLocations.override': 'Independent session location',
  'admin.plannerLocations.placeId': 'Google Place ID',
  'admin.plannerLocations.source': 'Evidence source',
  'admin.plannerLocations.reason': 'Review or failure reason',
  'admin.plannerLocations.review': 'Review evidence',
  'admin.plannerLocations.reviewHint':
    'Approve only the exact physical venue or branch. Matching addresses, malls or organizers are not sufficient evidence by themselves.',
  'admin.plannerLocations.reviewNote': 'Verification evidence or revocation reason',
  'admin.plannerLocations.confirmIdentity':
    'I reviewed the identity and the evidence for this decision.',
  'admin.plannerLocations.approve': 'Approve evidence',
  'admin.plannerLocations.revoke': 'Revoke evidence',
  'admin.plannerLocations.saved': 'Location evidence updated.',
  'admin.plannerLocations.conflict':
    'This registration has changed. Reload the registry before reviewing again.',
  'admin.plannerLocations.failed':
    'The operation could not be completed. Review the current data and try again.',
  'admin.plannerLocations.coverageHint':
    'Readiness depends on the selected date, location, party size and preferences. Verified locations alone do not guarantee valid booking options or routes.',
  'admin.plannerLocations.preferredCategoryIds': 'Preferred category IDs (comma-separated)',
  'admin.plannerLocations.startTime': 'Planning start time',
  'admin.plannerLocations.endTime': 'Planning end time',
  'admin.plannerLocations.runCoverage': 'Analyse coverage',
  'admin.plannerLocations.invalidSettings':
    'Enter valid planning settings before running the report.',
  'admin.plannerLocations.reportSummary': 'Coverage summary',
  'admin.plannerLocations.reportDetails': 'Detailed diagnostics',
  'admin.plannerLocations.rawReport': 'Complete report',
  'admin.plannerLocations.technicalDetails': 'Technical evidence',
  'admin.plannerLocations.noRegistrations': 'No location registrations match this filter.',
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

  // ========================================
  // PLANNER LOCATION REGISTRY
  // ========================================

  'admin.plannerLocations.title': 'أماكن مخطط اليوم',
  'admin.plannerLocations.description':
    'إدارة بيانات التحقق من الأماكن ومراجعة الأماكن غير المؤكدة من غير تعديل إعدادات التطبيق.',
  'admin.plannerLocations.registry': 'سجل الأماكن',
  'admin.plannerLocations.coverage': 'تغطية بيانات الفعاليات',
  'admin.plannerLocations.reconcile': 'مزامنة بيانات الفعاليات',
  'admin.plannerLocations.reconciling': 'جاري مزامنة بيانات الفعاليات...',
  'admin.plannerLocations.reconcileHint':
    'المزامنة بتعالج بيانات PickEvent فقط، من غير إرسال طلبات جماعية إلى خرائط جوجل.',
  'admin.plannerLocations.reconciled': 'تمت مزامنة بيانات الفعاليات.',
  'admin.plannerLocations.processedEvents': 'الفعاليات التي تمت معالجتها',
  'admin.plannerLocations.processedIdentities': 'هويات الأماكن التي تمت معالجتها',
  'admin.plannerLocations.matchedMappings': 'الربط القديم المطابق',
  'admin.plannerLocations.unmatchedMappings': 'الربط القديم غير المطابق',
  'admin.plannerLocations.totalMappings': 'إجمالي الربط القديم',
  'admin.plannerLocations.needsAttention': 'تحتاج مراجعة',
  'admin.plannerLocations.allLocations': 'كل الأماكن',
  'admin.plannerLocations.verified': 'تم التحقق',
  'admin.plannerLocations.pending': 'في انتظار التحقق',
  'admin.plannerLocations.unresolved': 'غير مؤكدة',
  'admin.plannerLocations.revoked': 'تم إلغاء اعتمادها',
  'admin.plannerLocations.refresh': 'إعادة تحميل السجل',
  'admin.plannerLocations.identity': 'هوية المكان الفعلية',
  'admin.plannerLocations.eventId': 'رقم الفعالية الممثلة للمكان',
  'admin.plannerLocations.sessionId': 'رقم الموعد الممثل للمكان',
  'admin.plannerLocations.override': 'مكان مستقل للموعد',
  'admin.plannerLocations.placeId': 'معرّف المكان على خرائط جوجل',
  'admin.plannerLocations.source': 'مصدر التحقق',
  'admin.plannerLocations.reason': 'سبب المراجعة أو عدم التحقق',
  'admin.plannerLocations.review': 'مراجعة بيانات التحقق',
  'admin.plannerLocations.reviewHint':
    'اعتمد المكان أو الفرع الحقيقي فقط. تشابه العنوان أو المول أو المنظم مش دليل كافي على تطابق المكان.',
  'admin.plannerLocations.reviewNote': 'دليل التحقق أو سبب إلغاء الاعتماد',
  'admin.plannerLocations.confirmIdentity': 'راجعت هوية المكان والأدلة الخاصة بالقرار ده.',
  'admin.plannerLocations.approve': 'اعتماد المكان',
  'admin.plannerLocations.revoke': 'إلغاء الاعتماد',
  'admin.plannerLocations.saved': 'تم تحديث بيانات التحقق من المكان.',
  'admin.plannerLocations.conflict':
    'بيانات المكان اتغيرت. أعد تحميل السجل قبل المراجعة مرة تانية.',
  'admin.plannerLocations.failed': 'معرفناش نكمل العملية. راجع البيانات الحالية وحاول مرة تانية.',
  'admin.plannerLocations.coverageHint':
    'جاهزية الفعاليات بتعتمد على التاريخ والمكان وعدد الأشخاص والتفضيلات. التحقق من المكان لوحده مش معناه توفر حجز أو مسار تنقل مناسب.',
  'admin.plannerLocations.preferredCategoryIds': 'أرقام التصنيفات المفضلة، مفصولة بفواصل',
  'admin.plannerLocations.startTime': 'بداية وقت الخطة',
  'admin.plannerLocations.endTime': 'نهاية وقت الخطة',
  'admin.plannerLocations.runCoverage': 'تحليل التغطية',
  'admin.plannerLocations.invalidSettings': 'أدخل إعدادات تخطيط صحيحة قبل تشغيل التقرير.',
  'admin.plannerLocations.reportSummary': 'ملخص التغطية',
  'admin.plannerLocations.reportDetails': 'تفاصيل التشخيص',
  'admin.plannerLocations.rawReport': 'التقرير الكامل',
  'admin.plannerLocations.technicalDetails': 'البيانات الفنية للتحقق',
  'admin.plannerLocations.noRegistrations': 'مفيش أماكن مطابقة للفلتر الحالي.',
};
