export const chatbotEn = {
  // Header
  'chatbot.title': 'PickEvent Assistant',
  'chatbot.subtitle': 'Ask me about events, sessions, bookings and more',

  // Conversation
  'chatbot.welcome': 'Hi! I’m your PickEvent Assistant. How can I help you today?',
  'chatbot.newChat': 'New chat',
  'chatbot.close': 'Close assistant',
  'chatbot.placeholder': 'Type your message...',
  'chatbot.send': 'Send message',
  'chatbot.sending': 'Preparing your reply...',

  // History
  'chatbot.history': 'Chat History',
  'chatbot.closeHistory': 'Close history',
  'chatbot.conversation': 'Conversation #{id}',
  'chatbot.loadMore': 'Load more',
  'chatbot.emptyHistory': 'No conversations yet',
  'chatbot.loadingConversation': 'Loading conversation...',

  // Structured responses
  'chatbot.ticketsAvailable': '{count} tickets available',
  'chatbot.basketTitle': 'Your Basket',
  'chatbot.itemsCount': 'Items: {count}',
  'chatbot.quantity': 'Qty: {count}',
  'chatbot.bookingReference': 'Booking {reference}',
  'chatbot.status': 'Status: {status}',
  'chatbot.paymentStatus': 'Payment: {status}',

  // Suggested actions
  'chatbot.proceedToPayment': 'Proceed to payment',
  'chatbot.selectEvent': "Show me details for '{title}'.",

  // Feedback
  'chatbot.basketAdded': 'Event added to your basket',

  // Errors
  'chatbot.sendError': 'I could not complete that request right now. Please try again.',

  'chatbot.invalidEventReference':
    'This event reference is no longer available in the conversation. Please search for the event again.',

  'chatbot.historyError': 'Could not load your chat history. Please try again.',

  'chatbot.loadMoreError': 'Could not load more conversations.',

  'chatbot.conversationError': 'Could not open this conversation. Please try again.',
} as const;

export const chatbotAr: Record<keyof typeof chatbotEn, string> = {
  // Header
  'chatbot.title': 'مساعد PickEvent',
  'chatbot.subtitle': 'اسألني عن الفعاليات والمواعيد والحجوزات وأكتر',

  // Conversation
  'chatbot.welcome': 'أهلًا! أنا مساعد PickEvent. أقدر أساعدك في إيه النهارده؟',
  'chatbot.newChat': 'محادثة جديدة',
  'chatbot.close': 'إغلاق المساعد',
  'chatbot.placeholder': 'اكتب رسالتك...',
  'chatbot.send': 'إرسال الرسالة',
  'chatbot.sending': 'جاري تجهيز الرد...',

  // History
  'chatbot.history': 'سجل المحادثات',
  'chatbot.closeHistory': 'إغلاق سجل المحادثات',
  'chatbot.conversation': 'محادثة رقم {id}',
  'chatbot.loadMore': 'عرض المزيد',
  'chatbot.emptyHistory': 'لسه مفيش محادثات',
  'chatbot.loadingConversation': 'جاري تحميل المحادثة...',

  // Structured responses
  'chatbot.ticketsAvailable': 'التذاكر المتاحة: {count}',
  'chatbot.basketTitle': 'سلتك',
  'chatbot.itemsCount': 'عدد العناصر: {count}',
  'chatbot.quantity': 'الكمية: {count}',
  'chatbot.bookingReference': 'الحجز {reference}',
  'chatbot.status': 'الحالة: {status}',
  'chatbot.paymentStatus': 'الدفع: {status}',

  // Suggested actions
  'chatbot.proceedToPayment': 'الانتقال للدفع',
  'chatbot.selectEvent': 'اعرضلي تفاصيل فعالية «{title}».',

  // Feedback
  'chatbot.basketAdded': 'تمت إضافة الفعالية لسلتك',

  // Errors
  'chatbot.sendError': 'معرفتش أكمل طلبك دلوقتي. حاول مرة تانية.',

  'chatbot.invalidEventReference':
    'مرجع الفعالية مبقاش متاح في المحادثة. من فضلك ابحث عن الفعالية مرة تانية.',

  'chatbot.historyError': 'معرفناش نحمّل سجل محادثاتك. حاول مرة تانية.',

  'chatbot.loadMoreError': 'معرفناش نحمّل محادثات إضافية.',

  'chatbot.conversationError': 'معرفناش نفتح المحادثة دي. حاول مرة تانية.',
};
