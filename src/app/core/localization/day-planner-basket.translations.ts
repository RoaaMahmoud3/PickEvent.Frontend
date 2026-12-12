export const dayPlannerBasketEn = {
  // Unified summary
  'planner.basket.title': 'Your summary',
  'planner.basket.description': 'Review your day and choose the activities you want to book.',
  'planner.basket.selectionTitle': 'Booking selection',
  'planner.basket.add': 'Add selected to basket',
  'planner.basket.view': 'View basket',
  'planner.basket.selectedCount': '{value} selected activities',

  // Primary action guidance
  'planner.basket.noSelection': 'Choose the activities you want to book from your timeline.',
  'planner.basket.refreshPlan': 'Check your current itinerary before adding activities.',
  'planner.basket.finishEditing': 'Apply or close the current activity editor before continuing.',
  'planner.basket.timelineAttention':
    'Resolve the itinerary issues shown in your timeline, or check the plan again.',
  'planner.basket.budgetAttention': 'Adjust your activities or budget before continuing.',
  'planner.basket.agePending': 'Confirm the age requirement on the selected activity cards.',
  'planner.basket.selectionAttention': 'Review the selected activities before continuing.',

  // Purchase progress
  'planner.basket.validating': 'Checking your selection...',
  'planner.basket.adding': 'Adding activities...',
  'planner.basket.progress': '{current} of {total} activities processed',

  // Purchase outcomes
  'planner.basket.result': 'Purchase details',
  'planner.basket.added': 'Added successfully',
  'planner.basket.failed': 'Not added — rejected',
  'planner.basket.uncertain': 'Addition could not be confirmed',
  'planner.basket.notAttempted': 'Not submitted',
  'planner.basket.completed': 'All selected activities were added.',
  'planner.basket.partial': 'Some activities were added. Review the remaining selections.',
  'planner.basket.noneAdded': 'No activity additions were confirmed.',
  'planner.basket.validationRejected':
    'Your selection did not pass the final checks. Review it before trying again.',
  'planner.basket.priceChanged':
    'One or more prices changed. Review the updated total before continuing.',
  'planner.basket.ageChanged':
    'An age requirement changed. Review the updated activity conditions before continuing.',
  'planner.basket.existingItems':
    'An identical selection is already in your basket. Review it there or deselect it before continuing.',
  'planner.basket.requestError': 'We could not complete the basket operation.',
  'planner.basket.uncertainNotice':
    'An addition could not be confirmed. The request may have succeeded, so check your basket before retrying it.',
  'planner.basket.existingPreserved': 'Your previous basket items have not been removed.',

  // Reconciliation
  'planner.basket.review': 'Check current basket',
  'planner.basket.reviewing': 'Checking your basket...',
  'planner.basket.currentQuantity': 'Current basket quantity: {value}',
  'planner.basket.reviewError': 'Could not refresh your basket.',
  'planner.basket.reviewNotice':
    'The current quantity does not prove whether a particular request succeeded. Manage uncertain selections directly in your basket.',

  // Booking notice
  'planner.basket.bookingNotice':
    'Adding tickets to your basket does not reserve them or complete a booking.',
  'planner.basket.flexibleTimeNotice':
    'Flexible visit times are itinerary suggestions, not confirmed booking times.',
} as const;

export const dayPlannerBasketAr: Record<keyof typeof dayPlannerBasketEn, string> = {
  // Unified summary
  'planner.basket.title': 'ملخص يومك',
  'planner.basket.description': 'راجع تكلفة يومك واختار الأنشطة اللي عايز تحجزها.',
  'planner.basket.selectionTitle': 'الأنشطة المختارة للحجز',
  'planner.basket.add': 'إضافة المختار للسلة',
  'planner.basket.view': 'عرض السلة',
  'planner.basket.selectedCount': 'عدد الأنشطة المختارة: {value}',

  // Primary action guidance
  'planner.basket.noSelection': 'اختار من جدول يومك الأنشطة اللي عايز تحجزها.',
  'planner.basket.refreshPlan': 'راجع جدول يومك الحالي قبل إضافة الأنشطة للسلة.',
  'planner.basket.finishEditing': 'اعتمد تعديل النشاط الحالي أو اقفل نافذة التعديل قبل ما تكمل.',
  'planner.basket.timelineAttention':
    'حل مشاكل المواعيد والتنقل الموضحة في جدولك، أو راجع الخطة تاني.',
  'planner.basket.budgetAttention': 'عدّل الأنشطة أو الميزانية قبل ما تكمل.',
  'planner.basket.agePending': 'أكد شرط السن من بطاقات الأنشطة المختارة للحجز.',
  'planner.basket.selectionAttention': 'راجع الأنشطة المختارة قبل ما تكمل.',

  // Purchase progress
  'planner.basket.validating': 'جاري مراجعة اختياراتك...',
  'planner.basket.adding': 'جاري إضافة الأنشطة...',
  'planner.basket.progress': 'تمت معالجة {current} من {total} نشاط',

  // Purchase outcomes
  'planner.basket.result': 'تفاصيل عملية الإضافة',
  'planner.basket.added': 'تمت الإضافة بنجاح',
  'planner.basket.failed': 'لم تتم الإضافة — الطلب مرفوض',
  'planner.basket.uncertain': 'لم يتم التأكد من الإضافة',
  'planner.basket.notAttempted': 'لم يتم إرسال الطلب',
  'planner.basket.completed': 'تمت إضافة كل الأنشطة المختارة.',
  'planner.basket.partial': 'تمت إضافة بعض الأنشطة. راجع باقي اختياراتك.',
  'planner.basket.noneAdded': 'لم يتم تأكيد إضافة أي نشاط.',
  'planner.basket.validationRejected':
    'الاختيارات لم تجتز المراجعة النهائية. راجعها قبل المحاولة تاني.',
  'planner.basket.priceChanged': 'سعر نشاط أو أكتر اتغير. راجع الإجمالي الجديد قبل ما تكمل.',
  'planner.basket.ageChanged': 'شرط السن لأحد الأنشطة اتغير. راجع الشروط الجديدة قبل ما تكمل.',
  'planner.basket.existingItems':
    'فيه اختيار مطابق موجود في سلتك. راجعه هناك أو الغي اختياره قبل ما تكمل.',
  'planner.basket.requestError': 'معرفناش نكمل عملية تحديث السلة.',
  'planner.basket.uncertainNotice':
    'معرفناش نتأكد من الإضافة. ممكن يكون الطلب نجح، فراجع سلتك قبل تكراره.',
  'planner.basket.existingPreserved': 'الأنشطة الموجودة في سلتك من قبل لم يتم حذفها.',

  // Reconciliation
  'planner.basket.review': 'مراجعة السلة الحالية',
  'planner.basket.reviewing': 'جاري مراجعة السلة...',
  'planner.basket.currentQuantity': 'الكمية الحالية في السلة: {value}',
  'planner.basket.reviewError': 'معرفناش نحدّث بيانات السلة.',
  'planner.basket.reviewNotice':
    'الكمية الحالية مش دليل على نجاح طلب بعينه. راجع الاختيارات غير المؤكدة وعدّلها مباشرة من السلة.',

  // Booking notice
  'planner.basket.bookingNotice': 'إضافة التذاكر للسلة مش معناها حجزها أو إتمام عملية الشراء.',
  'planner.basket.flexibleTimeNotice':
    'مواعيد الزيارات المرنة مقترحة ضمن جدول اليوم، وليست مواعيد حجز مؤكدة.',
};
