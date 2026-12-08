export const authEn = {
  // ========================================
  // LOGIN
  // ========================================

  'auth.login.pageTitle': 'Login',
  'auth.login.title': 'Welcome back',
  'auth.login.subtitle': 'Sign in to continue.',
  'auth.login.rememberMe': 'Remember me',
  'auth.login.forgotPassword': 'Forgot password?',
  'auth.login.submit': 'Sign in',
  'auth.login.submitting': 'Signing in...',
  'auth.login.noAccount': "Don't have an account?",
  'auth.login.createAccount': 'Create account',

  // ========================================
  // REGISTER
  // ========================================

  'auth.register.pageTitle': 'Register',
  'auth.register.title': 'Create account',
  'auth.register.subtitle': 'Join the event community.',
  'auth.register.submit': 'Create account',
  'auth.register.submitting': 'Creating account...',
  'auth.register.hasAccount': 'Already have an account?',
  'auth.register.signIn': 'Sign in',

  // ========================================
  // FORGOT PASSWORD — EMAIL
  // ========================================

  'auth.forgot.pageTitle': 'Forgot Password',
  'auth.forgot.email.title': 'Forgot password?',

  'auth.forgot.email.subtitle': "Enter your email address and we'll send you a verification code.",

  'auth.forgot.email.submit': 'Send verification code',

  'auth.forgot.email.submitting': 'Sending...',

  'auth.forgot.email.rememberPassword': 'Remember your password?',

  // ========================================
  // FORGOT PASSWORD — VERIFICATION CODE
  // ========================================

  'auth.forgot.code.title': 'Check your email',

  'auth.forgot.code.subtitle': 'Enter the 6-digit verification code sent to',

  'auth.forgot.code.label': 'Verification code',

  'auth.forgot.code.placeholder': '6-digit code',

  'auth.forgot.code.submit': 'Verify code',

  'auth.forgot.code.submitting': 'Verifying...',

  'auth.forgot.code.wrongEmail': 'Entered the wrong email?',

  'auth.forgot.code.changeEmail': 'Change email',

  // ========================================
  // FORGOT PASSWORD — NEW PASSWORD
  // ========================================

  'auth.forgot.password.title': 'Create new password',

  'auth.forgot.password.subtitle': 'Choose a strong new password for your account.',

  'auth.forgot.password.label': 'New password',

  'auth.forgot.password.submit': 'Reset password',

  'auth.forgot.password.submitting': 'Resetting...',

  'auth.forgot.restart': 'Start again',

  'auth.forgot.signIn': 'Sign in',

  // ========================================
  // PASSWORD VISIBILITY
  // ========================================

  'auth.password.show': 'Show password',
  'auth.password.hide': 'Hide password',
  'auth.password.showConfirm': 'Show confirm password',
  'auth.password.hideConfirm': 'Hide confirm password',

  // ========================================
  // VALIDATION
  // ========================================

  'auth.validation.fullName': 'Please enter your first and last name.',

  'auth.validation.phoneNumber': 'Please enter a valid Egyptian mobile number.',

  'auth.validation.passwordMismatch': 'Passwords do not match.',

  'auth.validation.passwordRequirements':
    'Your password does not meet the required security conditions.',

  'auth.validation.verificationCode': 'Verification code must be 6 digits.',

  // ========================================
  // LOGIN FEEDBACK
  // ========================================

  'auth.login.successTitle': 'Login successful',
  'auth.login.successMessage': 'Welcome back!',
  'auth.login.errorTitle': 'Login failed',

  'auth.login.invalidCredentials': 'Invalid email or password.',

  'auth.login.accountLocked':
    'Your account is temporarily locked due to multiple failed login attempts. Please try again later.',

  'auth.login.invalidRequest': 'Please review your email and password.',

  'auth.login.failed': 'Could not sign in. Please try again.',

  'auth.login.interestsError': 'We could not load your interests. Please try again.',

  'auth.login.navigationError': 'Could not open the next page. Please try again.',

  // ========================================
  // REGISTER FEEDBACK
  // ========================================

  'auth.register.successTitle': 'Registration successful',

  'auth.register.successMessage': 'Your account was created successfully.',

  'auth.register.errorTitle': 'Registration failed',

  'auth.register.emailExists': 'An account with this email address already exists.',

  'auth.register.invalidRequest': 'Please review your information and try again.',

  'auth.register.failed': 'Could not create your account. Please try again.',

  'auth.register.uncertain':
    'We could not confirm whether your account was created. Try signing in before submitting again.',

  'auth.register.accountCreated': 'Your account has been created. Please sign in to continue.',

  // ========================================
  // FORGOT PASSWORD FEEDBACK
  // ========================================

  'auth.forgot.feedback.codeSentTitle': 'Check your email',

  'auth.forgot.feedback.codeSent':
    'If an account exists for this email, a verification code has been sent.',

  'auth.forgot.feedback.sendFailed': 'Could not send the verification code. Please try again.',

  'auth.forgot.feedback.verifyFailedTitle': 'Verification failed',

  'auth.forgot.feedback.verifyFailed': 'Could not verify the code. Please try again.',

  'auth.forgot.feedback.invalidCode': 'The verification code is invalid or has expired.',

  'auth.forgot.feedback.invalidToken':
    'The password reset request is invalid or has expired. Please start again.',

  'auth.forgot.feedback.resetFailedTitle': 'Reset failed',

  'auth.forgot.feedback.resetFailed': 'Could not reset your password. Please try again.',

  'auth.forgot.feedback.successTitle': 'Password reset',

  'auth.forgot.feedback.success': 'Your password has been changed successfully.',

  'auth.forgot.feedback.completed':
    'Your password has been changed. Please sign in with your new password.',

  'auth.forgot.feedback.uncertain':
    'We could not confirm whether your password was changed. Try signing in with your new password before starting another reset.',

  'auth.forgot.feedback.invalidRequest': 'Please review the entered information and try again.',

  'auth.forgot.feedback.verifyUncertain':
    'We could not confirm the code verification. Please start again if the code is no longer accepted.',

  // ========================================
  // SHARED AUTH ERRORS
  // ========================================

  'auth.error.network':
    'Could not connect to the server. Check your internet connection and try again.',

  'auth.error.server': 'Something went wrong. Please try again later.',

  'auth.error.tooManyRequests': 'Too many requests. Please wait and try again.',
} as const;

export const authAr: Record<keyof typeof authEn, string> = {
  // ========================================
  // LOGIN
  // ========================================

  'auth.login.pageTitle': 'تسجيل الدخول',
  'auth.login.title': 'أهلًا بعودتك',
  'auth.login.subtitle': 'سجل الدخول علشان تقدر تكمل.',
  'auth.login.rememberMe': 'تذكرني',
  'auth.login.forgotPassword': 'نسيت كلمة المرور؟',
  'auth.login.submit': 'تسجيل الدخول',
  'auth.login.submitting': 'جاري تسجيل الدخول...',
  'auth.login.noAccount': 'معندكش حساب؟',
  'auth.login.createAccount': 'إنشاء حساب',

  // ========================================
  // REGISTER
  // ========================================

  'auth.register.pageTitle': 'إنشاء حساب',
  'auth.register.title': 'إنشاء حساب',
  'auth.register.subtitle': 'انضم لمجتمع الفعاليات.',
  'auth.register.submit': 'إنشاء حساب',
  'auth.register.submitting': 'جاري إنشاء الحساب...',
  'auth.register.hasAccount': 'عندك حساب بالفعل؟',
  'auth.register.signIn': 'تسجيل الدخول',

  // ========================================
  // FORGOT PASSWORD — EMAIL
  // ========================================

  'auth.forgot.pageTitle': 'استعادة كلمة المرور',
  'auth.forgot.email.title': 'نسيت كلمة المرور؟',

  'auth.forgot.email.subtitle': 'أدخل بريدك الإلكتروني علشان نبعتلك كود التحقق.',

  'auth.forgot.email.submit': 'إرسال كود التحقق',

  'auth.forgot.email.submitting': 'جاري الإرسال...',

  'auth.forgot.email.rememberPassword': 'افتكرت كلمة المرور؟',

  // ========================================
  // FORGOT PASSWORD — VERIFICATION CODE
  // ========================================

  'auth.forgot.code.title': 'راجع بريدك الإلكتروني',

  'auth.forgot.code.subtitle': 'أدخل كود التحقق المكون من ٦ أرقام المرسل إلى',

  'auth.forgot.code.label': 'كود التحقق',

  'auth.forgot.code.placeholder': 'كود من ٦ أرقام',

  'auth.forgot.code.submit': 'التحقق من الكود',

  'auth.forgot.code.submitting': 'جاري التحقق...',

  'auth.forgot.code.wrongEmail': 'أدخلت بريد إلكتروني غلط؟',

  'auth.forgot.code.changeEmail': 'تغيير البريد الإلكتروني',

  // ========================================
  // FORGOT PASSWORD — NEW PASSWORD
  // ========================================

  'auth.forgot.password.title': 'إنشاء كلمة مرور جديدة',

  'auth.forgot.password.subtitle': 'اختار كلمة مرور جديدة وقوية لحسابك.',

  'auth.forgot.password.label': 'كلمة المرور الجديدة',

  'auth.forgot.password.submit': 'تغيير كلمة المرور',

  'auth.forgot.password.submitting': 'جاري تغيير كلمة المرور...',

  'auth.forgot.restart': 'البدء من جديد',

  'auth.forgot.signIn': 'تسجيل الدخول',

  // ========================================
  // PASSWORD VISIBILITY
  // ========================================

  'auth.password.show': 'إظهار كلمة المرور',
  'auth.password.hide': 'إخفاء كلمة المرور',
  'auth.password.showConfirm': 'إظهار تأكيد كلمة المرور',
  'auth.password.hideConfirm': 'إخفاء تأكيد كلمة المرور',

  // ========================================
  // VALIDATION
  // ========================================

  'auth.validation.fullName': 'من فضلك أدخل اسمك الأول واسم العائلة.',

  'auth.validation.phoneNumber': 'من فضلك أدخل رقم موبايل مصري صحيح.',

  'auth.validation.passwordMismatch': 'كلمتا المرور غير متطابقتين.',

  'auth.validation.passwordRequirements': 'كلمة المرور لا تستوفي شروط الأمان المطلوبة.',

  'auth.validation.verificationCode': 'كود التحقق لازم يكون مكون من ٦ أرقام.',

  // ========================================
  // LOGIN FEEDBACK
  // ========================================

  'auth.login.successTitle': 'تم تسجيل الدخول',
  'auth.login.successMessage': 'أهلًا بعودتك!',
  'auth.login.errorTitle': 'فشل تسجيل الدخول',

  'auth.login.invalidCredentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',

  'auth.login.accountLocked':
    'تم إغلاق حسابك مؤقتًا بسبب محاولات تسجيل الدخول المتكررة. حاول مرة تانية لاحقًا.',

  'auth.login.invalidRequest': 'راجع البريد الإلكتروني وكلمة المرور.',

  'auth.login.failed': 'معرفناش نسجل الدخول. حاول مرة تانية.',

  'auth.login.interestsError': 'معرفناش نحمّل اهتماماتك. حاول مرة تانية.',

  'auth.login.navigationError': 'معرفناش نفتح الصفحة التالية. حاول مرة تانية.',

  // ========================================
  // REGISTER FEEDBACK
  // ========================================

  'auth.register.successTitle': 'تم إنشاء الحساب',

  'auth.register.successMessage': 'تم إنشاء حسابك بنجاح.',

  'auth.register.errorTitle': 'فشل إنشاء الحساب',

  'auth.register.emailExists': 'فيه حساب مسجل بالبريد الإلكتروني ده بالفعل.',

  'auth.register.invalidRequest': 'راجع البيانات اللي أدخلتها وحاول مرة تانية.',

  'auth.register.failed': 'معرفناش ننشئ حسابك. حاول مرة تانية.',

  'auth.register.uncertain':
    'معرفناش نتأكد إذا كان حسابك اتعمل ولا لأ. جرب تسجيل الدخول قبل إعادة المحاولة.',

  'auth.register.accountCreated': 'تم إنشاء حسابك. سجل الدخول علشان تقدر تكمل.',

  // ========================================
  // FORGOT PASSWORD FEEDBACK
  // ========================================

  'auth.forgot.feedback.codeSentTitle': 'راجع بريدك الإلكتروني',

  'auth.forgot.feedback.codeSent':
    'لو فيه حساب مسجل بالبريد الإلكتروني ده، هيتم إرسال كود التحقق ليك.',

  'auth.forgot.feedback.sendFailed': 'معرفناش نبعت كود التحقق. حاول مرة تانية.',

  'auth.forgot.feedback.verifyFailedTitle': 'فشل التحقق',

  'auth.forgot.feedback.verifyFailed': 'معرفناش نتحقق من الكود. حاول مرة تانية.',

  'auth.forgot.feedback.invalidCode': 'كود التحقق غير صحيح أو انتهت صلاحيته.',

  'auth.forgot.feedback.invalidToken':
    'طلب تغيير كلمة المرور غير صالح أو انتهت صلاحيته. ابدأ من جديد.',

  'auth.forgot.feedback.resetFailedTitle': 'فشل تغيير كلمة المرور',

  'auth.forgot.feedback.resetFailed': 'معرفناش نغير كلمة المرور. حاول مرة تانية.',

  'auth.forgot.feedback.successTitle': 'تم تغيير كلمة المرور',

  'auth.forgot.feedback.success': 'تم تغيير كلمة المرور بنجاح.',

  'auth.forgot.feedback.completed':
    'تم تغيير كلمة المرور. سجل الدخول باستخدام كلمة المرور الجديدة.',

  'auth.forgot.feedback.uncertain':
    'معرفناش نتأكد إذا كانت كلمة المرور اتغيرت ولا لأ. جرب تسجيل الدخول بكلمة المرور الجديدة قبل طلب تغييرها مرة تانية.',

  'auth.forgot.feedback.invalidRequest': 'راجع البيانات اللي أدخلتها وحاول مرة تانية.',

  'auth.forgot.feedback.verifyUncertain':
    'معرفناش نتأكد من نتيجة التحقق. ابدأ من جديد لو الكود مبقاش مقبول.',

  // ========================================
  // SHARED AUTH ERRORS
  // ========================================

  'auth.error.network': 'معرفناش نتصل بالخادم. اتأكد من اتصال الإنترنت وحاول مرة تانية.',

  'auth.error.server': 'حصلت مشكلة. حاول مرة تانية لاحقًا.',

  'auth.error.tooManyRequests': 'عدد المحاولات كبير. انتظر شوية وحاول مرة تانية.',
};
