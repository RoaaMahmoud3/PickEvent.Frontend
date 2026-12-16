export const dayPlannerManualEn = {
  // ========================================
  // FINAL REFINEMENT
  // ========================================

  'planner.demo.notice':
    'Academic demo: dates, availability and marked planning values are simulated. Verified driving destinations may be demo meeting points; routes do not confirm organiser operation or a real booking.',
  'planner.demo.duration': 'Simulated scheduled duration',
  'planner.manual.hiddenOutsideWindow':
    'Some activities or sessions are hidden because their fixed timings fall outside your planning hours. Adjust your planning hours to explore more options.',
  'planner.recovery.discarded':
    'Your saved plan has expired or is no longer valid. Start a new plan.',
  'planner.recovery.storageUnavailable':
    'Your plan could not be saved or restored on this device. It may be lost if you close or refresh this page.',
  'planner.recovery.journalUnavailable':
    'Basket safety storage is unavailable. Adding from the planner is disabled; review your basket before trying again.',
  'planner.recovery.uncertain':
    'A previous basket addition could not be confirmed. Review your basket; the planner will not automatically retry it.',

  // Manual planning
  'planner.manual.title': 'Make it your own',
  'planner.manual.description': 'Explore activities and build a schedule that suits your day.',
  'planner.manual.add': 'Add activity',
  'planner.manual.replace': 'Replace',
  'planner.manual.edit': 'Edit',
  'planner.manual.browse': 'Browse activities',
  'planner.manual.choose': 'Choose activity',
  'planner.manual.chooseSelection': 'Choose a session or package',
  'planner.manual.backToEvents': 'Back to activities',
  'planner.manual.replacing': 'Choose a replacement activity',
  'planner.manual.editing': 'Update the session, ticket package or activity timing.',
  'planner.manual.empty': 'No activities are available with these settings.',
  'planner.manual.loading': 'Loading available activities...',
  'planner.manual.save': 'Apply to plan',
  'planner.manual.saved': 'Your itinerary has been updated.',
  'planner.manual.rejected':
    'This activity could not be applied. Your previous itinerary has been preserved.',
  'planner.manual.invalidInput': 'Complete the required planning information before continuing.',
  'planner.manual.limitReached':
    'You have reached your activity limit. Remove or replace an activity first.',
  'planner.manual.locked': 'Unlock this activity before making changes.',

  // Eligibility
  'planner.manual.Ready': 'Available in demo',
  'planner.manual.RequiresInput': 'Needs details',
  'planner.manual.Unavailable': 'Unavailable',

  // Activity editor
  'planner.editor.title': 'Customize your activity',
  'planner.editor.autoQuantity': 'Calculated booking quantity',
  'planner.editor.officialDuration': 'Scheduled duration',
  'planner.editor.plannedVisitDuration': 'Estimated visit duration',
  'planner.editor.minutes': '{value} min',
  'planner.editor.preferredStart': 'Preferred start (optional)',
  'planner.editor.visitLength': 'Planned visit length (minutes, optional)',
  'planner.editor.visitLengthHint':
    'Leave blank for the suggested visit length. This is a planning preference, not an official duration.',
  'planner.editor.findTimes': 'Find suitable times',
  'planner.editor.checkingTimes': 'Checking the activity against your schedule...',
  'planner.editor.preferredUnavailable':
    'Your preferred time is not available. Choose one of the alternatives below.',
  'planner.editor.refreshRequired': 'Check your updated preferences before applying the activity.',
  'planner.editor.availableTimes': 'Suitable times',
  'planner.editor.checkedTimeNotice':
    'These times were checked against the resolved neighbouring activities. The full itinerary will be checked again when you apply.',
  'planner.editor.recommendedTime': 'Recommended',
  'planner.editor.noVerifiedTimes':
    'No verified timing is available with these details. Review the reason above or choose another activity.',
  'planner.editor.activityTotal': 'Activity total',
  'planner.editor.session': 'Session',
  'planner.editor.package': 'Ticket package',
  'planner.editor.standardTicket': 'Standard ticket',
  'planner.editor.unitPrice': 'Price per booking unit',
  'planner.editor.quantity': 'Booking quantity',
  'planner.editor.suggestedQuantity': 'Suggested quantity: {value}',
  'planner.editor.availableQuantity': 'Demo availability: {value}',
  'planner.editor.start': 'Planned start time',
  'planner.editor.end': 'Planned end time',
  'planner.editor.duration': 'Expected duration',
  'planner.editor.knownDuration': 'Known duration: {value} min',
  'planner.editor.allowedWindows': 'Available visit windows',
  'planner.editor.fixedStart': 'This activity has a fixed start time.',
  'planner.editor.confirmations': 'Required planning details',
  'planner.editor.groupCoverage': 'I confirm that the selected booking units cover my group.',
  'planner.editor.peoplePerUnit': 'People covered by one booking unit',
  'planner.editor.groupCoverageHint':
    'Enter the coverage per booking unit according to the activity provider.',
  'planner.editor.visitorCategory':
    'I confirm that the selected visitor category applies to the whole group.',
  'planner.editor.openingHours':
    'I have checked the opening hours and any special visit restrictions.',
  'planner.editor.openingStart': 'Confirmed opening time',
  'planner.editor.openingEnd': 'Confirmed closing time',
  'planner.editor.estimatedDuration': 'I confirm the estimated duration of this activity.',
  'planner.editor.restrictions':
    'I confirm that everyone in the group meets the applicable restrictions.',
  'planner.editor.confirmationNotice':
    'Your confirmations do not represent independent verification by PickEvent.',

  // Age requirements
  'planner.age.title': 'Age requirement',
  'planner.age.minimum': 'Minimum age: {age} years',
  'planner.age.badge': '{age}+',
  'planner.age.requirement': 'All participants must be at least {age} years old.',
  'planner.age.confirmation':
    'I confirm that all participants are at least {age} years old and accept responsibility for meeting this requirement.',
  'planner.age.required':
    'Review and confirm the minimum age requirement of {age} years before booking.',
  'planner.age.confirmed': 'Age requirement acknowledged',
  'planner.age.editHint':
    'Confirm the age requirement directly on this activity card before booking.',
  'planner.age.lockedHint': 'You can confirm the age requirement without unlocking this activity.',
  'planner.age.notice':
    'The activity provider may check participants’ ages and refuse admission if the requirement is not met.',
} as const;

export const dayPlannerManualAr: Record<keyof typeof dayPlannerManualEn, string> = {
  // ========================================
  // FINAL REFINEMENT
  // ========================================

  'planner.demo.notice':
    'عرض جامعي تجريبي: المواعيد والإتاحة وقيم التخطيط المميزة للمحاكاة. بعض نقاط الوصول المتحقق منها للسيارة نقاط لقاء تجريبية، والتحقق من المسار لا يؤكد تشغيل المنظم أو وجود حجز فعلي.',
  'planner.demo.duration': 'مدة مجدولة للعرض التجريبي',
  'planner.manual.hiddenOutsideWindow':
    'تم إخفاء بعض الأنشطة أو الجلسات لأن مواعيدها الثابتة خارج ساعات التخطيط. عدّل ساعات التخطيط لعرض خيارات إضافية.',
  'planner.recovery.discarded': 'الخطة المحفوظة انتهى موعدها أو لم تعد صالحة. ابدأ خطة جديدة.',
  'planner.recovery.storageUnavailable':
    'معرفناش نحفظ أو نسترجع خطتك على الجهاز ده. ممكن تضيع لو قفلت الصفحة أو أعدت تحميلها.',
  'planner.recovery.journalUnavailable':
    'تخزين بيانات حماية السلة غير متاح. الإضافة من المخطط متوقفة؛ راجع سلتك قبل المحاولة مرة أخرى.',
  'planner.recovery.uncertain':
    'في إضافة سابقة للسلة لم يتم التأكد منها. راجع سلتك؛ المخطط مش هيكرر الإضافة تلقائيًا.',

  // Manual planning
  'planner.manual.title': 'رتّب يومك على مزاجك',
  'planner.manual.description': 'اكتشف الأنشطة ورتّب جدول يناسب يومك.',
  'planner.manual.add': 'إضافة نشاط',
  'planner.manual.replace': 'استبدال',
  'planner.manual.edit': 'تعديل',
  'planner.manual.browse': 'تصفح الأنشطة',
  'planner.manual.choose': 'اختيار النشاط',
  'planner.manual.chooseSelection': 'اختار الموعد أو باقة التذاكر',
  'planner.manual.backToEvents': 'الرجوع للأنشطة',
  'planner.manual.replacing': 'اختار نشاط بديل',
  'planner.manual.editing': 'عدّل الموعد أو باقة التذاكر أو توقيت النشاط.',
  'planner.manual.empty': 'مفيش أنشطة متاحة بالإعدادات دي.',
  'planner.manual.loading': 'جاري تحميل الأنشطة المتاحة...',
  'planner.manual.save': 'اعتماد النشاط في الخطة',
  'planner.manual.saved': 'تم تحديث جدول يومك.',
  'planner.manual.rejected': 'معرفناش نعتمد النشاط ده. احتفظنا بجدولك السابق.',
  'planner.manual.invalidInput': 'كمّل بيانات التخطيط المطلوبة الأول.',
  'planner.manual.limitReached': 'وصلت للحد الأقصى للأنشطة. احذف نشاط أو استبدله الأول.',
  'planner.manual.locked': 'الغي تثبيت النشاط قبل تعديله.',

  // Eligibility
  'planner.manual.Ready': 'متاح في العرض التجريبي',
  'planner.manual.RequiresInput': 'محتاج تفاصيل',
  'planner.manual.Unavailable': 'غير متاح',

  // Activity editor
  'planner.editor.title': 'ظبط تفاصيل نشاطك',
  'planner.editor.autoQuantity': 'كمية الحجز المحسوبة تلقائيًا',
  'planner.editor.officialDuration': 'المدة المجدولة للنشاط',
  'planner.editor.plannedVisitDuration': 'مدة الزيارة التقديرية',
  'planner.editor.minutes': '{value} دقيقة',
  'planner.editor.preferredStart': 'وقت البداية المفضل (اختياري)',
  'planner.editor.visitLength': 'مدة الزيارة اللي تناسبك بالدقائق (اختياري)',
  'planner.editor.visitLengthHint':
    'سيب الخانة فاضية علشان نستخدم المدة المقترحة. دي مدة للزيارة في خطتك، مش مدة رسمية للنشاط.',
  'planner.editor.findTimes': 'اعرض المواعيد المناسبة',
  'planner.editor.checkingTimes': 'جاري التحقق من مناسبة النشاط لجدولك...',
  'planner.editor.preferredUnavailable': 'الوقت المفضل مش متاح. اختار واحد من المواعيد البديلة.',
  'planner.editor.refreshRequired': 'راجع المواعيد بعد تعديل تفضيلاتك قبل إضافة النشاط.',
  'planner.editor.availableTimes': 'المواعيد المناسبة',
  'planner.editor.checkedTimeNotice':
    'اتحققنا من مناسبة المواعيد للأنشطة اللي قبلها وبعدها وبياناتها مكتملة. هنراجع الجدول كامل مرة تانية عند الاعتماد.',
  'planner.editor.recommendedTime': 'المقترح',
  'planner.editor.noVerifiedTimes':
    'مفيش موعد متحقق منه بالتفاصيل دي. راجع السبب أو اختار نشاط تاني.',
  'planner.editor.activityTotal': 'إجمالي النشاط',
  'planner.editor.session': 'الموعد',
  'planner.editor.package': 'باقة التذاكر',
  'planner.editor.standardTicket': 'تذكرة عادية',
  'planner.editor.unitPrice': 'سعر وحدة الحجز',
  'planner.editor.quantity': 'كمية الحجز',
  'planner.editor.suggestedQuantity': 'الكمية المقترحة: {value}',
  'planner.editor.availableQuantity': 'الكمية المتاحة تجريبيًا: {value}',
  'planner.editor.start': 'وقت بداية النشاط',
  'planner.editor.end': 'وقت نهاية النشاط',
  'planner.editor.duration': 'المدة المتوقعة',
  'planner.editor.knownDuration': 'المدة المعروفة: {value} دقيقة',
  'planner.editor.allowedWindows': 'فترات الزيارة المتاحة',
  'planner.editor.fixedStart': 'النشاط ده له وقت بداية ثابت.',
  'planner.editor.confirmations': 'بيانات التخطيط المطلوبة',
  'planner.editor.groupCoverage': 'بأكد إن وحدات الحجز المختارة بتغطي كل أفراد المجموعة.',
  'planner.editor.peoplePerUnit': 'عدد الأشخاص لكل وحدة حجز',
  'planner.editor.groupCoverageHint':
    'ادخل عدد الأشخاص اللي بتغطيهم وحدة الحجز حسب معلومات مقدم النشاط.',
  'planner.editor.visitorCategory': 'بأكد إن فئة الزوار المختارة مناسبة لكل أفراد المجموعة.',
  'planner.editor.openingHours': 'راجعت مواعيد العمل وأي شروط خاصة بالزيارة.',
  'planner.editor.openingStart': 'وقت الفتح بعد التأكد',
  'planner.editor.openingEnd': 'وقت الإغلاق بعد التأكد',
  'planner.editor.estimatedDuration': 'بأكد المدة التقديرية للنشاط.',
  'planner.editor.restrictions': 'بأكد إن كل أفراد المجموعة مستوفين الشروط المطلوبة.',
  'planner.editor.confirmationNotice':
    'التأكيدات اللي بتقدمها مش معناها إن PickEvent تحقق منها بشكل مستقل.',

  // Age requirements
  'planner.age.title': 'شرط السن',
  'planner.age.minimum': 'الحد الأدنى للسن: {age} سنة',
  'planner.age.badge': '{age}+',
  'planner.age.requirement': 'يشترط ألا يقل عمر أي من المشاركين عن {age} سنة.',
  'planner.age.confirmation':
    'أقر بأن عمر جميع المشاركين لا يقل عن {age} سنة، وأتحمل مسؤولية الالتزام بالشرط.',
  'planner.age.required': 'راجع وأكد الحد الأدنى للسن، وهو {age} سنة، قبل الحجز.',
  'planner.age.confirmed': 'تم الإقرار بشرط السن',
  'planner.age.editHint': 'أكد شرط السن مباشرة من بطاقة النشاط قبل الحجز.',
  'planner.age.lockedHint': 'تقدر تأكد شرط السن بدون إلغاء تثبيت النشاط.',
  'planner.age.notice':
    'يحق لمقدم النشاط التحقق من أعمار المشاركين ورفض الدخول في حالة عدم استيفاء الشرط.',
};
