export const dayPlannerEn = {
  // Page
  'planner.title': 'Plan Your Day',
  'planner.subtitle': 'Create a day that matches your interests, time and budget.',
  'planner.badge': 'Your personalized experience',

  // Wizard
  'planner.step': 'Step {current} of {total}',
  'planner.step.whenWhere': 'When & Where',
  'planner.step.groupBudget': 'Group & Budget',
  'planner.step.preferences': 'Preferences',
  'planner.step.mode': 'Planning Mode',

  // Step 1
  'planner.whenWhere.title': 'When and where are you going?',
  'planner.whenWhere.description': 'Choose the date, location and time available for your day.',
  'planner.date': 'Date',
  'planner.city': 'City',
  'planner.selectCity': 'Select a city',
  'planner.area': 'Area',
  'planner.allAreas': 'All areas',
  'planner.startTime': 'Start time',
  'planner.endTime': 'End time',
  'planner.cairoTime': 'All times are in Cairo local time.',

  // Step 2
  'planner.groupBudget.title': 'Who is coming along?',
  'planner.groupBudget.description': 'Set your group size, budget and preferred pace.',
  'planner.people': 'Number of people',
  'planner.peopleHint': 'Between 1 and 20 people.',
  'planner.budget': 'Total budget',
  'planner.budgetHint': 'Leave empty for no budget limit. Enter zero for free activities only.',
  'planner.noBudgetLimit': 'No budget limit',
  'planner.break': 'Rest time between activities',
  'planner.breakHint':
    'Choose how long you want to rest. Driving time and a 5-minute allowance for travel between different locations are calculated separately.',
  'planner.minutes': '{value} min',
  'planner.noBreak': 'No additional rest',
  'planner.maxActivities': 'Maximum activities',
  'planner.activitiesCount': '{value} activities',

  // Step 3
  'planner.preferences.title': 'What are you in the mood for?',
  'planner.preferences.description': 'Tell us what you enjoy to make your plan more personal.',
  'planner.mood': 'Your mood',
  'planner.anyMood': 'Any mood',
  'planner.categories': 'Preferred categories',
  'planner.categoriesHint':
    'Optional. These preferences influence recommendations without excluding other categories.',
  'planner.categoriesEmpty': 'No categories are currently available.',
  'planner.mood.LaughAndChill': 'Laugh & Chill',
  'planner.mood.LiveEnergy': 'Live Energy',
  'planner.mood.CreativeMood': 'Creative Mood',
  'planner.mood.AdventureMode': 'Adventure Mode',
  'planner.mood.CalmAndCozy': 'Calm & Cozy',
  'planner.mood.FamilyTime': 'Family Time',
  'planner.mood.DateNight': 'Date Night',
  'planner.mood.SurpriseMe': 'Surprise Me',

  // Step 4
  'planner.mode.title': 'How would you like to plan?',
  'planner.mode.description': 'Choose a personalized plan or build your own day.',
  'planner.mode.smart': 'Plan it for me',
  'planner.mode.smartDescription':
    'Get a personalized schedule based on your preferences, availability, travel time and budget.',
  'planner.mode.manual': "I'll plan it myself",
  'planner.mode.manualDescription':
    'Choose activities and build your own schedule with availability, travel and timeline checks.',
  'planner.summary': 'Your day at a glance',
  'planner.generate': 'Generate my plan',
  'planner.startManual': 'Start planning',
  'planner.reservationNotice':
    'Planning does not reserve tickets. Availability and travel compatibility will be checked again before adding activities to your basket.',

  // Loading and errors
  'planner.lookups.loading': 'Loading planning options...',
  'planner.lookups.errorTitle': 'Planning options are unavailable',
  'planner.lookups.errorMessage':
    'We could not load the locations and categories. Please try again.',

  // Form validation
  'planner.validation.date': 'Select a valid date that is not in the past.',
  'planner.validation.city': 'Select a valid city.',
  'planner.validation.area': 'Select an area belonging to the chosen city.',
  'planner.validation.time': 'Select valid start and end times.',
  'planner.validation.window': 'The end time must be after the start time.',
  'planner.validation.expiredWindow': 'The selected planning window has already ended.',
  'planner.validation.people': 'Enter a whole number between 1 and 20.',
  'planner.validation.budget': 'Enter a non-negative budget with up to two decimal places.',
  'planner.validation.break': 'Enter a break between 0 and 120 minutes.',
  'planner.validation.activities': 'Choose between 1 and 6 activities.',
  'planner.validation.mood': 'Select a valid mood.',
  'planner.validation.categories': 'Select valid available categories.',
} as const;

export const dayPlannerAr: Record<keyof typeof dayPlannerEn, string> = {
  // Page
  'planner.title': 'خطط ليومك',
  'planner.subtitle': 'رتّب يومك بالطريقة اللي تناسب اهتماماتك ووقتك وميزانيتك.',
  'planner.badge': 'تجربة على ذوقك',

  // Wizard
  'planner.step': 'الخطوة {current} من {total}',
  'planner.step.whenWhere': 'الوقت والمكان',
  'planner.step.groupBudget': 'المجموعة والميزانية',
  'planner.step.preferences': 'اهتماماتك',
  'planner.step.mode': 'طريقة التخطيط',

  // Step 1
  'planner.whenWhere.title': 'ناوي تخرج إمتى وفين؟',
  'planner.whenWhere.description': 'اختار التاريخ والمكان والوقت المتاح ليومك.',
  'planner.date': 'التاريخ',
  'planner.city': 'المدينة',
  'planner.selectCity': 'اختار المدينة',
  'planner.area': 'المنطقة',
  'planner.allAreas': 'كل المناطق',
  'planner.startTime': 'وقت البداية',
  'planner.endTime': 'وقت النهاية',
  'planner.cairoTime': 'كل المواعيد بتوقيت القاهرة المحلي.',

  // Step 2
  'planner.groupBudget.title': 'هتخرج مع كام شخص؟',
  'planner.groupBudget.description': 'حدد عدد الأشخاص والميزانية ووقت الراحة المناسب ليك.',
  'planner.people': 'عدد الأشخاص',
  'planner.peopleHint': 'من شخص واحد إلى ٢٠ شخص.',
  'planner.budget': 'الميزانية الإجمالية',
  'planner.budgetHint': 'سيبها فاضية لو مفيش حد للميزانية، أو اكتب صفر للأنشطة المجانية فقط.',
  'planner.noBudgetLimit': 'بدون حد للميزانية',
  'planner.break': 'وقت الراحة بين الأنشطة',
  'planner.breakHint':
    'اختار الوقت اللي تحب ترتاح فيه. وقت التنقل بالعربية وخمس دقايق احتياطية بين الأماكن المختلفة بيتحسبوا بشكل منفصل.',
  'planner.minutes': '{value} دقيقة',
  'planner.noBreak': 'بدون راحة إضافية',
  'planner.maxActivities': 'الحد الأقصى للأنشطة',
  'planner.activitiesCount': 'عدد الأنشطة: {value}',

  // Step 3
  'planner.preferences.title': 'مزاجك إيه النهارده؟',
  'planner.preferences.description': 'اختار التجارب اللي بتحبها عشان نرتّب لك يوم على ذوقك.',
  'planner.mood': 'مزاجك',
  'planner.anyMood': 'أي مزاج',
  'planner.categories': 'التصنيفات المفضلة',
  'planner.categoriesHint': 'اختياري. اختياراتك بتحسّن الترشيحات من غير ما تستبعد باقي التصنيفات.',
  'planner.categoriesEmpty': 'مفيش تصنيفات متاحة حاليًا.',
  'planner.mood.LaughAndChill': 'ضحك وروقان',
  'planner.mood.LiveEnergy': 'حماس وأجواء حيوية',
  'planner.mood.CreativeMood': 'إبداع وفن',
  'planner.mood.AdventureMode': 'مغامرة وتجارب جديدة',
  'planner.mood.CalmAndCozy': 'هدوء واسترخاء',
  'planner.mood.FamilyTime': 'وقت مع العيلة',
  'planner.mood.DateNight': 'خروجة رومانسية',
  'planner.mood.SurpriseMe': 'فاجئني',

  // Step 4
  'planner.mode.title': 'تحب تخطط ليومك إزاي؟',
  'planner.mode.description': 'اختار خطة مخصصة ليك أو رتّب يومك بنفسك.',
  'planner.mode.smart': 'خطط لي يومي',
  'planner.mode.smartDescription':
    'هنرتّب لك جدول يناسب اهتماماتك والوقت المتاح ووقت التنقل وميزانيتك.',
  'planner.mode.manual': 'هخطط بنفسي',
  'planner.mode.manualDescription':
    'اختار الأنشطة بنفسك مع التحقق من التوافر والمواعيد ووقت التنقل.',
  'planner.summary': 'ملخص يومك',
  'planner.generate': 'جهّز لي خطتي',
  'planner.startManual': 'ابدأ التخطيط',
  'planner.reservationNotice':
    'التخطيط مش حجز للتذاكر. هنراجع التوافر وتوافق أوقات التنقل مرة تانية قبل إضافة الأنشطة للسلة.',

  // Loading and errors
  'planner.lookups.loading': 'جاري تحميل اختيارات التخطيط...',
  'planner.lookups.errorTitle': 'اختيارات التخطيط غير متاحة',
  'planner.lookups.errorMessage': 'معرفناش نحمّل المدن والمناطق والتصنيفات. حاول مرة تانية.',

  // Form validation
  'planner.validation.date': 'اختار تاريخ صحيح مش في الماضي.',
  'planner.validation.city': 'اختار مدينة متاحة.',
  'planner.validation.area': 'اختار منطقة تابعة للمدينة المحددة.',
  'planner.validation.time': 'حدد وقت بداية ونهاية صحيح.',
  'planner.validation.window': 'وقت النهاية لازم يكون بعد وقت البداية.',
  'planner.validation.expiredWindow': 'الفترة الزمنية اللي اخترتها انتهت بالفعل.',
  'planner.validation.people': 'ادخل عدد صحيح من ١ إلى ٢٠.',
  'planner.validation.budget': 'ادخل ميزانية غير سالبة وبحد أقصى رقمين عشريين.',
  'planner.validation.break': 'اختار وقت راحة من صفر إلى ١٢٠ دقيقة.',
  'planner.validation.activities': 'اختار من نشاط واحد إلى ٦ أنشطة.',
  'planner.validation.mood': 'اختار مزاج متاح.',
  'planner.validation.categories': 'اختار تصنيفات متاحة.',
};
