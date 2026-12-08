export const adminRecurrenceEn = {
  // ========================================
  // PAGE
  // ========================================

  'admin.recurrence.schedule': 'Event schedule',
  'admin.recurrence.title': 'Event Recurrence',
  'admin.recurrence.subtitle': 'Configure how and when this event repeats.',

  'admin.recurrence.guide': 'Event Recurrence Guide',
  'admin.recurrence.create': 'Create recurrence',
  'admin.recurrence.update': 'Update recurrence',
  'admin.recurrence.errorTitle': 'Recurrence unavailable',

  // ========================================
  // RECURRENCE RULE
  // ========================================

  'admin.recurrence.rule': 'Recurrence rule',
  'admin.recurrence.ruleHint': 'Choose how often this event repeats.',
  'admin.recurrence.frequency': 'Frequency',
  'admin.recurrence.frequency.Daily': 'Daily',
  'admin.recurrence.frequency.Weekly': 'Weekly',
  'admin.recurrence.frequency.Monthly': 'Monthly',

  'admin.recurrence.repeatEvery': 'Repeat every',
  'admin.recurrence.intervalHint': 'The current system supports intervals of 1 or 2.',

  'admin.recurrence.interval.Daily.1': 'Every day',
  'admin.recurrence.interval.Daily.2': 'Every 2 days',
  'admin.recurrence.interval.Weekly.1': 'Every week',
  'admin.recurrence.interval.Weekly.2': 'Every 2 weeks',
  'admin.recurrence.interval.Monthly.1': 'Every month',
  'admin.recurrence.interval.Monthly.2': 'Every 2 months',

  'admin.recurrence.dayOfWeek': 'Day of week',
  'admin.recurrence.selectDay': 'Select a day',

  'admin.recurrence.day.Sunday': 'Sunday',
  'admin.recurrence.day.Monday': 'Monday',
  'admin.recurrence.day.Tuesday': 'Tuesday',
  'admin.recurrence.day.Wednesday': 'Wednesday',
  'admin.recurrence.day.Thursday': 'Thursday',
  'admin.recurrence.day.Friday': 'Friday',
  'admin.recurrence.day.Saturday': 'Saturday',

  'admin.recurrence.dayOfMonth': 'Day of month',
  'admin.recurrence.monthlyHint': 'Months without the selected day are skipped.',

  // ========================================
  // DATE AND TIME
  // ========================================

  'admin.recurrence.dateTime': 'Date & time',
  'admin.recurrence.dateTimeHint': 'Set when recurrence starts and its optional time window.',

  'admin.recurrence.startDate': 'Start date',
  'admin.recurrence.startTime': 'Start time',
  'admin.recurrence.endTime': 'End time',
  'admin.recurrence.timeZone': 'All dates and times use Cairo local time.',

  'admin.recurrence.timePair': 'Enter both start and end time, or leave both empty.',

  'admin.recurrence.overnightHint':
    'An end time earlier than the start time belongs to the following day.',

  'admin.recurrence.fallbackHint':
    'Opening hours take priority. These times are used when no opening-hours entry exists for the selected day.',

  // ========================================
  // SESSION GENERATION
  // ========================================

  'admin.recurrence.generation': 'Session generation',
  'admin.recurrence.generationHint': 'Control how far ahead recurring sessions are generated.',

  'admin.recurrence.monthsAhead': 'Generate months ahead',

  'admin.recurrence.generatedSessions': 'Generated sessions',
  'admin.recurrence.extend': 'Extend sessions',
  'admin.recurrence.extending': 'Extending...',
  'admin.recurrence.extended': 'Sessions extension completed successfully.',

  'admin.recurrence.extendHint':
    'Generate missing future sessions using the saved recurrence rule.',

  'admin.recurrence.noTimeSlot':
    'Extend sessions is unavailable because this event does not use time-slot sessions.',

  'admin.recurrence.noConfiguration':
    'Create the booking configuration before creating, updating or reactivating the recurrence.',

  'admin.recurrence.openConfiguration': 'Open booking configuration',

  // ========================================
  // STATUS
  // ========================================

  'admin.recurrence.status': 'Recurrence status',
  'admin.recurrence.statusHint': 'Manage the existing recurrence rule and its generated sessions.',

  'admin.recurrence.active': 'Active',
  'admin.recurrence.inactive': 'Inactive',

  'admin.recurrence.inactiveHint': 'Reactivate this recurrence before editing its schedule.',

  'admin.recurrence.deactivate': 'Deactivate recurrence',
  'admin.recurrence.deactivating': 'Deactivating...',
  'admin.recurrence.deactivated': 'Recurrence deactivated successfully.',

  'admin.recurrence.reactivate': 'Reactivate recurrence',
  'admin.recurrence.reactivating': 'Reactivating...',
  'admin.recurrence.reactivated': 'Recurrence reactivated successfully.',

  'admin.recurrence.confirmDeactivate':
    'Deactivating this rule archives its active generated sessions from today onward. Continue?',

  'admin.recurrence.confirmReactivate':
    'Reactivate this rule and synchronize its generated sessions with the saved schedule?',

  'admin.recurrence.unsavedChanges':
    'Save or discard your schedule changes before changing status or extending sessions.',

  'admin.recurrence.discard': 'Discard changes',
  'admin.recurrence.reload': 'Reload latest schedule and discard changes',

  // ========================================
  // VALIDATION AND ERRORS
  // ========================================

  'admin.recurrence.invalidId': 'Invalid event ID.',
  'admin.recurrence.invalidRule': 'Select a valid recurrence frequency and interval.',

  'admin.recurrence.dayRequired': 'Select a valid day of the week.',
  'admin.recurrence.monthDayRequired': 'Enter a whole number between 1 and 31.',

  'admin.recurrence.invalidDate': 'Enter a valid start date.',
  'admin.recurrence.invalidTime': 'Enter a valid time.',
  'admin.recurrence.equalTime': 'Start time and end time cannot be equal.',
  'admin.recurrence.invalidMonths': 'Enter a positive whole number of months.',

  'admin.recurrence.invalidFields': 'Review the required fields and entered values.',

  'admin.recurrence.loadError': 'Could not load recurrence information. Please try again.',

  'admin.recurrence.saveError': 'Could not save the recurrence.',
  'admin.recurrence.statusError': 'Could not change recurrence status.',
  'admin.recurrence.extendError': 'Could not extend sessions.',

  'admin.recurrence.created': 'Recurrence created successfully.',
  'admin.recurrence.updated': 'Recurrence updated successfully.',

  'admin.recurrence.eventNotFound': 'The event was not found or is no longer active.',

  'admin.recurrence.notFound': 'The recurrence rule no longer exists.',

  'admin.recurrence.alreadyExists': 'A recurrence rule already exists. Reload the latest schedule.',

  'admin.recurrence.manualSessions':
    'This event has manual sessions and cannot also use recurrence.',

  'admin.recurrence.statusConflict': 'The recurrence status has changed. Reload before continuing.',

  'admin.recurrence.generationFailed':
    'Session generation failed. Review the booking configuration, opening hours, duration, slot interval and fallback times.',

  'admin.recurrence.uncertain':
    'The operation result could not be confirmed. Reload the latest schedule before continuing.',

  // ========================================
  // GUIDE
  // ========================================

  'admin.recurrence.guide.frequency': 'Choose daily, weekly or monthly recurrence.',

  'admin.recurrence.guide.interval':
    'The interval controls how often the rule repeats. For example, every two weeks.',

  'admin.recurrence.guide.weekday': 'Weekly recurrence requires a selected day of the week.',

  'admin.recurrence.guide.monthDay':
    'Monthly recurrence uses the selected calendar day and skips months where that day does not exist.',

  'admin.recurrence.guide.startDate': 'Sets the starting date of the recurrence pattern.',

  'admin.recurrence.guide.time':
    'Provide both times or neither. An overnight time window is supported.',

  'admin.recurrence.guide.months':
    'Controls the number of months included in the generation window.',

  'admin.recurrence.guide.generated':
    'Sessions created by recurrence are managed by the recurrence rule and are read-only on the Sessions page.',

  'admin.recurrence.guide.extend':
    'Creates missing future time-slot sessions using the saved recurrence rule.',

  'admin.recurrence.guide.deactivate':
    'Deactivates the rule and archives its active generated sessions from today onward.',

  'admin.recurrence.guide.reactivate':
    'Reactivates the saved rule and synchronizes its generated sessions.',

  'admin.recurrence.guide.update':
    'Updating an active rule can change the future generated schedule.',

  'admin.recurrence.guide.configuration':
    'A booking configuration is required. Time-slot generation also requires valid duration, slot interval and opening hours or fallback times.',
} as const;

export const adminRecurrenceAr: Record<keyof typeof adminRecurrenceEn, string> = {
  // ========================================
  // PAGE
  // ========================================

  'admin.recurrence.schedule': 'جدول الفعالية',
  'admin.recurrence.title': 'تكرار الفعالية',
  'admin.recurrence.subtitle': 'حدد طريقة ومواعيد تكرار الفعالية.',

  'admin.recurrence.guide': 'دليل تكرار الفعالية',
  'admin.recurrence.create': 'إنشاء التكرار',
  'admin.recurrence.update': 'تحديث التكرار',
  'admin.recurrence.errorTitle': 'إعدادات التكرار غير متاحة',

  // ========================================
  // RECURRENCE RULE
  // ========================================

  'admin.recurrence.rule': 'قاعدة التكرار',
  'admin.recurrence.ruleHint': 'حدد معدل تكرار الفعالية.',
  'admin.recurrence.frequency': 'معدل التكرار',
  'admin.recurrence.frequency.Daily': 'يومي',
  'admin.recurrence.frequency.Weekly': 'أسبوعي',
  'admin.recurrence.frequency.Monthly': 'شهري',

  'admin.recurrence.repeatEvery': 'التكرار كل',
  'admin.recurrence.intervalHint': 'النظام الحالي بيدعم التكرار بفاصل واحد أو اتنين فقط.',

  'admin.recurrence.interval.Daily.1': 'كل يوم',
  'admin.recurrence.interval.Daily.2': 'كل يومين',
  'admin.recurrence.interval.Weekly.1': 'كل أسبوع',
  'admin.recurrence.interval.Weekly.2': 'كل أسبوعين',
  'admin.recurrence.interval.Monthly.1': 'كل شهر',
  'admin.recurrence.interval.Monthly.2': 'كل شهرين',

  'admin.recurrence.dayOfWeek': 'يوم الأسبوع',
  'admin.recurrence.selectDay': 'اختار يوم',

  'admin.recurrence.day.Sunday': 'الأحد',
  'admin.recurrence.day.Monday': 'الاثنين',
  'admin.recurrence.day.Tuesday': 'الثلاثاء',
  'admin.recurrence.day.Wednesday': 'الأربعاء',
  'admin.recurrence.day.Thursday': 'الخميس',
  'admin.recurrence.day.Friday': 'الجمعة',
  'admin.recurrence.day.Saturday': 'السبت',

  'admin.recurrence.dayOfMonth': 'يوم الشهر',
  'admin.recurrence.monthlyHint': 'الشهور اللي اليوم المحدد مش موجود فيها هيتم تخطيها.',

  // ========================================
  // DATE AND TIME
  // ========================================

  'admin.recurrence.dateTime': 'التاريخ والوقت',
  'admin.recurrence.dateTimeHint': 'حدد تاريخ بداية التكرار والفترة الزمنية الاختيارية.',

  'admin.recurrence.startDate': 'تاريخ البداية',
  'admin.recurrence.startTime': 'وقت البداية',
  'admin.recurrence.endTime': 'وقت النهاية',
  'admin.recurrence.timeZone': 'كل التواريخ والأوقات بتوقيت القاهرة المحلي.',

  'admin.recurrence.timePair': 'أدخل وقت البداية والنهاية مع بعض أو سيب الاتنين فاضيين.',

  'admin.recurrence.overnightHint':
    'لو وقت النهاية قبل وقت البداية، النهاية بتكون في اليوم التالي.',

  'admin.recurrence.fallbackHint':
    'مواعيد العمل ليها الأولوية. الأوقات دي بتستخدم لو اليوم المحدد ملوش إعداد في مواعيد العمل.',

  // ========================================
  // SESSION GENERATION
  // ========================================

  'admin.recurrence.generation': 'إنشاء المواعيد',
  'admin.recurrence.generationHint': 'حدد الفترة المستقبلية لإنشاء المواعيد المتكررة.',

  'admin.recurrence.monthsAhead': 'عدد الشهور المستقبلية',

  'admin.recurrence.generatedSessions': 'المواعيد المنشأة تلقائيًا',
  'admin.recurrence.extend': 'تمديد المواعيد',
  'admin.recurrence.extending': 'جاري التمديد...',
  'admin.recurrence.extended': 'تم تنفيذ تمديد المواعيد بنجاح.',

  'admin.recurrence.extendHint':
    'أنشئ المواعيد المستقبلية الناقصة باستخدام قاعدة التكرار المحفوظة.',

  'admin.recurrence.noTimeSlot':
    'تمديد المواعيد مش متاح لأن الفعالية مش بتستخدم مواعيد زمنية محددة.',

  'admin.recurrence.noConfiguration':
    'أنشئ إعدادات الحجز قبل إنشاء التكرار أو تعديله أو إعادة تفعيله.',

  'admin.recurrence.openConfiguration': 'فتح إعدادات الحجز',

  // ========================================
  // STATUS
  // ========================================

  'admin.recurrence.status': 'حالة التكرار',
  'admin.recurrence.statusHint': 'إدارة قاعدة التكرار الحالية والمواعيد المنشأة منها.',

  'admin.recurrence.active': 'نشط',
  'admin.recurrence.inactive': 'غير نشط',

  'admin.recurrence.inactiveHint': 'أعد تفعيل التكرار قبل تعديل الجدول.',

  'admin.recurrence.deactivate': 'إيقاف التكرار',
  'admin.recurrence.deactivating': 'جاري الإيقاف...',
  'admin.recurrence.deactivated': 'تم إيقاف التكرار بنجاح.',

  'admin.recurrence.reactivate': 'إعادة تفعيل التكرار',
  'admin.recurrence.reactivating': 'جاري إعادة التفعيل...',
  'admin.recurrence.reactivated': 'تمت إعادة تفعيل التكرار بنجاح.',

  'admin.recurrence.confirmDeactivate':
    'إيقاف التكرار هيؤدي لأرشفة مواعيده التلقائية النشطة من بداية النهارده. هل تريد المتابعة؟',

  'admin.recurrence.confirmReactivate':
    'هل تريد إعادة تفعيل التكرار ومزامنة المواعيد التلقائية مع الجدول المحفوظ؟',

  'admin.recurrence.unsavedChanges':
    'احفظ تعديلات الجدول أو تجاهلها قبل تغيير الحالة أو تمديد المواعيد.',

  'admin.recurrence.discard': 'تجاهل التعديلات',
  'admin.recurrence.reload': 'تحميل أحدث جدول وتجاهل التعديلات',

  // ========================================
  // VALIDATION AND ERRORS
  // ========================================

  'admin.recurrence.invalidId': 'رقم الفعالية غير صحيح.',
  'admin.recurrence.invalidRule': 'اختار معدل وفاصل تكرار صحيحين.',

  'admin.recurrence.dayRequired': 'اختار يوم صحيح من أيام الأسبوع.',
  'admin.recurrence.monthDayRequired': 'أدخل عدد صحيح من ١ إلى ٣١.',

  'admin.recurrence.invalidDate': 'أدخل تاريخ بداية صحيح.',
  'admin.recurrence.invalidTime': 'أدخل وقت صحيح.',
  'admin.recurrence.equalTime': 'وقت البداية والنهاية مينفعش يكونوا متساويين.',
  'admin.recurrence.invalidMonths': 'أدخل عدد صحيح موجب من الشهور.',

  'admin.recurrence.invalidFields': 'راجع الحقول المطلوبة والقيم اللي أدخلتها.',

  'admin.recurrence.loadError': 'معرفناش نحمّل إعدادات التكرار. حاول مرة تانية.',

  'admin.recurrence.saveError': 'معرفناش نحفظ إعدادات التكرار.',
  'admin.recurrence.statusError': 'معرفناش نغير حالة التكرار.',
  'admin.recurrence.extendError': 'معرفناش نمدد المواعيد.',

  'admin.recurrence.created': 'تم إنشاء التكرار بنجاح.',
  'admin.recurrence.updated': 'تم تحديث التكرار بنجاح.',

  'admin.recurrence.eventNotFound': 'الفعالية غير موجودة أو مبقتش نشطة.',

  'admin.recurrence.notFound': 'قاعدة التكرار مبقتش موجودة.',

  'admin.recurrence.alreadyExists': 'قاعدة التكرار موجودة بالفعل. حمّل أحدث جدول.',

  'admin.recurrence.manualSessions':
    'الفعالية فيها مواعيد يدوية، ومينفعش تستخدم التكرار في نفس الوقت.',

  'admin.recurrence.statusConflict': 'حالة التكرار اتغيرت. حمّل أحدث جدول قبل المتابعة.',

  'admin.recurrence.generationFailed':
    'فشل إنشاء المواعيد. راجع إعدادات الحجز ومواعيد العمل والمدة والفاصل الزمني والأوقات البديلة.',

  'admin.recurrence.uncertain': 'معرفناش نتأكد من نتيجة العملية. حمّل أحدث جدول قبل المتابعة.',

  // ========================================
  // GUIDE
  // ========================================

  'admin.recurrence.guide.frequency': 'اختار التكرار اليومي أو الأسبوعي أو الشهري.',

  'admin.recurrence.guide.interval': 'الفاصل بيحدد معدل التكرار، زي التكرار كل أسبوعين.',

  'admin.recurrence.guide.weekday': 'التكرار الأسبوعي بيتطلب اختيار يوم من أيام الأسبوع.',

  'admin.recurrence.guide.monthDay':
    'التكرار الشهري بيستخدم يوم الشهر المحدد وبيتخطى الشهور اللي اليوم ده مش موجود فيها.',

  'admin.recurrence.guide.startDate': 'بيحدد تاريخ بداية نمط التكرار.',

  'admin.recurrence.guide.time':
    'أدخل الوقتين مع بعض أو سيبهم فاضيين. المواعيد الممتدة لليوم التالي مدعومة.',

  'admin.recurrence.guide.months': 'بيحدد عدد الشهور اللي بتدخل ضمن فترة إنشاء المواعيد.',

  'admin.recurrence.guide.generated':
    'المواعيد المنشأة تلقائيًا بتتدار من قاعدة التكرار، ومينفعش تعديلها مباشرة من صفحة المواعيد.',

  'admin.recurrence.guide.extend':
    'بينشئ المواعيد المستقبلية الناقصة باستخدام قاعدة التكرار المحفوظة.',

  'admin.recurrence.guide.deactivate':
    'بيوقف التكرار ويأرشف المواعيد التلقائية النشطة من بداية النهارده.',

  'admin.recurrence.guide.reactivate':
    'بيعيد تفعيل القاعدة المحفوظة ويزامن المواعيد التلقائية الخاصة بيها.',

  'admin.recurrence.guide.update': 'تعديل قاعدة تكرار نشطة ممكن يغير جدول المواعيد المستقبلية.',

  'admin.recurrence.guide.configuration':
    'إعدادات الحجز لازم تكون موجودة. إنشاء المواعيد الزمنية بيتطلب كمان مدة وفاصل زمني ومواعيد عمل أو أوقات بديلة صحيحة.',
};
