import type { LanguageCode } from "./types";

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishLabel: string;
  htmlLang: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "hi", nativeLabel: "हिन्दी", englishLabel: "Hindi", htmlLang: "hi" },
  { code: "hinglish", nativeLabel: "Hinglish", englishLabel: "Hinglish", htmlLang: "hi-Latn" },
  { code: "en", nativeLabel: "English", englishLabel: "English", htmlLang: "en" },
  { code: "mr", nativeLabel: "मराठी", englishLabel: "Marathi", htmlLang: "mr" },
  { code: "gu", nativeLabel: "ગુજરાતી", englishLabel: "Gujarati", htmlLang: "gu" },
  { code: "bn", nativeLabel: "বাংলা", englishLabel: "Bengali", htmlLang: "bn" },
  { code: "ta", nativeLabel: "தமிழ்", englishLabel: "Tamil", htmlLang: "ta" },
  { code: "te", nativeLabel: "తెలుగు", englishLabel: "Telugu", htmlLang: "te" },
  { code: "kn", nativeLabel: "ಕನ್ನಡ", englishLabel: "Kannada", htmlLang: "kn" },
  { code: "ml", nativeLabel: "മലയാളം", englishLabel: "Malayalam", htmlLang: "ml" },
  { code: "pa", nativeLabel: "ਪੰਜਾਬੀ", englishLabel: "Punjabi", htmlLang: "pa" },
  { code: "or", nativeLabel: "ଓଡ଼ିଆ", englishLabel: "Odia", htmlLang: "or" },
];

export interface TranslationStrings {
  brandSub: string;
  navBook: string;
  navCamps: string;
  navPolicy: string;
  navTrack: string;
  callNow: string;
  whatsappUs: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  perPersonNight: string;
  marketRateNote: string;
  ctaBookNow: string;
  ctaCheckStatus: string;
  samplePhotoBadge: string;
  scarcityLeft: string; // expects {count}
  scarcitySoldOut: string;
  scarcityChecking: string;
  trustTitle: string;
  trust1Title: string;
  trust1Desc: string;
  trust2Title: string;
  trust2Desc: string;
  trust3Title: string;
  trust3Desc: string;
  campsTitle: string;
  campsSubtitle: string;
  distanceFromTemple: string; // expects {m}
  capacityLabel: string; // expects {n}
  bookHeading: string;
  bookSubtitle: string;
  checkInLabel: string;
  nightsLabel: string;
  personsLabel: string;
  checkOutLabel: string;
  fullNameLabel: string;
  phoneLabel: string;
  whatsappLabel: string;
  whatsappHint: string;
  regNumberLabel: string;
  regOptional: string;
  officialRegLink: string;
  totalPayable: string;
  upfrontNote: string; // expects {pct}
  submitBookingBtn: string;
  submittingBtn: string;
  policyTitle: string;
  policyNoticeWeather: string;
  policyNoticeNoTent: string;
  policyNoticeOfficial: string;
  policyCheckInOut: string;
  inclusionsTitle: string;
  trackTitle: string;
  trackSubtitle: string;
  trackCodeLabel: string;
  trackPhoneLabel: string;
  trackSubmit: string;
  payTitle: string;
  payInstructionUpi: string;
  payScanQr: string;
  payUtrLabel: string;
  payUtrBtn: string;
  payRazorpayBtn: string;
  paySuccessPending: string;
  faqTitle: string;
  footerDisclaimer: string;
  languageLabel: string;
  notAvailableErr: string;
  adminLink: string;
}

const en: TranslationStrings = {
  brandSub: "Advance Tent Booking • Kedarnath",
  navBook: "Book Tent",
  navCamps: "Camps",
  navPolicy: "Refund Policy",
  navTrack: "Track Booking",
  callNow: "Call Now",
  whatsappUs: "WhatsApp",
  heroEyebrow: "Kedarnath Yatra 2027 • Direct Verified Camps",
  heroTitle: "Reach Kedarnath with your tent already booked.",
  heroSubtitle:
    "After a 16–18 km climb, don’t search for shelter in the dark and cold. Reserve a clean tent in advance, pay online, and walk straight to your camp once confirmed.",
  perPersonNight: "per person / night",
  marketRateNote: "Market rate is usually ₹1,500–₹2,500 per night",
  ctaBookNow: "Check Dates & Book",
  ctaCheckStatus: "Track Booking",
  samplePhotoBadge:
    "Sample visual — real 2027 season camp photos will be uploaded once camp opens",
  scarcityLeft: "Only {count} spots left for selected dates",
  scarcitySoldOut: "Sold out for selected dates. Try another date.",
  scarcityChecking: "Checking live camp availability…",
  trustTitle: "Why pilgrims book directly with us",
  trust1Title: "No fake claims",
  trust1Desc:
    "We do NOT sell helicopter tickets or government yatra registration. Use the official Uttarakhand portal for those.",
  trust2Title: "2-step verified confirmation",
  trust2Desc:
    "Your booking is marked confirmed only after the tent owner personally confirms availability. Then you receive their name & phone.",
  trust3Title: "Clear refund policy",
  trust3Desc:
    "If yatra halts due to weather/government orders, reschedule or get a refund. Direct phone support on every page.",
  campsTitle: "Partner camps near the temple",
  campsSubtitle: "Honest capacity, bedding details, and temple distance.",
  distanceFromTemple: "{m} m from temple",
  capacityLabel: "Up to {n} guests/night",
  bookHeading: "Reserve your Kedarnath tent",
  bookSubtitle:
    "Live availability updates automatically from partner camp capacity.",
  checkInLabel: "Check-in date",
  nightsLabel: "Nights",
  personsLabel: "Number of persons",
  checkOutLabel: "Check-out",
  fullNameLabel: "Full name",
  phoneLabel: "Mobile number (10 digits)",
  whatsappLabel: "WhatsApp number",
  whatsappHint: "Leave blank if same as mobile number",
  regNumberLabel: "Yatra registration number",
  regOptional: "Optional",
  officialRegLink: "Register on official Uttarakhand portal",
  totalPayable: "Total payable",
  upfrontNote: "Full booking payment ({pct}% online) reserves your request",
  submitBookingBtn: "Continue to Payment",
  submittingBtn: "Creating booking…",
  policyTitle: "Clear Refund & Booking Policy",
  policyNoticeWeather:
    "Weather / Government closure: Reschedule to another date or claim a refund.",
  policyNoticeNoTent:
    "Tent unavailable from our side: Full refund, or if an alternate actual room is arranged, refund adjusted against the actual room cost.",
  policyNoticeOfficial:
    "We only book tents — never helicopter tickets or government yatra registrations.",
  policyCheckInOut: "Check-in / Check-out",
  inclusionsTitle: "What’s included",
  trackTitle: "Track Your Booking",
  trackSubtitle:
    "No account needed. Enter your booking ID and registered mobile number.",
  trackCodeLabel: "Booking ID",
  trackPhoneLabel: "Registered mobile number",
  trackSubmit: "Check Status",
  payTitle: "Complete Payment",
  payInstructionUpi:
    "Scan this UPI QR or pay via any UPI app (GPay, PhonePe, Paytm), then enter your 12-digit UTR number below.",
  payScanQr: "UPI QR Code",
  payUtrLabel: "UPI Transaction ID / UTR",
  payUtrBtn: "Submit UTR for Verification",
  payRazorpayBtn: "Pay Securely via Razorpay",
  paySuccessPending:
    "Payment received / submitted! We are confirming directly with the tent owner and will send their name & phone on WhatsApp shortly.",
  faqTitle: "Common Questions",
  footerDisclaimer:
    "Private tent-booking service for Kedarnath pilgrims. Not affiliated with BKTC or Uttarakhand Government.",
  languageLabel: "Language",
  notAvailableErr: "Not enough spots left for selected dates.",
  adminLink: "Admin",
};

const hi: TranslationStrings = {
  brandSub: "केदारनाथ एडवांस टेंट बुकिंग",
  navBook: "टेंट बुक करें",
  navCamps: "कैंप देखें",
  navPolicy: "रिफंड नीति",
  navTrack: "बुकिंग स्थिति",
  callNow: "कॉल करें",
  whatsappUs: "व्हाट्सऐप",
  heroEyebrow: "केदारनाथ यात्रा 2027 • भरोसेमंद टेंट कैंप",
  heroTitle: "केदारनाथ पहुँचने से पहले अपना टेंट पक्का रखें।",
  heroSubtitle:
    "16–18 किमी की चढ़ाई के बाद रात और ठंड में जगह ढूँढने की चिंता खत्म। पहले से टेंट बुक करें और कन्फर्म होते ही सीधे अपने कैंप पर पहुँचें।",
  perPersonNight: "प्रति व्यक्ति / रात",
  marketRateNote: "मार्केट में आमतौर पर ₹1,500–₹2,500 प्रति रात लगता है",
  ctaBookNow: "तारीख चुनें और बुक करें",
  ctaCheckStatus: "बुकिंग स्टेटस देखें",
  samplePhotoBadge:
    "सैंपल तस्वीर — सीजन खुलने पर असली 2027 कैंप फोटो अपलोड होंगी",
  scarcityLeft: "इन तारीखों पर सिर्फ {count} जगह बची हैं",
  scarcitySoldOut: "इन तारीखों पर जगह भर चुकी है। दूसरी तारीख चुनें।",
  scarcityChecking: "लाइव उपलब्धता देखी जा रही है…",
  trustTitle: "यात्री हम पर भरोसा क्यों करते हैं",
  trust1Title: "कोई फर्जी दावा नहीं",
  trust1Desc:
    "हम हेलीकॉप्टर टिकट या सरकारी यात्रा रजिस्ट्रेशन नहीं बेचते। वे केवल आधिकारिक पोर्टल से ही होते हैं।",
  trust2Title: "दो-चरणीय पक्की पुष्टि",
  trust2Desc:
    "टेंट वाले से खुद कन्फर्म करने के बाद ही बुकिंग पक्की की जाती है। तभी आपको उनका नाम और नंबर भेजा जाता है।",
  trust3Title: "साफ रिफंड नीति",
  trust3Desc:
    "मौसम या सरकारी आदेश से यात्रा रुकने पर तारीख बदलें या रिफंड पाएं। हर पेज पर सीधा कॉल बटन है।",
  campsTitle: "मंदिर के पास हमारे टेंट कैंप",
  campsSubtitle: "असली क्षमता, बिस्तर-कंबल की जानकारी और मंदिर से दूरी।",
  distanceFromTemple: "मंदिर से {m} मीटर",
  capacityLabel: "अधिकतम {n} यात्री / रात",
  bookHeading: "अपना केदारनाथ टेंट बुक करें",
  bookSubtitle: "उपलब्धता सीधे कैंप की असली सीटों से अपने-आप घटती है।",
  checkInLabel: "आने की तारीख (Check-in)",
  nightsLabel: "कितनी रात",
  personsLabel: "कितने लोग",
  checkOutLabel: "जाने की तारीख (Check-out)",
  fullNameLabel: "पूरा नाम",
  phoneLabel: "मोबाइल नंबर (10 अंक)",
  whatsappLabel: "व्हाट्सऐप नंबर",
  whatsappHint: "अगर मोबाइल नंबर ही है तो खाली छोड़ें",
  regNumberLabel: "यात्रा रजिस्ट्रेशन नंबर",
  regOptional: "वैकल्पिक",
  officialRegLink: "आधिकारिक उत्तराखंड पोर्टल पर रजिस्ट्रेशन करें",
  totalPayable: "कुल भुगतान राशि",
  upfrontNote: "पूरी बुकिंग राशि ({pct}% ऑनलाइन) से आपकी बुकिंग रिक्वेस्ट सुरक्षित होती है",
  submitBookingBtn: "भुगतान के लिए आगे बढ़ें",
  submittingBtn: "बुकिंग बन रही है…",
  policyTitle: "साफ रिफंड और बुकिंग नीति",
  policyNoticeWeather:
    "मौसम या सरकारी रोक: दूसरी तारीख लें या रिफंड प्राप्त करें।",
  policyNoticeNoTent:
    "हमारी ओर से टेंट न मिलने पर: पूरा रिफंड, या यदि दूसरा असली कमरा दिया जाता है तो उसकी वास्तविक लागत काटकर बाकी राशि वापस।",
  policyNoticeOfficial:
    "हम सिर्फ टेंट बुक करते हैं — हेलीकॉप्टर टिकट या सरकारी रजिस्ट्रेशन नहीं।",
  policyCheckInOut: "चेक-इन / चेक-आउट समय",
  inclusionsTitle: "टेंट में क्या मिलेगा",
  trackTitle: "अपनी बुकिंग की स्थिति देखें",
  trackSubtitle: "लॉगिन की जरूरत नहीं। बुकिंग आईडी और मोबाइल नंबर डालें।",
  trackCodeLabel: "बुकिंग आईडी",
  trackPhoneLabel: "रजिस्टर्ड मोबाइल नंबर",
  trackSubmit: "स्टेटस देखें",
  payTitle: "भुगतान पूरा करें",
  payInstructionUpi:
    "नीचे दिए UPI QR को स्कैन कर किसी भी UPI ऐप (GPay, PhonePe, Paytm) से भुगतान करें और 12 अंकों का UTR नंबर भरें।",
  payScanQr: "UPI QR कोड",
  payUtrLabel: "UPI ट्रांज़ैक्शन आईडी / UTR",
  payUtrBtn: "UTR सत्यापन के लिए भेजें",
  payRazorpayBtn: "Razorpay से सुरक्षित भुगतान करें",
  paySuccessPending:
    "भुगतान प्राप्त / सबमिट हुआ! हम टेंट वाले से कन्फर्म कर रहे हैं। पुष्टि होते ही व्हाट्सऐप पर उनका नाम और नंबर भेजा जाएगा।",
  faqTitle: "अक्सर पूछे जाने वाले सवाल",
  footerDisclaimer:
    "केदारनाथ यात्रियों के लिए निजी टेंट बुकिंग सेवा। BKTC या उत्तराखंड सरकार से संबद्ध नहीं है।",
  languageLabel: "भाषा",
  notAvailableErr: "चुनी गई तारीखों पर पर्याप्त जगह नहीं बची है।",
  adminLink: "एडमिन",
};

const hinglish: TranslationStrings = {
  brandSub: "Kedarnath Advance Tent Booking",
  navBook: "Tent Book Karein",
  navCamps: "Camps",
  navPolicy: "Refund Policy",
  navTrack: "Track Booking",
  callNow: "Call Karein",
  whatsappUs: "WhatsApp",
  heroEyebrow: "Kedarnath Yatra 2027 • Direct Partner Camps",
  heroTitle: "Kedarnath pahunchne se pehle apna tent pakka rakhein.",
  heroSubtitle:
    "16–18 km chadhai ke baad raat aur thand mein jagah dhundhne ki tension khatam. Pehle se tent book karein aur confirm hone par seedha apne camp jayein.",
  perPersonNight: "per person / night",
  marketRateNote: "Market rate aam taur par ₹1,500–₹2,500 per night hota hai",
  ctaBookNow: "Date Chunein & Book Karein",
  ctaCheckStatus: "Booking Status Dekhein",
  samplePhotoBadge:
    "Sample photo — season khulte hi asli 2027 camp photos upload hongi",
  scarcityLeft: "Is date par sirf {count} jagah bachi hai",
  scarcitySoldOut: "Is date par jagah bhar chuki hai. Dusri date chunein.",
  scarcityChecking: "Live jagah check ho rahi hai…",
  trustTitle: "Yatri humse kyun book karte hain",
  trust1Title: "Koi fake daava nahi",
  trust1Desc:
    "Hum helicopter ticket ya sarkari registration nahi bechte. Woh sirf official portal se hota hai.",
  trust2Title: "2-step pakka confirmation",
  trust2Desc:
    "Tent wale se confirm karne ke baad hi booking pakki hoti hai. Tabhi aapko unka naam aur number milta hai.",
  trust3Title: "Saaf refund policy",
  trust3Desc:
    "Mausam ya sarkari rok mein date badlein ya refund lein. Har page par seedha call button hai.",
  campsTitle: "Mandir ke paas hamare tent camps",
  campsSubtitle: "Asli capacity, bistar-kambal ki jaankari aur mandir se doori.",
  distanceFromTemple: "Mandir se {m} m",
  capacityLabel: "{n} log tak / night",
  bookHeading: "Apna Kedarnath tent book karein",
  bookSubtitle: "Bachi hui jagah real DB capacity se apne-aap update hoti hai.",
  checkInLabel: "Check-in date",
  nightsLabel: "Kitni raat",
  personsLabel: "Kitne bande",
  checkOutLabel: "Check-out",
  fullNameLabel: "Poora naam",
  phoneLabel: "Mobile number (10 digit)",
  whatsappLabel: "WhatsApp number",
  whatsappHint: "Mobile jaisa hi ho toh khali chhodein",
  regNumberLabel: "Yatra registration number",
  regOptional: "Optional",
  officialRegLink: "Official Uttarakhand portal par register karein",
  totalPayable: "Total payable",
  upfrontNote: "Poori booking payment ({pct}% online) se request reserve hoti hai",
  submitBookingBtn: "Payment ke liye aage badhein",
  submittingBtn: "Booking ban rahi hai…",
  policyTitle: "Saaf Refund & Booking Policy",
  policyNoticeWeather:
    "Mausam / sarkari rok: Dusri date lein ya refund paayein.",
  policyNoticeNoTent:
    "Humari galti se tent na mile: poora refund, ya agar actual room arrange hota hai toh uska actual kharcha kaat kar baaki wapas.",
  policyNoticeOfficial:
    "Sirf tent booking — helicopter ticket ya sarkari registration nahi.",
  policyCheckInOut: "Check-in / Check-out",
  inclusionsTitle: "Rate mein kya shamil hai",
  trackTitle: "Apni Booking Track Karein",
  trackSubtitle: "Login ki zaroorat nahi. Booking ID aur mobile number daalein.",
  trackCodeLabel: "Booking ID",
  trackPhoneLabel: "Registered mobile number",
  trackSubmit: "Status Dekhein",
  payTitle: "Payment Poora Karein",
  payInstructionUpi:
    "UPI QR scan karke GPay, PhonePe ya Paytm se pay karein, phir 12-digit UTR number niche daalein.",
  payScanQr: "UPI QR Code",
  payUtrLabel: "UPI Transaction ID / UTR",
  payUtrBtn: "UTR Verification ke liye bhejein",
  payRazorpayBtn: "Razorpay se Safe Pay Karein",
  paySuccessPending:
    "Payment mil gaya / submit hua! Ab hum tent wale se confirm kar rahe hain. Confirm hote hi WhatsApp par naam aur number aayega.",
  faqTitle: "Aam Sawal (FAQ)",
  footerDisclaimer:
    "Kedarnath yatriyon ke liye private tent booking service. BKTC ya Uttarakhand Sarkar se juda nahi hai.",
  languageLabel: "Bhasha",
  notAvailableErr: "Chuni gayi date par itni jagah available nahi hai.",
  adminLink: "Admin",
};

const mr: TranslationStrings = {
  ...en,
  brandSub: "केदारनाथ अ‍ॅडव्हान्स टेंट बुकिंग",
  navBook: "टेंट बुक करा",
  navCamps: "कॅम्प्स",
  navPolicy: "परतावा धोरण",
  navTrack: "बुकिंग स्थिती",
  callNow: "कॉल करा",
  whatsappUs: "व्हॉट्सअ‍ॅप",
  heroEyebrow: "केदारनाथ यात्रा २०२७ • विश्वासार्ह टेंट कॅम्प",
  heroTitle: "केदारनाथला पोहोचण्यापूर्वी तुमचा टेंट निश्चित करा.",
  heroSubtitle:
    "१६–१८ किमी चढाईनंतर रात्री आणि थंडीत निवारा शोधण्याची चिंता नको. आधीच टेंट बुक करा आणि निश्चित झाल्यावर थेट कॅम्पवर जा.",
  perPersonNight: "प्रति व्यक्ती / रात्र",
  marketRateNote: "बाजारभाव साधारण ₹१,५००–₹२,५०० प्रति रात्र असतो",
  ctaBookNow: "तारीख निवडा आणि बुक करा",
  ctaCheckStatus: "बुकिंग तपासा",
  scarcityLeft: "निवडलेल्या तारखांना फक्त {count} जागा शिल्लक",
  scarcitySoldOut: "या तारखांना सर्व जागा भरल्या आहेत.",
  bookHeading: "केदारनाथ टेंट बुक करा",
  submitBookingBtn: "पेमेंटसाठी पुढे जा",
  trackTitle: "तुमचे बुकिंग ट्रॅक करा",
  languageLabel: "भाषा",
};

const gu: TranslationStrings = {
  ...en,
  brandSub: "કેદારનાથ એડવાન્સ ટેન્ટ બુકિંગ",
  navBook: "ટેન્ટ બુક કરો",
  navCamps: "કેમ્પ્સ",
  navPolicy: "રિફંડ નીતિ",
  navTrack: "બુકિંગ સ્થિતિ",
  callNow: "કૉલ કરો",
  whatsappUs: "વૉટ્સઍપ",
  heroEyebrow: "કેદારનાથ યાત્રા ૨૦૨૭ • વિશ્વસનીય ટેન્ટ કેમ્પ",
  heroTitle: "કેદારનાથ પહોંચતા પહેલાં તમારો ટેન્ટ નક્કી કરો.",
  heroSubtitle:
    "૧૬–૧૮ કિમી ચઢાણ પછી રાત્રે અને ઠંડીમાં રહેવાની ચિંતા છોડો. પહેલેથી ટેન્ટ બુક કરો અને કન્ફર્મ થતાં સીધા કેમ્પ પર પહોંચો.",
  perPersonNight: "પ્રતિ વ્યક્તિ / રાત્રિ",
  marketRateNote: "બજાર ભાવ સામાન્ય રીતે ₹૧,૫૦૦–₹૨,૫૦૦ પ્રતિ રાત્રિ છે",
  ctaBookNow: "તારીખ પસંદ કરી બુક કરો",
  ctaCheckStatus: "બુકિંગ તપાસો",
  scarcityLeft: "પસંદ કરેલ તારીખે માત્ર {count} જગ્યા બાકી છે",
  scarcitySoldOut: "આ તારીખે જગ્યા ઉપલબ્ધ નથી.",
  bookHeading: "કેદારનાથ ટેન્ટ બુક કરો",
  submitBookingBtn: "ચુકવણી માટે આગળ વધો",
  trackTitle: "તમારું બુકિંગ ટ્રૅક કરો",
  languageLabel: "ભાષા",
};

const bn: TranslationStrings = {
  ...en,
  brandSub: "কেদারনাথ অগ্রিম টেন্ট বুকিং",
  navBook: "টেন্ট বুক করুন",
  navCamps: "ক্যাম্প",
  navPolicy: "রিফান্ড নীতি",
  navTrack: "বুকিং স্ট্যাটাস",
  callNow: "কল করুন",
  whatsappUs: "হোয়াটসঅ্যাপ",
  heroEyebrow: "কেদারনাথ যাত্রা ২০২৭ • যাচাইকৃত ক্যাম্প",
  heroTitle: "কেদারনাথ পৌঁছানোর আগেই আপনার টেন্ট নিশ্চিত করুন।",
  heroSubtitle:
    "১৬–১৮ কিমি চড়াইয়ের পর রাত ও ঠান্ডায় থাকার জায়গা খোঁজার চিন্তা নেই। আগে থেকেই টেন্ট বুক করুন এবং নিশ্চিত হলে সরাসরি ক্যাম্পে পৌঁছান।",
  perPersonNight: "জনপ্রতি / রাত",
  marketRateNote: "সাধারণত বাজার দর ₹১,৫০০–₹২,৫০০ প্রতি রাত",
  ctaBookNow: "তারিখ দেখুন ও বুক করুন",
  ctaCheckStatus: "বুকিং স্ট্যাটাস দেখুন",
  scarcityLeft: "এই তারিখে মাত্র {count}টি আসন বাকি",
  scarcitySoldOut: "এই তারিখে কোনো আসন ফাঁকা নেই।",
  bookHeading: "আপনার কেদারনাথ টেন্ট বুক করুন",
  submitBookingBtn: "পেমেন্টে এগিয়ে যান",
  trackTitle: "আপনার বুকিং ট্র্যাক করুন",
  languageLabel: "ভাষা",
};

const ta: TranslationStrings = {
  ...en,
  brandSub: "கேதார்நாத் முன்பதிவு கூடாரம்",
  navBook: "முன்பதிவு",
  navCamps: "முகாம்கள்",
  navPolicy: "திருப்பக் கொள்கை",
  navTrack: "நிலை அறிய",
  callNow: "அழைக்க",
  whatsappUs: "வாட்ஸ்அப்",
  heroEyebrow: "கேதார்நாத் யாத்திரை 2027 • நம்பகமான முகாம்கள்",
  heroTitle: "கேதார்நாத் செல்லும் முன்பே உங்கள் கூடாரத்தை உறுதி செய்யுங்கள்.",
  heroSubtitle:
    "16–18 கி.மீ ஏற்றத்திற்குப் பிறகு இரவிலும் குளிரிலும் இடம் தேட வேண்டியதில்லை. முன்கூட்டியே பதிவு செய்து உறுதி செய்யப்பட்ட பின் நேராக முகாமுக்குச் செல்லுங்கள்.",
  perPersonNight: "ஒரு நபர் / இரவு",
  marketRateNote: "சந்தை விலை பொதுவாக ₹1,500–₹2,500 / இரவு",
  ctaBookNow: "தேதி பார்த்து பதிவு செய்க",
  ctaCheckStatus: "முன்பதிவு நிலை",
  scarcityLeft: "இந்த தேதியில் {count} இடங்கள் மட்டுமே உள்ளன",
  scarcitySoldOut: "இந்த தேதியில் இடங்கள் இல்லை.",
  bookHeading: "கேதார்நாத் கூடாரம் முன்பதிவு",
  submitBookingBtn: "கட்டணத்திற்குத் தொடரவும்",
  trackTitle: "உங்கள் முன்பதிவை அறியுங்கள்",
  languageLabel: "மொழி",
};

const te: TranslationStrings = {
  ...en,
  brandSub: "కేదార్నాథ్ అడ్వాన్స్ టెంట్ బుకింగ్",
  navBook: "బుక్ చేయండి",
  navCamps: "క్యాంపులు",
  navPolicy: "రిఫండ్ పాలసీ",
  navTrack: "బుకింగ్ స్టేటస్",
  callNow: "కాల్ చేయండి",
  whatsappUs: "వాట్సాప్",
  heroEyebrow: "కేదార్నాథ్ యాత్ర 2027 • నమ్మకమైన క్యాంపులు",
  heroTitle: "కేదార్నాథ్ చేరుకునే ముందే మీ టెంట్ ఖాయం చేసుకోండి.",
  heroSubtitle:
    "16–18 కి.మీ ఎక్కిన తర్వాత రాత్రి చలిలో బస వెతకడం అవసరం లేదు. ముందుగానే టెంట్ బుక్ చేసి నిర్ధారణ తర్వాత నేరుగా క్యాంప్‌కు వెళ్లండి.",
  perPersonNight: "ఒకరికి / రాత్రి",
  marketRateNote: "మార్కెట్ ధర సాధారణంగా ₹1,500–₹2,500 / రాత్రి",
  ctaBookNow: "తేదీలు చూసి బుక్ చేయండి",
  ctaCheckStatus: "బుకింగ్ స్థితి చూడండి",
  scarcityLeft: "ఈ తేదీలలో కేవలం {count} స్థలాలు మాత్రమే మిగిలాయి",
  scarcitySoldOut: "ఈ తేదీలలో స్థలాలు ఖాళీగా లేవు.",
  bookHeading: "కేదార్నాథ్ టెంట్ బుకింగ్",
  submitBookingBtn: "చెల్లింపుకు కొనసాగండి",
  trackTitle: "మీ బుకింగ్‌ను ట్రాక్ చేయండి",
  languageLabel: "భాష",
};

const kn: TranslationStrings = {
  ...en,
  brandSub: "ಕೇದಾರನಾಥ ಮುಂಗಡ ಟೆಂಟ್ ಬುಕಿಂಗ್",
  navBook: "ಟೆಂಟ್ ಬುಕ್ ಮಾಡಿ",
  navCamps: "ಕ್ಯಾಂಪ್‌ಗಳು",
  navPolicy: "ಮರುಪಾವತಿ ನೀತಿ",
  navTrack: "ಬುಕಿಂಗ್ ಸ್ಥಿತಿ",
  callNow: "ಕರೆ ಮಾಡಿ",
  whatsappUs: "ವಾಟ್ಸಾಪ್",
  heroEyebrow: "ಕೇದಾರನಾಥ ಯಾತ್ರೆ 2027 • ವಿಶ್ವಾಸಾರ್ಹ ಕ್ಯಾಂಪ್‌ಗಳು",
  heroTitle: "ಕೇದಾರನಾಥ ತಲುಪುವ ಮುನ್ನವೇ ನಿಮ್ಮ ಟೆಂಟ್ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
  heroSubtitle:
    "16–18 ಕಿ.ಮೀ ಏರಿದ ನಂತರ ರಾತ್ರಿ ಮತ್ತು ಚಳಿಯಲ್ಲಿ ವಸತಿ ಹುಡುಕುವ ಚಿಂತೆ ಬೇಡ. ಮುಂಚಿತವಾಗಿ ಟೆಂಟ್ ಬುಕ್ ಮಾಡಿ ನೇರವಾಗಿ ಕ್ಯಾಂಪ್‌ಗೆ ತಲುಪಿ.",
  perPersonNight: "ಪ್ರತಿ ವ್ಯಕ್ತಿಗೆ / ರಾತ್ರಿ",
  marketRateNote: "ಸಾಮಾನ್ಯ ಮಾರುಕಟ್ಟೆ ದರ ₹1,500–₹2,500 / ರಾತ್ರಿ",
  ctaBookNow: "ದಿನಾಂಕ ನೋಡಿ ಬುಕ್ ಮಾಡಿ",
  ctaCheckStatus: "ಬುಕಿಂಗ್ ಸ್ಥಿತಿ ನೋಡಿ",
  scarcityLeft: "ಈ ದಿನಾಂಕಗಳಲ್ಲಿ ಕೇವಲ {count} ಸ್ಥಳಗಳು ಉಳಿದಿವೆ",
  scarcitySoldOut: "ಈ ದಿನಾಂಕಗಳಲ್ಲಿ ಸ್ಥಳಗಳು ಲಭ್ಯವಿಲ್ಲ.",
  bookHeading: "ಕೇದಾರನಾಥ ಟೆಂಟ್ ಬುಕಿಂಗ್",
  submitBookingBtn: "ಪಾವತಿಗೆ ಮುಂದುವರಿಯಿರಿ",
  trackTitle: "ನಿಮ್ಮ ಬುಕಿಂಗ್ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ",
  languageLabel: "ಭಾಷೆ",
};

const ml: TranslationStrings = {
  ...en,
  brandSub: "കേദാർനാഥ് അഡ്വാൻസ് ടെന്റ് ബുക്കിംഗ്",
  navBook: "ബുക്ക് ചെയ്യുക",
  navCamps: "ക്യാമ്പുകൾ",
  navPolicy: "റീഫണ്ട് നയം",
  navTrack: "ബുക്കിംഗ് നില",
  callNow: "വിളിക്കുക",
  whatsappUs: "വാട്സാപ്പ്",
  heroEyebrow: "കേദാർനാഥ് യാത്ര 2027 • വിശ്വസനീയ ക്യാമ്പുകൾ",
  heroTitle: "കേദാർനാഥിൽ എത്തുന്നതിന് മുൻപ് നിങ്ങളുടെ ടെന്റ് ഉറപ്പാക്കുക.",
  heroSubtitle:
    "16–18 കി.മീ കയറ്റത്തിന് ശേഷം രാത്രിയും തണുപ്പിലും താമസം അന്വേഷിക്കേണ്ട. മുൻകൂട്ടി ബുക്ക് ചെയ്ത് ഉറപ്പാക്കിയ ശേഷം നേരെ ക്യാമ്പിൽ എത്താം.",
  perPersonNight: "ഒരാൾക്ക് / രാത്രി",
  marketRateNote: "സാധാരണ നിരക്ക് ₹1,500–₹2,500 / രാത്രി",
  ctaBookNow: "തീയതി നോക്കി ബുക്ക് ചെയ്യുക",
  ctaCheckStatus: "ബുക്കിംഗ് നില കാണുക",
  scarcityLeft: "ഈ തീയതികളിൽ {count} ഇടങ്ങൾ മാത്രം ബാക്കി",
  scarcitySoldOut: "ഈ തീയതികളിൽ ഇടങ്ങൾ ലഭ്യമല്ല.",
  bookHeading: "കേദാർനാഥ് ടെന്റ് ബുക്കിംഗ്",
  submitBookingBtn: "പേയ്‌മെന്റിലേക്ക് തുടരുക",
  trackTitle: "നിങ്ങളുടെ ബുക്കിംഗ് ട്രാക്ക് ചെയ്യുക",
  languageLabel: "ഭാഷ",
};

const pa: TranslationStrings = {
  ...en,
  brandSub: "ਕੇਦਾਰਨਾਥ ਅਡਵਾਂਸ ਟੈਂਟ ਬੁਕਿੰਗ",
  navBook: "ਟੈਂਟ ਬੁੱਕ ਕਰੋ",
  navCamps: "ਕੈਂਪ",
  navPolicy: "ਰਿਫੰਡ ਨੀਤੀ",
  navTrack: "ਬੁਕਿੰਗ ਸਥਿਤੀ",
  callNow: "ਕਾਲ ਕਰੋ",
  whatsappUs: "ਵਟਸਐਪ",
  heroEyebrow: "ਕੇਦਾਰਨਾਥ ਯਾਤਰਾ 2027 • ਭਰੋਸੇਯੋਗ ਕੈਂਪ",
  heroTitle: "ਕੇਦਾਰਨਾਥ ਪਹੁੰਚਣ ਤੋਂ ਪਹਿਲਾਂ ਆਪਣਾ ਟੈਂਟ ਪੱਕਾ ਕਰੋ।",
  heroSubtitle:
    "16–18 ਕਿਲੋਮੀਟਰ ਚੜ੍ਹਾਈ ਤੋਂ ਬਾਅਦ ਰਾਤ ਤੇ ਠੰਡ ਵਿੱਚ ਥਾਂ ਲੱਭਣ ਦੀ ਚਿੰਤਾ ਖ਼ਤਮ। ਪਹਿਲਾਂ ਹੀ ਬੁੱਕ ਕਰੋ ਤੇ ਸਿੱਧਾ ਕੈਂਪ ਪਹੁੰਚੋ।",
  perPersonNight: "ਪ੍ਰਤੀ ਵਿਅਕਤੀ / ਰਾਤ",
  marketRateNote: "ਬਜ਼ਾਰੀ ਰੇਟ ਆਮ ਤੌਰ 'ਤੇ ₹1,500–₹2,500 ਪ੍ਰਤੀ ਰਾਤ ਹੁੰਦਾ ਹੈ",
  ctaBookNow: "ਤਾਰੀਖ਼ ਚੁਣੋ ਅਤੇ ਬੁੱਕ ਕਰੋ",
  ctaCheckStatus: "ਬੁਕਿੰਗ ਸਟੇਟਸ ਵੇਖੋ",
  scarcityLeft: "ਇਹਨਾਂ ਤਾਰੀਖਾਂ ਤੇ ਸਿਰਫ਼ {count} ਥਾਵਾਂ ਬਾਕੀ ਹਨ",
  scarcitySoldOut: "ਇਹਨਾਂ ਤਾਰੀਖਾਂ ਤੇ ਥਾਂ ਖ਼ਾਲੀ ਨਹੀਂ ਹੈ।",
  bookHeading: "ਕੇਦਾਰਨਾਥ ਟੈਂਟ ਬੁੱਕ ਕਰੋ",
  submitBookingBtn: "ਭੁਗਤਾਨ ਲਈ ਅੱਗੇ ਵਧੋ",
  trackTitle: "ਆਪਣੀ ਬੁਕਿੰਗ ਟ੍ਰੈਕ ਕਰੋ",
  languageLabel: "ਭਾਸ਼ਾ",
};

const or: TranslationStrings = {
  ...en,
  brandSub: "କେଦାରନାଥ ଅଗ୍ରିମ ଟେଣ୍ଟ ବୁକିଂ",
  navBook: "ବୁକ୍ କରନ୍ତୁ",
  navCamps: "କ୍ୟାମ୍ପ",
  navPolicy: "ରିଫଣ୍ଡ ନୀତି",
  navTrack: "ବୁକିଂ ସ୍ଥିତି",
  callNow: "କଲ୍ କରନ୍ତୁ",
  whatsappUs: "ହ୍ଵାଟସ୍‌ଆପ୍",
  heroEyebrow: "କେଦାରନାଥ ଯାତ୍ରା ୨୦୨୭ • ବିଶ୍ୱସନୀୟ କ୍ୟାମ୍ପ",
  heroTitle: "କେଦାରନାଥ ପହଞ୍ଚିବା ପୂର୍ବରୁ ଆପଣଙ୍କ ଟେଣ୍ଟ ନିଶ୍ଚିତ କରନ୍ତୁ।",
  heroSubtitle:
    "୧୬–୧୮ କିମି ଚଢ଼ାଣ ପରେ ରାତି ଓ ଥଣ୍ଡାରେ ରହିବା ଜାଗା ଖୋଜିବାର ଚିନ୍ତା ନାହିଁ। ଆଗରୁ ବୁକ୍ କରନ୍ତୁ ଏବଂ ସିଧା କ୍ୟାମ୍ପକୁ ଯାଆନ୍ତୁ।",
  perPersonNight: "ପ୍ରତି ବ୍ୟକ୍ତି / ରାତି",
  marketRateNote: "ବଜାର ଦର ସାଧାରଣତଃ ₹୧,୫୦୦–₹୨,୫୦୦ / ରାତି",
  ctaBookNow: "ତାରିଖ ବାଛି ବୁକ୍ କରନ୍ତୁ",
  ctaCheckStatus: "ବୁକିଂ ସ୍ଥିତି ଦେଖନ୍ତୁ",
  scarcityLeft: "ଏହି ତାରିଖରେ ମାତ୍ର {count}ଟି ସ୍ଥାନ ବାକି ଅଛି",
  scarcitySoldOut: "ଏହି ତାରିଖରେ ସ୍ଥାନ ଖାଲି ନାହିଁ।",
  bookHeading: "କେଦାରନାଥ ଟେଣ୍ଟ ବୁକିଂ",
  submitBookingBtn: "ପେମେଣ୍ଟ ପାଇଁ ଆଗକୁ ବଢ଼ନ୍ତୁ",
  trackTitle: "ଆପଣଙ୍କ ବୁକିଂ ଟ୍ରାକ୍ କରନ୍ତୁ",
  languageLabel: "ଭାଷା",
};

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en,
  hi,
  hinglish,
  mr,
  gu,
  bn,
  ta,
  te,
  kn,
  ml,
  pa,
  or,
};

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : ""
  );
}
