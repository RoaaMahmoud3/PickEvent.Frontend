export const dayPlannerManualEn = {
  // Manual planning
  'planner.manual.title': 'Make it your own',
  'planner.manual.description': 'Discover activities and customize your schedule.',
  'planner.manual.add': 'Add activity',
  'planner.manual.replace': 'Replace activity',
  'planner.manual.edit': 'Edit activity',
  'planner.manual.browse': 'Browse activities',
  'planner.manual.choose': 'Choose activity',
  'planner.manual.chooseSelection': 'Choose a session or package',
  'planner.manual.backToEvents': 'Back to activities',
  'planner.manual.replacing': 'Choose a replacement activity',
  'planner.manual.editing': 'Choose a new session or package, or edit the current selection.',
  'planner.manual.empty': 'No activities are available with these settings.',
  'planner.manual.loading': 'Loading available activities...',
  'planner.manual.save': 'Apply activity',
  'planner.manual.saved': 'Your activity has been updated.',
  'planner.manual.rejected':
    'This selection could not be applied. Your previous plan has been preserved.',
  'planner.manual.invalidInput': 'Complete the required activity information before continuing.',
  'planner.manual.limitReached':
    'You have reached your activity limit. Remove or replace an activity first.',
  'planner.manual.locked': 'Unlock this activity before making changes.',

  // Eligibility
  'planner.manual.Ready': 'Available',
  'planner.manual.RequiresInput': 'Needs confirmation',
  'planner.manual.Unavailable': 'Unavailable',

  // Activity editor
  'planner.editor.title': 'Customize your activity',
  'planner.editor.session': 'Session',
  'planner.editor.package': 'Ticket package',
  'planner.editor.standardTicket': 'Standard ticket',
  'planner.editor.unitPrice': 'Price per booking unit',
  'planner.editor.quantity': 'Booking quantity',
  'planner.editor.suggestedQuantity': 'Suggested quantity: {value}',
  'planner.editor.availableQuantity': 'Available quantity: {value}',
  'planner.editor.start': 'Planned start time',
  'planner.editor.end': 'Planned end time',
  'planner.editor.duration': 'Expected duration',
  'planner.editor.knownDuration': 'Known duration: {value} min',
  'planner.editor.allowedWindows': 'Available visit windows',
  'planner.editor.fixedStart': 'This activity has a fixed start time.',
  'planner.editor.confirmations': 'Required confirmations',
  'planner.editor.groupCoverage': 'I confirm that the selected booking units cover my group.',
  'planner.editor.peoplePerUnit': 'People covered by one booking unit',
  'planner.editor.groupCoverageHint':
    'Enter the actual coverage of the booking unit according to the provider information.',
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

  // Age restrictions
  'planner.age.title': 'Age restriction',
  'planner.age.minimum': 'Minimum age: {age} years',
  'planner.age.badge': '{age}+',
  'planner.age.requirement':
    'All participants must be at least {age} years old to attend this activity.',
  'planner.age.confirmation':
    'I confirm that all participants are at least {age} years old and that I am responsible for ensuring compliance with this age restriction.',
  'planner.age.required':
    'Confirm that all participants meet the minimum age requirement of {age} years.',
  'planner.age.confirmed': 'Age requirement acknowledged',
  'planner.age.editHint':
    'Edit this activity to confirm the age requirement before adding it to your basket.',
  'planner.age.lockedHint': 'Unlock and edit this activity to confirm the age requirement.',
  'planner.age.notice':
    'The activity provider may verify participants’ ages and refuse admission if the requirements are not met.',
} as const;

export const dayPlannerManualAr: Record<keyof typeof dayPlannerManualEn, string> = {
  // Manual planning
  'planner.manual.title': 'رتّب يومك على مزاجك',
  'planner.manual.description': 'اكتشف الأنشطة وعدّل جدولك بالطريقة اللي تناسبك.',
  'planner.manual.add': 'إضافة نشاط',
  'planner.manual.replace': 'استبدال النشاط',
  'planner.manual.edit': 'تعديل النشاط',
  'planner.manual.browse': 'تصفح الأنشطة',
  'planner.manual.choose': 'اختيار النشاط',
  'planner.manual.chooseSelection': 'اختار الموعد أو باقة التذاكر',
  'planner.manual.backToEvents': 'الرجوع للأنشطة',
  'planner.manual.replacing': 'اختار نشاط بديل',
  'planner.manual.editing': 'اختار موعد أو باقة جديدة، أو عدّل اختيارك الحالي.',
  'planner.manual.empty': 'مفيش أنشطة متاحة بالإعدادات دي.',
  'planner.manual.loading': 'جاري تحميل الأنشطة المتاحة...',
  'planner.manual.save': 'اعتماد النشاط',
  'planner.manual.saved': 'تم تحديث النشاط في خطتك.',
  'planner.manual.rejected': 'معرفناش نعتمد الاختيار ده. احتفظنا بخطتك السابقة.',
  'planner.manual.invalidInput': 'كمّل بيانات النشاط المطلوبة الأول.',
  'planner.manual.limitReached': 'وصلت للحد الأقصى للأنشطة. احذف نشاط أو استبدله الأول.',
  'planner.manual.locked': 'الغي تثبيت النشاط قبل تعديله.',

  // Eligibility
  'planner.manual.Ready': 'متاح',
  'planner.manual.RequiresInput': 'محتاج تأكيد',
  'planner.manual.Unavailable': 'غير متاح',

  // Activity editor
  'planner.editor.title': 'ظبط تفاصيل نشاطك',
  'planner.editor.session': 'الموعد',
  'planner.editor.package': 'باقة التذاكر',
  'planner.editor.standardTicket': 'تذكرة عادية',
  'planner.editor.unitPrice': 'سعر وحدة الحجز',
  'planner.editor.quantity': 'كمية الحجز',
  'planner.editor.suggestedQuantity': 'الكمية المقترحة: {value}',
  'planner.editor.availableQuantity': 'الكمية المتاحة: {value}',
  'planner.editor.start': 'وقت بداية النشاط',
  'planner.editor.end': 'وقت نهاية النشاط',
  'planner.editor.duration': 'المدة المتوقعة',
  'planner.editor.knownDuration': 'المدة المعروفة: {value} دقيقة',
  'planner.editor.allowedWindows': 'فترات الزيارة المتاحة',
  'planner.editor.fixedStart': 'النشاط ده له وقت بداية ثابت.',
  'planner.editor.confirmations': 'التأكيدات المطلوبة',
  'planner.editor.groupCoverage': 'بأكد إن وحدات الحجز المختارة بتغطي كل أفراد المجموعة.',
  'planner.editor.peoplePerUnit': 'عدد الأشخاص لكل وحدة حجز',
  'planner.editor.groupCoverageHint':
    'ادخل عدد الأشخاص اللي بتغطيهم وحدة الحجز حسب معلومات مقدم الخدمة.',
  'planner.editor.visitorCategory': 'بأكد إن فئة الزوار المختارة مناسبة لكل أفراد المجموعة.',
  'planner.editor.openingHours': 'راجعت مواعيد العمل وأي شروط خاصة بالزيارة.',
  'planner.editor.openingStart': 'وقت الفتح بعد التأكد',
  'planner.editor.openingEnd': 'وقت الإغلاق بعد التأكد',
  'planner.editor.estimatedDuration': 'بأكد المدة التقديرية للنشاط.',
  'planner.editor.restrictions': 'بأكد إن كل أفراد المجموعة مستوفين الشروط المطلوبة.',
  'planner.editor.confirmationNotice':
    'التأكيدات اللي بتقدمها مش معناها إن PickEvent تحقق منها بشكل مستقل.',

  // Age restrictions
  'planner.age.title': 'شروط السن',
  'planner.age.minimum': 'الحد الأدنى للسن: {age} سنة',
  'planner.age.badge': '{age}+',
  'planner.age.requirement': 'يشترط ألا يقل عمر أي من المشاركين في النشاط عن {age} سنة.',
  'planner.age.confirmation':
    'أقر بأن عمر جميع المشاركين لا يقل عن {age} سنة، وأتحمل مسؤولية التأكد من الالتزام بشرط السن.',
  'planner.age.required': 'أكد إن جميع المشاركين مستوفون للحد الأدنى للسن، وهو {age} سنة.',
  'planner.age.confirmed': 'تم الإقرار بشرط السن',
  'planner.age.editHint': 'عدّل النشاط لتأكيد شرط السن قبل إضافته للسلة.',
  'planner.age.lockedHint': 'الغي تثبيت النشاط وعدّله لتأكيد شرط السن.',
  'planner.age.notice':
    'يحق لمقدم النشاط التحقق من أعمار المشاركين ورفض الدخول في حالة عدم استيفاء الشروط.',
};
