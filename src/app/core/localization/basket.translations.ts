export const basketEn = {
  // Page heading
  'basket.title': 'Your Basket',
  'basket.subtitle':
    'Review your selected events before checkout.',

  // Basket actions
  'basket.clear': 'Clear Basket',
  'basket.remove': 'Remove',
  'basket.browseEvents': 'Browse Events',

  // Basket items
  'basket.items': 'Items',
  'basket.itemsCount': 'Items: {count}',
  'basket.unitPrice': 'Unit Price',
  'basket.total': 'Total',
  'basket.totalQuantity': 'Total Quantity',
  'basket.minimumQuantity': 'Minimum {count}',
  'basket.availableQuantity': '{count} available',
  'basket.itemUnavailable':
    'This item is currently unavailable.',

  // Empty state
  'basket.emptyTitle': 'Your basket is empty',
  'basket.emptyMessage':
    'Start exploring events and add something you would like to book.',

  // Order summary
  'basket.orderSummary': 'Order Summary',
  'basket.checkout': 'Proceed to Checkout',
  'basket.secureCheckout': 'Secure checkout',
  'basket.unavailableItems':
    'Please remove unavailable items before checkout.',

  // Basket information
  'basket.information': 'Basket Information',
  'basket.availabilityNotice':
    'Items remain subject to availability until booking is completed.',

  // Loading errors
  'basket.errorTitle': 'Basket unavailable',
  'basket.loadError':
    'Could not load your basket. Please try again.',

  // Mutation feedback
  'basket.quantityError':
    'Could not update the quantity.',
  'basket.itemRemoved':
    'Item removed from your basket',
  'basket.removeError':
    'Could not remove this item from your basket.',
  'basket.cleared':
    'Your basket has been cleared',
  'basket.clearError':
    'Could not clear your basket.',

  // Checkout feedback
  'basket.bookingTitle': 'Booking',
  'basket.paymentTitle': 'Payment',
  'basket.bookingError':
    'Could not create your booking. Please try again.',
  'basket.paymentError':
    'Could not start the payment process. Please try again.',
} as const;

export const basketAr: Record<
  keyof typeof basketEn,
  string
> = {
  // Page heading
  'basket.title': 'سلتك',
  'basket.subtitle':
    'راجع الفعاليات اللي اخترتها قبل إتمام الحجز.',

  // Basket actions
  'basket.clear': 'تفريغ السلة',
  'basket.remove': 'إزالة',
  'basket.browseEvents': 'تصفح الفعاليات',

  // Basket items
  'basket.items': 'العناصر',
  'basket.itemsCount': 'عدد العناصر: {count}',
  'basket.unitPrice': 'سعر الوحدة',
  'basket.total': 'الإجمالي',
  'basket.totalQuantity': 'إجمالي الكمية',
  'basket.minimumQuantity': 'الحد الأدنى {count}',
  'basket.availableQuantity': 'المتاح: {count}',
  'basket.itemUnavailable':
    'العنصر ده غير متاح حاليًا.',

  // Empty state
  'basket.emptyTitle': 'سلتك فاضية',
  'basket.emptyMessage':
    'استكشف الفعاليات وضيف للسلة اللي حابب تحجزه.',

  // Order summary
  'basket.orderSummary': 'ملخص الطلب',
  'basket.checkout': 'إتمام الحجز',
  'basket.secureCheckout': 'إتمام حجز آمن',
  'basket.unavailableItems':
    'احذف العناصر غير المتاحة قبل إتمام الحجز.',

  // Basket information
  'basket.information': 'معلومات السلة',
  'basket.availabilityNotice':
    'توفر العناصر ممكن يتغير لحد ما يتم تأكيد الحجز.',

  // Loading errors
  'basket.errorTitle': 'السلة غير متاحة',
  'basket.loadError':
    'معرفناش نحمّل السلة. حاول مرة تانية.',

  // Mutation feedback
  'basket.quantityError':
    'معرفناش نحدّث الكمية.',
  'basket.itemRemoved':
    'تمت إزالة العنصر من السلة',
  'basket.removeError':
    'معرفناش نشيل العنصر ده من السلة.',
  'basket.cleared':
    'تم تفريغ السلة',
  'basket.clearError':
    'معرفناش نفرّغ السلة.',

  // Checkout feedback
  'basket.bookingTitle': 'الحجز',
  'basket.paymentTitle': 'الدفع',
  'basket.bookingError':
    'معرفناش ننشئ الحجز. حاول مرة تانية.',
  'basket.paymentError':
    'معرفناش نبدأ عملية الدفع. حاول مرة تانية.',
};