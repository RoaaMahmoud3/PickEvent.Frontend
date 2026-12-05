export const paymentEn = {
  // Payment verification
  'payment.checkingStatus': 'Checking payment status',

  'payment.checkingTitle': 'Checking your payment...',

  'payment.checkingDescription': 'Please wait while we confirm your booking.',

  // Payment success
  'payment.successTitle': 'Payment successful',

  'payment.successDescription': 'Your payment has been completed successfully.',

  'payment.redirecting': 'Redirecting you shortly...',

  // Payment feedback
  'payment.completed': 'Payment completed successfully.',

  'payment.failed': 'Your payment was not completed successfully.',

  'payment.pending': 'Payment is still being confirmed. Please check your booking shortly.',

  'payment.verificationError': 'Could not verify your payment status.',
} as const;

export const paymentAr: Record<keyof typeof paymentEn, string> = {
  // Payment verification
  'payment.checkingStatus': 'جاري التحقق من حالة الدفع',

  'payment.checkingTitle': 'جاري التحقق من الدفع...',

  'payment.checkingDescription': 'من فضلك انتظر لحد ما نأكد الحجز.',

  // Payment success
  'payment.successTitle': 'تم الدفع بنجاح',

  'payment.successDescription': 'عملية الدفع تمت بنجاح.',

  'payment.redirecting': 'جاري تحويلك خلال لحظات...',

  // Payment feedback
  'payment.completed': 'تمت عملية الدفع بنجاح.',

  'payment.failed': 'عملية الدفع مكتملتش بنجاح.',

  'payment.pending': 'لسه بنتأكد من عملية الدفع. راجع الحجز بعد شوية.',

  'payment.verificationError': 'معرفناش نتحقق من حالة الدفع.',
};
