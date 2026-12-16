export const eventDetailsEn = {
  // Page title
  'eventDetails.pageTitle': 'Event Details',

  // Navigation
  'eventDetails.backToEvents': 'Back to Events',

  // Event information
  'eventDetails.venue': 'Venue',
  'eventDetails.hall': 'Hall',
  'eventDetails.address': 'Address',
  'eventDetails.organizedBy': 'Organized by',
  'eventDetails.startingFrom': 'Starting from',
  'eventDetails.minimumAge': 'Minimum age',
  'eventDetails.reviewsCount': 'Reviews: {count}',

  // Pricing
  'eventDetails.perPerson': 'per person',
  'eventDetails.perSession': 'per session',

  // About
  'eventDetails.about': 'About This Event',

  'eventDetails.descriptionUnavailable': 'More details about this event will be available soon.',

  // Extra information
  'eventDetails.duration': 'Duration',
  'eventDetails.peopleIncluded': 'People Included',
  'eventDetails.minimumPeople': 'Minimum People',
  'eventDetails.maximumPeople': 'Maximum People',
  'eventDetails.openingHours': 'Opening Hours',
  'eventDetails.hours': 'Hours',
  'eventDetails.activityType': 'Activity Type',
  'eventDetails.whatsIncluded': "What's Included",
  'eventDetails.includes': 'Includes',

  // Duration formatting
  'eventDetails.duration.minutes': '{count} min',
  'eventDetails.duration.hours': '{count} hr',
  'eventDetails.duration.combined': '{hours}h {minutes}m',

  // Opening hours
  'eventDetails.days.saturday': 'Saturday',
  'eventDetails.days.sunday': 'Sunday',
  'eventDetails.days.monday': 'Monday',
  'eventDetails.days.tuesday': 'Tuesday',
  'eventDetails.days.wednesday': 'Wednesday',
  'eventDetails.days.thursday': 'Thursday',
  'eventDetails.days.friday': 'Friday',
  'eventDetails.days.daily': 'Daily',
  'eventDetails.days.weekdays': 'Weekdays',
  'eventDetails.days.weekends': 'Weekends',

  // Booking dates
  'eventDetails.chooseDate': 'Choose a Date',

  'eventDetails.chooseDateDescription': 'Select an available date',

  'eventDetails.noDates': 'No dates are currently scheduled.',

  // Booking sessions
  'eventDetails.chooseTime': 'Choose a Time',

  'eventDetails.chooseTimeDescription': 'Select an available time',

  'eventDetails.soldOut': 'Sold Out',
  'eventDetails.unavailable': 'Unavailable',
  'eventDetails.started': 'Started',

  // Ticket packages
  'eventDetails.chooseOption': 'Choose Your Option',

  'eventDetails.chooseOptionDescription': 'Select the ticket or package you want',

  'eventDetails.allPackagesSoldOut': 'All ticket options are currently sold out.',
  'eventDetails.noCompatiblePackages':
    'No eligible tickets are available for this date or session.',
  'eventDetails.confirmVisitorCategory':
    'Confirm that every visitor covered by these {count} tickets for {package} meets the eligibility requirement: {category}. Continue only if every visitor qualifies.',

  'eventDetails.peopleCount': 'People: {count}',
  'eventDetails.creditsCount': 'Credits: {count}',
  'eventDetails.rechargeable': 'Rechargeable',

  // Quantity
  'eventDetails.numberOfPeople': 'Number of People',
  'eventDetails.quantity': 'Quantity',

  'eventDetails.quantityRange': 'Minimum {min} · Maximum {max}',

  'eventDetails.availableQuantity': 'Up to {count} available',

  'eventDetails.insufficientAvailability':
    'Only {available} spots remaining — minimum booking is {minimum} people.',

  'eventDetails.decreaseQuantity': 'Decrease quantity',
  'eventDetails.increaseQuantity': 'Increase quantity',

  // Summary
  'eventDetails.total': 'Total',
  'eventDetails.addToBasket': 'Add to Basket',
  'eventDetails.addingToBasket': 'Adding...',

  'eventDetails.personPriceSummary': '{price} × {count} people',

  // Basket feedback
  'eventDetails.basketAdded': 'Event added to your basket',

  'eventDetails.basketError': 'Could not add this event to your basket. Please try again.',

  // Event errors
  'eventDetails.errorTitle': 'Event unavailable',

  'eventDetails.invalidLink': 'This event link is invalid.',

  'eventDetails.notFound': 'This event could not be found.',

  'eventDetails.loadError': 'Could not load event details. Please try again.',

  'eventDetails.refreshError': 'Could not refresh event details.',

  // Booking errors
  'eventDetails.bookingErrorTitle': 'Booking options unavailable',

  'eventDetails.sessionsError': 'Could not load available sessions.',

  'eventDetails.packagesError': 'Could not load ticket packages.',

  'eventDetails.configurationError': 'Could not load booking configuration.',
} as const;

export const eventDetailsAr: Record<keyof typeof eventDetailsEn, string> = {
  // Page title
  'eventDetails.pageTitle': 'تفاصيل الفعالية',

  // Navigation
  'eventDetails.backToEvents': 'الرجوع للفعاليات',

  // Event information
  'eventDetails.venue': 'المكان',
  'eventDetails.hall': 'القاعة',
  'eventDetails.address': 'العنوان',
  'eventDetails.organizedBy': 'تنظيم',
  'eventDetails.startingFrom': 'السعر يبدأ من',
  'eventDetails.minimumAge': 'الحد الأدنى للعمر',
  'eventDetails.reviewsCount': 'التقييمات: {count}',

  // Pricing
  'eventDetails.perPerson': 'للفرد',
  'eventDetails.perSession': 'للجلسة',

  // About
  'eventDetails.about': 'عن الفعالية',

  'eventDetails.descriptionUnavailable': 'تفاصيل أكتر عن الفعالية هتكون متاحة قريبًا.',

  // Extra information
  'eventDetails.duration': 'المدة',
  'eventDetails.peopleIncluded': 'عدد الأشخاص المشمولين',
  'eventDetails.minimumPeople': 'الحد الأدنى للأشخاص',
  'eventDetails.maximumPeople': 'الحد الأقصى للأشخاص',
  'eventDetails.openingHours': 'مواعيد العمل',
  'eventDetails.hours': 'المواعيد',
  'eventDetails.activityType': 'نوع النشاط',
  'eventDetails.whatsIncluded': 'إيه اللي شامل الحجز؟',
  'eventDetails.includes': 'يشمل',

  // Duration formatting
  'eventDetails.duration.minutes': '{count} د',
  'eventDetails.duration.hours': '{count} س',
  'eventDetails.duration.combined': '{hours} س {minutes} د',

  // Opening hours
  'eventDetails.days.saturday': 'السبت',
  'eventDetails.days.sunday': 'الأحد',
  'eventDetails.days.monday': 'الاثنين',
  'eventDetails.days.tuesday': 'الثلاثاء',
  'eventDetails.days.wednesday': 'الأربعاء',
  'eventDetails.days.thursday': 'الخميس',
  'eventDetails.days.friday': 'الجمعة',
  'eventDetails.days.daily': 'يوميًا',
  'eventDetails.days.weekdays': 'أيام الأسبوع',
  'eventDetails.days.weekends': 'عطلة نهاية الأسبوع',

  // Booking dates
  'eventDetails.chooseDate': 'اختار التاريخ',

  'eventDetails.chooseDateDescription': 'اختار يوم من الأيام المتاحة',

  'eventDetails.noDates': 'مفيش مواعيد محددة حاليًا.',

  // Booking sessions
  'eventDetails.chooseTime': 'اختار الوقت',

  'eventDetails.chooseTimeDescription': 'اختار وقت من الأوقات المتاحة',

  'eventDetails.soldOut': 'نفدت التذاكر',
  'eventDetails.unavailable': 'غير متاح',
  'eventDetails.started': 'بدأت بالفعل',

  // Ticket packages
  'eventDetails.chooseOption': 'اختار نوع الحجز',

  'eventDetails.chooseOptionDescription': 'اختار التذكرة أو الباقة المناسبة ليك',

  'eventDetails.allPackagesSoldOut': 'كل خيارات التذاكر نفدت حاليًا.',
  'eventDetails.noCompatiblePackages': 'مفيش تذاكر مناسبة للتاريخ أو الموعد ده.',
  'eventDetails.confirmVisitorCategory':
    'أكد إن كل الزوار المشمولين بالتذاكر دي (عددها {count}) مستوفين شروط تذكرة {package}: {category}. كمّل بس لو الشروط بتنطبق على كل الزوار.',

  'eventDetails.peopleCount': 'عدد الأشخاص: {count}',
  'eventDetails.creditsCount': 'الرصيد: {count}',
  'eventDetails.rechargeable': 'قابل لإعادة الشحن',

  // Quantity
  'eventDetails.numberOfPeople': 'عدد الأشخاص',
  'eventDetails.quantity': 'الكمية',

  'eventDetails.quantityRange': 'الحد الأدنى {min} · الحد الأقصى {max}',

  'eventDetails.availableQuantity': 'متاح حتى {count}',

  'eventDetails.insufficientAvailability':
    'الأماكن المتبقية: {available} — الحد الأدنى للحجز: {minimum}.',

  'eventDetails.decreaseQuantity': 'تقليل الكمية',
  'eventDetails.increaseQuantity': 'زيادة الكمية',

  // Summary
  'eventDetails.total': 'الإجمالي',
  'eventDetails.addToBasket': 'إضافة للسلة',
  'eventDetails.addingToBasket': 'جاري الإضافة...',

  'eventDetails.personPriceSummary': '{price} × عدد الأشخاص: {count}',

  // Basket feedback
  'eventDetails.basketAdded': 'تمت إضافة الفعالية للسلة',

  'eventDetails.basketError': 'معرفناش نضيف الفعالية للسلة. حاول مرة تانية.',

  // Event errors
  'eventDetails.errorTitle': 'الفعالية غير متاحة',

  'eventDetails.invalidLink': 'رابط الفعالية غير صحيح.',

  'eventDetails.notFound': 'الفعالية دي مش موجودة.',

  'eventDetails.loadError': 'معرفناش نحمّل تفاصيل الفعالية. حاول مرة تانية.',

  'eventDetails.refreshError': 'معرفناش نحدّث تفاصيل الفعالية.',

  // Booking errors
  'eventDetails.bookingErrorTitle': 'خيارات الحجز غير متاحة',

  'eventDetails.sessionsError': 'معرفناش نحمّل المواعيد المتاحة.',

  'eventDetails.packagesError': 'معرفناش نحمّل باقات التذاكر.',

  'eventDetails.configurationError': 'معرفناش نحمّل إعدادات الحجز.',
};
