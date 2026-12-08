export const adminBookingConfigurationEn = {
  // ========================================
  // PAGE
  // ========================================

  'admin.config.setup': 'Event setup',

  'admin.config.title': 'Booking Configuration',

  'admin.config.subtitle': 'Configure how customers book this event.',

  'admin.config.guide': 'Booking Configuration Guide',

  'admin.config.create': 'Create configuration',

  'admin.config.update': 'Update configuration',

  'admin.config.created': 'Booking configuration created successfully.',

  'admin.config.updated': 'Booking configuration updated successfully.',

  'admin.config.errorTitle': 'Booking configuration unavailable',

  'admin.config.loadError': 'Could not load booking configuration. Please try again.',

  'admin.config.saveError': 'Could not save booking configuration.',

  'admin.config.invalidId': 'Invalid event ID.',

  'admin.config.eventNotFound': 'The event was not found or is no longer active.',

  'admin.config.notSpecified': 'Not specified',

  'admin.config.alreadyExists': 'A booking configuration already exists. Reload before editing.',

  'admin.config.notFound': 'The booking configuration no longer exists.',

  'admin.config.uncertain':
    'The save result could not be confirmed. Reload the configuration before saving again.',

  // ========================================
  // BOOKING SETUP
  // ========================================

  'admin.config.bookingSetup': 'Booking setup',

  'admin.config.bookingSetupHint': 'Choose the booking model and pricing structure.',

  'admin.config.bookingModel': 'Booking model',

  'admin.config.pricingType': 'Pricing type',

  // ========================================
  // BOOKING MODELS
  // ========================================

  'admin.config.model.BowlingGame': 'Bowling game',

  'admin.config.model.Card': 'Card',

  'admin.config.model.EventTicket': 'Event ticket',

  'admin.config.model.Reservation': 'Reservation',

  'admin.config.model.Session': 'Session',

  'admin.config.model.TimeSlot': 'Time slot',

  'admin.config.model.Ticket': 'Ticket',

  // ========================================
  // PRICING TYPES
  // ========================================

  'admin.config.pricing.ActivityPackages': 'Activity packages',

  'admin.config.pricing.CreditPackage': 'Credit package',

  'admin.config.pricing.EntryPlusPerRide': 'Entry plus payment per ride',

  'admin.config.pricing.EntryPlusRidesBalance': 'Entry plus rides balance',

  'admin.config.pricing.FreeEntry': 'Free entry',

  'admin.config.pricing.GeneralEntryTicket': 'General entry ticket',

  'admin.config.pricing.PerActivityTicket': 'Ticket per activity',

  'admin.config.pricing.PerPerson': 'Per person',

  'admin.config.pricing.PerPersonPerGame': 'Per person per game',

  'admin.config.pricing.PerSession': 'Per session',

  'admin.config.pricing.SessionTicket': 'Session ticket',

  'admin.config.pricing.TieredDayTicket': 'Tiered day ticket',

  'admin.config.pricing.VisitorCategoryTicket': 'Ticket by visitor category',

  // ========================================
  // TIMING
  // ========================================

  'admin.config.timing': 'Timing',

  'admin.config.timingHint': 'Configure duration and time slot behaviour.',

  'admin.config.durationMinutes': 'Duration (minutes)',

  'admin.config.slotIntervalMinutes': 'Slot interval (minutes)',

  'admin.config.requiresTimeSlot': 'Requires time slot',

  'admin.config.requiresTimeSlotHint': 'Enable if customers must choose a specific time.',

  // ========================================
  // PEOPLE LIMITS
  // ========================================

  'admin.config.peopleCapacity': 'People & capacity',

  'admin.config.peopleCapacityHint': 'Optional limits for a booking.',

  'admin.config.minPeople': 'Minimum people',

  'admin.config.maxPeople': 'Maximum people',

  'admin.config.peopleIncluded': 'People included',

  'admin.config.peopleRangeError': 'Maximum people cannot be lower than minimum people.',

  'admin.config.positiveInteger': 'Enter a positive whole number for {field}, or leave it empty.',

  'admin.config.invalidOptions': 'Select a valid booking model and pricing type.',

  // ========================================
  // ADVANCED DETAILS
  // ========================================

  'admin.config.advanced': 'Advanced details',

  'admin.config.advancedHint':
    'Optional JSON data for opening hours and additional booking details.',

  'admin.config.openingHours': 'Opening hours JSON',

  'admin.config.openingHoursHint':
    'Keep the supported day keys, time formats and closed values unchanged by language.',

  'admin.config.invalidOpeningHours': 'Opening hours must contain valid JSON.',

  'admin.config.details': 'Details JSON',

  'admin.config.detailsHint':
    'Use this for additional booking configuration that does not belong to the main fields.',

  'admin.config.invalidDetails': 'Details must contain a valid JSON object.',

  'admin.config.detailsTranslations': 'Details translations',

  'admin.config.detailsTranslationsHint':
    'Translate the supported display text without changing technical JSON properties.',

  'admin.config.incompleteDetails':
    'Complete both Arabic and English translations for the supported details fields.',

  'admin.config.invalidDetailsTranslation':
    'Review the details translation fields and their maximum lengths.',

  // ========================================
  // TRANSLATABLE JSON PATHS
  // ========================================

  'admin.config.details.ticketNote': 'Ticket note',

  'admin.config.details.note': 'Note',

  'admin.config.details.experienceLevel': 'Experience level',

  'admin.config.details.timeNote': 'Time note',

  // ========================================
  // ADMIN GUIDE
  // ========================================

  'admin.config.guide.bookingModel': 'Defines the overall way users book this event.',

  'admin.config.guide.pricingType':
    'Controls how pricing is calculated for the selected booking model.',

  'admin.config.guide.timeSlot':
    'Enable when users must choose a session or time slot before booking.',

  'admin.config.guide.duration': 'Sets the duration of a time-based booking.',

  'admin.config.guide.interval': 'Controls the gap between the start times of generated slots.',

  'admin.config.guide.openingHours':
    'Defines when slots can be generated. Use supported day keys, valid time ranges or closed.',

  'admin.config.guide.minPeople': 'The smallest number of people allowed in one booking.',

  'admin.config.guide.maxPeople':
    'The maximum number of people allowed in one booking. It cannot be lower than the minimum.',

  'admin.config.guide.peopleIncluded':
    'The number of people included in the base price when applicable.',

  'admin.config.guide.createUpdate':
    'The first save creates the configuration. Later saves update the existing configuration.',

  'admin.config.guide.recurrence':
    'Recurrence can generate future sessions when time slots are required.',

  'admin.config.guide.sessions': 'Sessions represent actual dates and times available for booking.',

  'admin.config.guide.packages':
    'Ticket packages can be linked to specific sessions when applicable.',
} as const;

export const adminBookingConfigurationAr: Record<keyof typeof adminBookingConfigurationEn, string> =
  {
    // ========================================
    // PAGE
    // ========================================

    'admin.config.setup': 'إعداد الفعالية',

    'admin.config.title': 'إعدادات الحجز',

    'admin.config.subtitle': 'حدد الطريقة اللي المستخدمين هيحجزوا بيها الفعالية.',

    'admin.config.guide': 'دليل إعدادات الحجز',

    'admin.config.create': 'إنشاء إعدادات الحجز',

    'admin.config.update': 'تحديث إعدادات الحجز',

    'admin.config.created': 'تم إنشاء إعدادات الحجز بنجاح.',

    'admin.config.updated': 'تم تحديث إعدادات الحجز بنجاح.',

    'admin.config.errorTitle': 'إعدادات الحجز غير متاحة',

    'admin.config.loadError': 'معرفناش نحمّل إعدادات الحجز. حاول مرة تانية.',

    'admin.config.saveError': 'معرفناش نحفظ إعدادات الحجز.',

    'admin.config.invalidId': 'رقم الفعالية غير صحيح.',

    'admin.config.eventNotFound': 'الفعالية غير موجودة أو مبقتش نشطة.',

    'admin.config.notSpecified': 'غير محدد',

    'admin.config.alreadyExists': 'إعدادات الحجز موجودة بالفعل. حمّل أحدث نسخة قبل التعديل.',

    'admin.config.notFound': 'إعدادات الحجز مبقتش موجودة.',

    'admin.config.uncertain':
      'معرفناش نتأكد من نتيجة الحفظ. حمّل إعدادات الحجز من جديد قبل المحاولة.',

    // ========================================
    // BOOKING SETUP
    // ========================================

    'admin.config.bookingSetup': 'طريقة الحجز',

    'admin.config.bookingSetupHint': 'اختار نموذج الحجز وطريقة التسعير.',

    'admin.config.bookingModel': 'نموذج الحجز',

    'admin.config.pricingType': 'نوع التسعير',

    // ========================================
    // BOOKING MODELS
    // ========================================

    'admin.config.model.BowlingGame': 'لعبة بولينج',

    'admin.config.model.Card': 'كارت',

    'admin.config.model.EventTicket': 'تذكرة فعالية',

    'admin.config.model.Reservation': 'حجز مسبق',

    'admin.config.model.Session': 'جلسة',

    'admin.config.model.TimeSlot': 'موعد محدد',

    'admin.config.model.Ticket': 'تذكرة',

    // ========================================
    // PRICING TYPES
    // ========================================

    'admin.config.pricing.ActivityPackages': 'باقات الأنشطة',

    'admin.config.pricing.CreditPackage': 'باقة رصيد',

    'admin.config.pricing.EntryPlusPerRide': 'دخول ودفع لكل لعبة',

    'admin.config.pricing.EntryPlusRidesBalance': 'دخول ورصيد للألعاب',

    'admin.config.pricing.FreeEntry': 'دخول مجاني',

    'admin.config.pricing.GeneralEntryTicket': 'تذكرة دخول عامة',

    'admin.config.pricing.PerActivityTicket': 'تذكرة لكل نشاط',

    'admin.config.pricing.PerPerson': 'لكل شخص',

    'admin.config.pricing.PerPersonPerGame': 'لكل شخص في كل لعبة',

    'admin.config.pricing.PerSession': 'لكل جلسة',

    'admin.config.pricing.SessionTicket': 'تذكرة جلسة',

    'admin.config.pricing.TieredDayTicket': 'تذكرة يوم بفئات سعرية',

    'admin.config.pricing.VisitorCategoryTicket': 'تذكرة حسب فئة الزائر',

    // ========================================
    // TIMING
    // ========================================

    'admin.config.timing': 'التوقيت',

    'admin.config.timingHint': 'حدد مدة الحجز والفاصل الزمني بين المواعيد.',

    'admin.config.durationMinutes': 'المدة بالدقائق',

    'admin.config.slotIntervalMinutes': 'الفاصل بين المواعيد بالدقائق',

    'admin.config.requiresTimeSlot': 'يتطلب اختيار موعد',

    'admin.config.requiresTimeSlotHint': 'فعّل الاختيار لو المستخدم لازم يحدد موعد معين للحجز.',

    // ========================================
    // PEOPLE LIMITS
    // ========================================

    'admin.config.peopleCapacity': 'عدد الأشخاص والسعة',

    'admin.config.peopleCapacityHint': 'حدود اختيارية لعدد الأشخاص في الحجز الواحد.',

    'admin.config.minPeople': 'الحد الأدنى للأشخاص',

    'admin.config.maxPeople': 'الحد الأقصى للأشخاص',

    'admin.config.peopleIncluded': 'عدد الأشخاص المشمولين',

    'admin.config.peopleRangeError': 'الحد الأقصى للأشخاص مينفعش يكون أقل من الحد الأدنى.',

    'admin.config.positiveInteger': 'أدخل عدد صحيح موجب لحقل {field} أو سيبه فاضي.',

    'admin.config.invalidOptions': 'اختار نموذج حجز ونوع تسعير صحيحين.',

    // ========================================
    // ADVANCED DETAILS
    // ========================================

    'admin.config.advanced': 'إعدادات متقدمة',

    'admin.config.advancedHint': 'بيانات JSON اختيارية لمواعيد العمل وتفاصيل الحجز الإضافية.',

    'admin.config.openingHours': 'مواعيد العمل JSON',

    'admin.config.openingHoursHint': 'حافظ على مفاتيح الأيام وصيغ الأوقات وقيمة closed بدون ترجمة.',

    'admin.config.invalidOpeningHours': 'مواعيد العمل لازم تكون بصيغة JSON صحيحة.',

    'admin.config.details': 'التفاصيل JSON',

    'admin.config.detailsHint':
      'استخدم الحقل ده لإعدادات الحجز الإضافية اللي مش موجودة في الحقول الأساسية.',

    'admin.config.invalidDetails': 'التفاصيل لازم تكون JSON Object صحيح.',

    'admin.config.detailsTranslations': 'ترجمات التفاصيل',

    'admin.config.detailsTranslationsHint':
      'ترجم النصوص المدعومة من غير ما تغير خصائص JSON التقنية.',

    'admin.config.incompleteDetails': 'كمّل الترجمات بالعربي والإنجليزي لحقول التفاصيل المدعومة.',

    'admin.config.invalidDetailsTranslation': 'راجع حقول ترجمة التفاصيل والحد الأقصى للحروف.',

    // ========================================
    // TRANSLATABLE JSON PATHS
    // ========================================

    'admin.config.details.ticketNote': 'ملاحظة التذكرة',

    'admin.config.details.note': 'ملاحظة',

    'admin.config.details.experienceLevel': 'مستوى الخبرة',

    'admin.config.details.timeNote': 'ملاحظة التوقيت',

    // ========================================
    // ADMIN GUIDE
    // ========================================

    'admin.config.guide.bookingModel': 'بيحدد الطريقة الأساسية لحجز الفعالية.',

    'admin.config.guide.pricingType': 'بيحدد طريقة حساب السعر حسب نموذج الحجز المختار.',

    'admin.config.guide.timeSlot':
      'فعّل الاختيار لما يكون مطلوب من المستخدم يحدد جلسة أو موعد قبل الحجز.',

    'admin.config.guide.duration': 'بتحدد مدة الحجز لو الحجز مرتبط بوقت معين.',

    'admin.config.guide.interval': 'بيحدد الفرق بين أوقات بداية المواعيد اللي بيتم إنشاؤها.',

    'admin.config.guide.openingHours':
      'بتحدد أوقات إنشاء المواعيد باستخدام مفاتيح الأيام وصيغ الأوقات المدعومة أو closed.',

    'admin.config.guide.minPeople': 'أقل عدد أشخاص مسموح بيه في الحجز الواحد.',

    'admin.config.guide.maxPeople':
      'أكبر عدد أشخاص مسموح بيه في الحجز الواحد، ومينفعش يكون أقل من الحد الأدنى.',

    'admin.config.guide.peopleIncluded':
      'عدد الأشخاص المشمولين في السعر الأساسي عند استخدام النوع المناسب من التسعير.',

    'admin.config.guide.createUpdate':
      'أول عملية حفظ بتنشيء إعدادات الحجز، وعمليات الحفظ التالية بتعدل الإعدادات الموجودة.',

    'admin.config.guide.recurrence':
      'التكرار ممكن ينشئ مواعيد مستقبلية تلقائيًا لما تكون الفعالية بتتطلب تحديد موعد.',

    'admin.config.guide.sessions': 'المواعيد بتمثل الأيام والأوقات الفعلية المتاحة للحجز.',

    'admin.config.guide.packages': 'ممكن ربط باقات التذاكر بمواعيد معينة حسب إعدادات الفعالية.',
  };
