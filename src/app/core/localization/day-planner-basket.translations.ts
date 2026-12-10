export const dayPlannerBasketEn = {
  // Basket actions
  'planner.basket.title': 'Ready for your day?',
  'planner.basket.description':
    'Choose the activities you want to book and add them to your basket.',
  'planner.basket.add': 'Add selected activities to basket',
  'planner.basket.view': 'View basket',
  'planner.basket.selectedCount': '{value} selected activities',
  'planner.basket.noSelection': 'Select at least one activity.',
  'planner.basket.refreshPlan': 'Check your current plan before adding activities.',
  'planner.basket.validating': 'Checking current availability, prices and your basket...',
  'planner.basket.adding': 'Adding your selected activities...',
  'planner.basket.progress': '{current} of {total} activities processed',

  // Purchase outcomes
  'planner.basket.result': 'Basket update',
  'planner.basket.added': 'Added successfully',
  'planner.basket.failed': 'Not added — rejected',
  'planner.basket.uncertain': 'Addition could not be confirmed',
  'planner.basket.notAttempted': 'Not submitted',
  'planner.basket.completed': 'All selected activities were added.',
  'planner.basket.partial': 'Some activities were added. Review the remaining selections.',
  'planner.basket.noneAdded': 'No activity additions were confirmed.',
  'planner.basket.validationRejected': 'Your selection did not pass the final checks.',
  'planner.basket.priceChanged':
    'One or more prices changed. Review the updated total before continuing.',
  'planner.basket.existingItems':
    'An identical selection is already in your basket. Review it there or deselect it before continuing.',
  'planner.basket.requestError': 'We could not complete the basket operation.',
  'planner.basket.uncertainNotice':
    'A request may have succeeded even though its response was lost. Review your basket before making another purchase.',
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
    'Adding activities to your basket does not complete a booking or guarantee ticket availability.',
  'planner.basket.flexibleTimeNotice':
    'Planned flexible visit times are suggestions, not confirmed booking times.',
} as const;

export const dayPlannerBasketAr: Record<keyof typeof dayPlannerBasketEn, string> = {
  // Basket actions
  'planner.basket.title': 'جاهز ليومك؟',
  'planner.basket.description': 'اختار الأنشطة اللي عايز تحجزها وضيفها لسلتك.',
  'planner.basket.add': 'إضافة الأنشطة المختارة للسلة',
  'planner.basket.view': 'عرض السلة',
  'planner.basket.selectedCount': 'عدد الأنشطة المختارة: {value}',
  'planner.basket.noSelection': 'اختار نشاط واحد على الأقل.',
  'planner.basket.refreshPlan': 'راجع خطتك الحالية قبل إضافة الأنشطة.',
  'planner.basket.validating': 'جاري مراجعة التوافر والأسعار والسلة الحالية...',
  'planner.basket.adding': 'جاري إضافة الأنشطة المختارة...',
  'planner.basket.progress': 'تمت معالجة {current} من {total} نشاط',

  // Purchase outcomes
  'planner.basket.result': 'نتيجة تحديث السلة',
  'planner.basket.added': 'تمت الإضافة بنجاح',
  'planner.basket.failed': 'لم تتم الإضافة — الطلب مرفوض',
  'planner.basket.uncertain': 'لم يتم التأكد من الإضافة',
  'planner.basket.notAttempted': 'لم يتم إرسال الطلب',
  'planner.basket.completed': 'تمت إضافة كل الأنشطة المختارة.',
  'planner.basket.partial': 'تمت إضافة بعض الأنشطة. راجع باقي اختياراتك.',
  'planner.basket.noneAdded': 'لم يتم تأكيد إضافة أي نشاط.',
  'planner.basket.validationRejected': 'الاختيارات لم تجتز المراجعة النهائية.',
  'planner.basket.priceChanged': 'سعر نشاط أو أكتر اتغير. راجع الإجمالي الجديد قبل ما تكمل.',
  'planner.basket.existingItems':
    'فيه اختيار مطابق موجود في سلتك. راجعه هناك أو الغي اختياره قبل ما تكمل.',
  'planner.basket.requestError': 'معرفناش نكمل عملية تحديث السلة.',
  'planner.basket.uncertainNotice':
    'ممكن يكون الطلب نجح رغم عدم وصول الرد. راجع سلتك قبل ما تضيف تذاكر تانية.',
  'planner.basket.existingPreserved': 'الأنشطة الموجودة في سلتك من قبل لم يتم حذفها.',

  // Reconciliation
  'planner.basket.review': 'مراجعة السلة الحالية',
  'planner.basket.reviewing': 'جاري مراجعة السلة...',
  'planner.basket.currentQuantity': 'الكمية الحالية في السلة: {value}',
  'planner.basket.reviewError': 'معرفناش نحدّث بيانات السلة.',
  'planner.basket.reviewNotice':
    'الكمية الحالية مش دليل على نجاح طلب بعينه. راجع الاختيارات غير المؤكدة وعدّلها مباشرة من السلة.',

  // Booking notice
  'planner.basket.bookingNotice':
    'إضافة الأنشطة للسلة مش معناها إتمام الحجز أو ضمان توافر التذاكر.',
  'planner.basket.flexibleTimeNotice':
    'مواعيد الزيارات المرنة مقترحة ضمن الخطة، وليست مواعيد حجز مؤكدة.',
};
