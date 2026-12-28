export type IndianLanguageCode =
  | 'en'
  | 'hi'
  | 'bn'
  | 'te'
  | 'mr'
  | 'ta'
  | 'ur'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'or'
  | 'pa'
  | 'as'
  | 'mai'
  | 'sat'
  | 'ks'
  | 'ne'
  | 'kok'
  | 'sd'
  | 'doi'
  | 'mni'
  | 'brx'
  | 'sa'
  | 'bho'
  | 'raj'
  | 'hne'
  | 'tcy'
  | 'lus'
  | 'kha'
  | 'trp';

export interface IndianLanguageMeta {
  code: IndianLanguageCode;
  englishName: string;
  nativeName: string;
  schedule: '8th Schedule' | 'Official / Administrative' | 'Regional';
  region: string;
}

export const INDIAN_LANGUAGES: IndianLanguageMeta[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', schedule: 'Official / Administrative', region: 'Pan-India' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', schedule: '8th Schedule', region: 'North & Central India' },
  { code: 'mr', englishName: 'Marathi', nativeName: 'मराठी', schedule: '8th Schedule', region: 'Maharashtra & Goa' },
  { code: 'bn', englishName: 'Bengali', nativeName: 'বাংলা', schedule: '8th Schedule', region: 'West Bengal & Tripura' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', schedule: '8th Schedule', region: 'Andhra Pradesh & Telangana' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', schedule: '8th Schedule', region: 'Tamil Nadu & Puducherry' },
  { code: 'ur', englishName: 'Urdu', nativeName: 'اردو', schedule: '8th Schedule', region: 'Pan-India / Telangana / UP / J&K' },
  { code: 'gu', englishName: 'Gujarati', nativeName: 'ગુજરાતી', schedule: '8th Schedule', region: 'Gujarat & Daman' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', schedule: '8th Schedule', region: 'Karnataka' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', schedule: '8th Schedule', region: 'Kerala & Lakshadweep' },
  { code: 'or', englishName: 'Odia', nativeName: 'ଓଡ଼ିଆ', schedule: '8th Schedule', region: 'Odisha' },
  { code: 'pa', englishName: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', schedule: '8th Schedule', region: 'Punjab & Chandigarh' },
  { code: 'as', englishName: 'Assamese', nativeName: 'অসমীয়া', schedule: '8th Schedule', region: 'Assam' },
  { code: 'mai', englishName: 'Maithili', nativeName: 'मैथिली', schedule: '8th Schedule', region: 'Bihar & Jharkhand' },
  { code: 'sat', englishName: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', schedule: '8th Schedule', region: 'Jharkhand, Odisha & WB' },
  { code: 'ks', englishName: 'Kashmiri', nativeName: 'कॉशुर / کٲشُر', schedule: '8th Schedule', region: 'Jammu & Kashmir' },
  { code: 'ne', englishName: 'Nepali', nativeName: 'नेपाली', schedule: '8th Schedule', region: 'Sikkim & Darjeeling' },
  { code: 'kok', englishName: 'Konkani', nativeName: 'कोंकणी', schedule: '8th Schedule', region: 'Goa & Konkan Coast' },
  { code: 'sd', englishName: 'Sindhi', nativeName: 'सिन्धी / سنڌي', schedule: '8th Schedule', region: 'Gujarat, Maharashtra & Rajasthan' },
  { code: 'doi', englishName: 'Dogri', nativeName: 'डोगरी', schedule: '8th Schedule', region: 'Jammu & Himachal' },
  { code: 'mni', englishName: 'Manipuri (Meitei)', nativeName: 'মৈতৈলোন্', schedule: '8th Schedule', region: 'Manipur' },
  { code: 'brx', englishName: 'Bodo', nativeName: "बर'", schedule: '8th Schedule', region: 'Assam (Bodoland)' },
  { code: 'sa', englishName: 'Sanskrit', nativeName: 'संस्कृतम्', schedule: '8th Schedule', region: 'Classical Pan-India' },
  { code: 'bho', englishName: 'Bhojpuri', nativeName: 'भोजपुरी', schedule: 'Regional', region: 'Eastern UP & Bihar' },
  { code: 'raj', englishName: 'Rajasthani', nativeName: 'राजस्थानी', schedule: 'Regional', region: 'Rajasthan' },
  { code: 'hne', englishName: 'Chhattisgarhi', nativeName: 'छत्तीसगढ़ी', schedule: 'Regional', region: 'Chhattisgarh' },
  { code: 'tcy', englishName: 'Tulu', nativeName: 'ತುಳು', schedule: 'Regional', region: 'Coastal Karnataka & Kasaragod' },
  { code: 'lus', englishName: 'Mizo', nativeName: 'Mizo ṭawng', schedule: 'Regional', region: 'Mizoram' },
  { code: 'kha', englishName: 'Khasi', nativeName: 'Ka Ktien Khasi', schedule: 'Regional', region: 'Meghalaya' },
  { code: 'trp', englishName: 'Kokborok', nativeName: 'Kokborok', schedule: 'Regional', region: 'Tripura' },
];

export type TranslationKey =
  | 'nav.dashboard'
  | 'nav.flow'
  | 'nav.map3d'
  | 'nav.wris'
  | 'nav.forecast'
  | 'nav.allocation'
  | 'nav.anomalies'
  | 'nav.reservoirs'
  | 'nav.consumers'
  | 'nav.alerts'
  | 'nav.reports'
  | 'nav.admin'
  | 'hdr.subtitle'
  | 'hdr.searchPlaceholder'
  | 'hdr.go'
  | 'hdr.liveFeed'
  | 'hdr.pauseFeed'
  | 'kpi.supplied'
  | 'kpi.demand'
  | 'kpi.reservoir'
  | 'kpi.efficiency'
  | 'kpi.zones'
  | 'kpi.alerts'
  | 'map.villagesTitle'
  | 'map.pinBtn'
  | 'wris.title'
  | 'wris.subtitle';

export const TRANSLATIONS: Record<IndianLanguageCode, Partial<Record<TranslationKey, string>>> = {
  en: {
    'nav.dashboard': 'Overview Dashboard',
    'nav.flow': 'Live Flow Monitoring',
    'nav.map3d': '3D Indian Water Map',
    'nav.wris': "India's Water Wealth (WRIS)",
    'nav.forecast': 'AI Demand Forecast',
    'nav.allocation': 'Smart Allocation',
    'nav.anomalies': 'Leakage & Anomalies',
    'nav.reservoirs': 'Reservoir Storage',
    'nav.consumers': 'Consumer Registry',
    'nav.alerts': 'Alert Centre',
    'nav.reports': 'Reports & Exports',
    'nav.admin': 'Administration',
    'hdr.subtitle': 'All-India Cities & Villages • Live Open-Meteo Hydrology, OSM Infrastructure & WRIS Records',
    'hdr.searchPlaceholder': 'City or village (e.g. Butibori, Nagpur)',
    'hdr.go': 'Go',
    'hdr.liveFeed': 'Resume Feed',
    'hdr.pauseFeed': 'Pause Feed',
    'kpi.supplied': 'Total Water Supplied',
    'kpi.demand': 'Total Consumer Demand',
    'kpi.reservoir': 'Available Reservoir Water',
    'kpi.efficiency': 'Distribution Efficiency',
    'kpi.zones': 'Monitored Supply Zones',
    'kpi.alerts': 'Abnormal-Flow Alerts',
    'map.villagesTitle': 'Nearby Villages & Townships',
    'map.pinBtn': 'Pin City/Village & Sync Hydrology',
    'wris.title': "India's Water Wealth — India-WRIS & Live Hydrology",
    'wris.subtitle': 'Official CWC / NCIWRD national water budget, river basins, and real-time Open-Meteo & OSM telemetry',
  },
  hi: {
    'nav.dashboard': 'मुख्य डैशबोर्ड',
    'nav.flow': 'लाइव जल प्रवाह निगरानी',
    'nav.map3d': '3D भारतीय जल मानचित्र',
    'nav.wris': 'भारत की जल संपदा (WRIS)',
    'nav.forecast': 'AI जल मांग पूर्वानुमान',
    'nav.allocation': 'स्मार्ट जल आवंटन',
    'nav.anomalies': 'रिसाव और असामान्यता जांच',
    'nav.reservoirs': 'जलाशय भंडारण',
    'nav.consumers': 'उपभोक्ता रजिस्ट्री',
    'nav.alerts': 'चेतावनी केंद्र',
    'nav.reports': 'रिपोर्ट और निर्यात',
    'nav.admin': 'प्रशासन सेटिंग्स',
    'hdr.subtitle': 'अखिल भारतीय शहर और गांव • लाइव जल विज्ञान, जलाशय और इंडिया-WRIS डेटा',
    'hdr.searchPlaceholder': 'शहर या गांव दर्ज करें (जैसे बुटीबोरी)',
    'hdr.go': 'खोजें',
    'hdr.liveFeed': 'लाइव शुरू करें',
    'hdr.pauseFeed': 'लाइव रोकें',
    'kpi.supplied': 'कुल जल आपूर्ति',
    'kpi.demand': 'कुल उपभोक्ता मांग',
    'kpi.reservoir': 'जलाशयों में उपलब्ध जल',
    'kpi.efficiency': 'वितरण दक्षता',
    'kpi.zones': 'निगरानी किए गए क्षेत्र',
    'kpi.alerts': 'असामान्य प्रवाह चेतावनियां',
    'map.villagesTitle': 'आसपास के गांव और कस्बे',
    'map.pinBtn': 'स्थान पिन करें और डेटा सिंक करें',
    'wris.title': 'भारत की जल संपदा — इंडिया-WRIS और लाइव जल विज्ञान',
    'wris.subtitle': 'CWC / NCIWRD राष्ट्रीय जल बजट, नदी बेसिन और रीयल-टाइम नदी प्रवाह डेटा',
  },
  mr: {
    'nav.dashboard': 'मुख्य डॅशबोर्ड',
    'nav.flow': 'थेट पाणी प्रवाह निरीक्षण',
    'nav.map3d': '3D भारतीय जल नकाशा',
    'nav.wris': 'भारताची जलसंपत्ती (WRIS)',
    'nav.forecast': 'AI पाणी मागणी अंदाज',
    'nav.allocation': 'स्मार्ट पाणी वाटप',
    'nav.anomalies': 'गळती व विसंगती शोध',
    'nav.reservoirs': 'जलाशय साठा',
    'nav.consumers': 'ग्राहक नोंदणी',
    'nav.alerts': 'सतर्कता केंद्र',
    'nav.reports': 'अहवाल आणि निर्यात',
    'nav.admin': 'प्रशासन सेटिंग्ज',
    'hdr.subtitle': 'संपूर्ण भारतातील शहरे व गावे • थेट हवामान, नदी प्रवाह आणि इंडिया-WRIS नोंदी',
    'hdr.searchPlaceholder': 'शहर किंवा गाव टाका (उदा. बुटीबोरी)',
    'hdr.go': 'शोधा',
    'kpi.supplied': 'एकूण पाणी पुरवठा',
    'kpi.demand': 'एकूण ग्राहक मागणी',
    'kpi.reservoir': 'जलाशयातील उपलब्ध पाणी',
    'kpi.efficiency': 'वितरण कार्यक्षमता',
    'kpi.zones': 'निरीक्षण केलेले विभाग',
    'kpi.alerts': 'असामान्य प्रवाह सूचना',
    'map.villagesTitle': 'जवळपासची गावे आणि वस्त्या',
    'map.pinBtn': 'गाव/शहर पिन करा आणि हवामान पहा',
    'wris.title': 'भारताची जलसंपत्ती — इंडिया-WRIS व थेट जलविज्ञान',
  },
  bn: {
    'nav.dashboard': 'সারসংক্ষেপ ড্যাশবোর্ড',
    'nav.flow': 'লাইভ জলপ্রবাহ পর্যবেক্ষণ',
    'nav.map3d': '3D ভারতীয় জল মানচিত্র',
    'nav.wris': 'ভারতের জলসম্পদ (WRIS)',
    'nav.forecast': 'AI চাহিদার পূর্বাভাস',
    'nav.allocation': 'স্মার্ট জল বণ্টন',
    'nav.anomalies': 'লিকেজ ও অসঙ্গতি',
    'nav.reservoirs': 'জলাধার সংরক্ষণ',
    'nav.consumers': 'গ্রাহক তালিকা',
    'nav.alerts': 'সতর্কতা কেন্দ্র',
    'nav.reports': 'রিপোর্ট ও এক্সপোর্ট',
    'nav.admin': 'প্রশাসন',
    'hdr.searchPlaceholder': 'শহর বা গ্রাম লিখুন',
    'hdr.go': 'খুঁজুন',
    'kpi.supplied': 'মোট জল সরবরাহ',
    'kpi.demand': 'মোট চাহিদা',
    'kpi.reservoir': 'জলাধারে উপলব্ধ জল',
    'map.villagesTitle': 'নিকটবর্তী গ্রাম ও জনপদ',
  },
  te: {
    'nav.dashboard': 'ప్రధాన డాష్‌బోర్డ్',
    'nav.flow': 'లైవ్ నీటి ప్రవాహ పర్యవేక్షణ',
    'nav.map3d': '3D భారత జల పటం',
    'nav.wris': 'భారత జల సంపద (WRIS)',
    'nav.forecast': 'AI నీటి డిమాండ్ అంచనా',
    'nav.allocation': 'స్మార్ట్ నీటి పంపిణీ',
    'nav.anomalies': 'లీకేజీ & అసాధారణ ప్రవాహం',
    'nav.reservoirs': 'జలాశయ నిల్వ',
    'nav.consumers': 'వినియోగదారుల రిజిస్ట్రీ',
    'nav.alerts': 'హెచ్చరిక కేంద్రం',
    'nav.reports': 'నివేదికలు',
    'nav.admin': 'నిర్వహణ',
    'hdr.searchPlaceholder': 'నగరం లేదా గ్రామం పేరు',
    'hdr.go': 'వెతకండి',
    'map.villagesTitle': 'సమీప గ్రామాలు',
  },
  ta: {
    'nav.dashboard': 'முதன்மை முகப்பு',
    'nav.flow': 'நேரடி நீர் ஓட்ட கண்காணிப்பு',
    'nav.map3d': '3D இந்திய நீர் வரைபடம்',
    'nav.wris': 'இந்திய நீர் வளம் (WRIS)',
    'nav.forecast': 'AI நீர் தேவை கணிப்பு',
    'nav.allocation': 'ஸ்மார்ட் நீர் பகிர்வு',
    'nav.anomalies': 'கசிவு மற்றும் மாறுபாடு',
    'nav.reservoirs': 'நீர்த்தேக்க இருப்பு',
    'nav.consumers': 'நுகர்வோர் பட்டியல்',
    'nav.alerts': 'எச்சரிக்கை மையம்',
    'nav.reports': 'அறிக்கைகள்',
    'nav.admin': 'நிர்வாகம்',
    'hdr.searchPlaceholder': 'நகரம் அல்லது கிராமம்',
    'hdr.go': 'தேடு',
    'map.villagesTitle': 'அருகிலுள்ள கிராமங்கள்',
  },
  ur: {
    'nav.dashboard': 'مرکزی ڈیش بورڈ',
    'nav.flow': 'لائیو پانی بہاؤ کی نگرانی',
    'nav.map3d': '3D ہندوستانی آبی نقشہ',
    'nav.wris': 'ہندوستان کی آبی دولت (WRIS)',
    'nav.forecast': 'AI پانی طلب کی پیشگوئی',
    'nav.allocation': 'اسمارٹ پانی کی تقسیم',
    'nav.anomalies': 'لیکیج اور بے قاعدگی',
    'nav.reservoirs': 'آبی ذخائر',
    'nav.consumers': 'صارفین کی فہرست',
    'nav.alerts': 'الرٹ سینٹر',
    'nav.reports': 'رپورٹس اور برآمدات',
    'nav.admin': 'انتظامیہ',
    'hdr.searchPlaceholder': 'شہر یا گاؤں درج کریں',
    'hdr.go': 'تلاش کریں',
    'map.villagesTitle': 'قریبی دیہات',
  },
  gu: {
    'nav.dashboard': 'મુખ્ય ડેશબોર્ડ',
    'nav.flow': 'લાઇવ પાણી પ્રવાહ મોનિટરિંગ',
    'nav.map3d': '3D ભારતીય જળ નકશો',
    'nav.wris': 'ભારતની જળ સંપત્તિ (WRIS)',
    'nav.forecast': 'AI પાણી માંગ આગાહી',
    'nav.allocation': 'સ્માર્ટ પાણી ફાળવણી',
    'nav.anomalies': 'લીકેજ અને વિસંગતતા',
    'nav.reservoirs': 'જળાશય સંગ્રહ',
    'nav.consumers': 'ગ્રાહક રજિસ્ટ્રી',
    'nav.alerts': 'ચેતવણી કેન્દ્ર',
    'nav.reports': 'અહેવાલો અને નિકાસ',
    'nav.admin': 'વહીવટ',
    'hdr.searchPlaceholder': 'શહેર અથવા ગામ લખો',
    'hdr.go': 'શોધો',
    'map.villagesTitle': 'નજીકના ગામડાં',
  },
  kn: {
    'nav.dashboard': 'ಮುಖ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    'nav.flow': 'ನೇರ ನೀರಿನ ಹರಿವು ಮೇಲ್ವಿಚಾರಣೆ',
    'nav.map3d': '3D ಭಾರತೀಯ ಜಲ ನಕ್ಷೆ',
    'nav.wris': 'ಭಾರತದ ಜಲ ಸಂಪತ್ತು (WRIS)',
    'nav.forecast': 'AI ನೀರಿನ ಬೇಡಿಕೆ ಮುನ್ಸೂಚನೆ',
    'nav.allocation': 'ಸ್ಮಾರ್ಟ್ ನೀರು ಹಂಚಿಕೆ',
    'nav.anomalies': 'ಸೋರಿಕೆ ಮತ್ತು ಅಸಹಜ ಹರಿವು',
    'nav.reservoirs': 'ಜಲಾಶಯ ಸಂಗ್ರಹ',
    'nav.consumers': 'ಗ್ರಾಹಕರ ಪಟ್ಟಿ',
    'nav.alerts': 'ಎಚ್ಚರಿಕೆ ಕೇಂದ್ರ',
    'nav.reports': 'ವರದಿಗಳು',
    'nav.admin': 'ಆಡಳಿತ',
    'hdr.searchPlaceholder': 'ನಗರ ಅಥವಾ ಗ್ರಾಮ ನಮೂದಿಸಿ',
    'hdr.go': 'ಹುಡುಕಿ',
    'map.villagesTitle': 'ಹತ್ತಿರದ ಗ್ರಾಮಗಳು',
  },
  ml: {
    'nav.dashboard': 'പ്രധാന ഡാഷ്‌ബോർഡ്',
    'nav.flow': 'തത്സമയ ജലപ്രവാഹ നിരീക്ഷണം',
    'nav.map3d': '3D ഇന്ത്യൻ ജല ഭൂപടം',
    'nav.wris': 'ഇന്ത്യയുടെ ജലസമ്പത്ത് (WRIS)',
    'nav.forecast': 'AI ജല ആവശ്യകത പ്രവചനം',
    'nav.allocation': 'സ്മാർട്ട് ജല വിതരണം',
    'nav.anomalies': 'ചോർച്ചയും അപാകതകളും',
    'nav.reservoirs': 'ജലസംഭരണി നിലവാരം',
    'nav.consumers': 'ഉപഭോക്തൃ രജിസ്ട്രി',
    'nav.alerts': 'അലേർട്ട് സെന്റർ',
    'nav.reports': 'റിപ്പോർട്ടുകൾ',
    'nav.admin': 'ഭരണം',
    'hdr.searchPlaceholder': 'നഗരം അല്ലെങ്കിൽ ഗ്രാമം',
    'hdr.go': 'തിരയുക',
    'map.villagesTitle': 'സമീപ ഗ്രാമങ്ങൾ',
  },
  or: {
    'nav.dashboard': 'ମୁଖ୍ୟ ଡ୍ୟାସବୋର୍ଡ',
    'nav.flow': 'ଲାଇଭ୍ ଜଳ ପ୍ରବାହ ନଜର',
    'nav.map3d': '3D ଭାରତୀୟ ଜଳ ମାନଚିତ୍ର',
    'nav.wris': 'ଭାରତର ଜଳ ସମ୍ପଦ (WRIS)',
    'nav.forecast': 'AI ଜଳ ଚାହିଦା ପୂର୍ବାନୁମାନ',
    'nav.allocation': 'ସ୍ମାର୍ଟ ଜଳ ବଣ୍ଟନ',
    'nav.anomalies': 'ଲିକେଜ୍ ଏବଂ ଅସ୍ୱାଭାବିକତା',
    'nav.reservoirs': 'ଜଳଭଣ୍ଡାର ସଂରକ୍ଷଣ',
    'nav.consumers': 'ଉପଭୋକ୍ତା ତାଲିକା',
    'nav.alerts': 'ସତର୍କତା କେନ୍ଦ୍ର',
    'nav.reports': 'ରିପୋର୍ଟ',
    'nav.admin': 'ପ୍ରଶାସନ',
    'hdr.searchPlaceholder': 'ସହର କିମ୍ବା ଗ୍ରାମ',
    'hdr.go': 'ଖୋଜନ୍ତୁ',
    'map.villagesTitle': 'ନିକଟସ୍ଥ ଗ୍ରାମଗୁଡ଼ିକ',
  },
  pa: {
    'nav.dashboard': 'ਮੁੱਖ ਡੈਸ਼ਬੋਰਡ',
    'nav.flow': 'ਲਾਈਵ ਪਾਣੀ ਵਹਾਅ ਨਿਗਰਾਨੀ',
    'nav.map3d': '3D ਭਾਰਤੀ ਜਲ ਨਕਸ਼ਾ',
    'nav.wris': 'ਭਾਰਤ ਦੀ ਜਲ ਦੌਲਤ (WRIS)',
    'nav.forecast': 'AI ਪਾਣੀ ਮੰਗ ਭਵਿੱਖਬਾਣੀ',
    'nav.allocation': 'ਸਮਾਰਟ ਪਾਣੀ ਵੰਡ',
    'nav.anomalies': 'ਲੀਕੇਜ ਅਤੇ ਅਸਧਾਰਨ ਵਹਾਅ',
    'nav.reservoirs': 'ਜਲ ਭੰਡਾਰ',
    'nav.consumers': 'ਖਪਤਕਾਰ ਸੂਚੀ',
    'nav.alerts': 'ਚੇਤਾਵਨੀ ਕੇਂਦਰ',
    'nav.reports': 'ਰਿਪੋਰਟਾਂ',
    'nav.admin': 'ਪ੍ਰਸ਼ਾਸਨ',
    'hdr.searchPlaceholder': 'ਸ਼ਹਿਰ ਜਾਂ ਪਿੰਡ ਲਿਖੋ',
    'hdr.go': 'ਖੋਜੋ',
    'map.villagesTitle': 'ਨੇੜਲੇ ਪਿੰਡ',
  },
  as: {
    'nav.dashboard': 'মুখ্য ডেশ্বব’ৰ্ড',
    'nav.flow': 'লাইভ পানী প্ৰবাহ নিৰীক্ষণ',
    'nav.map3d': '3D ভাৰতীয় জল মানচিত্ৰ',
    'nav.wris': 'ভাৰতৰ জল সম্পদ (WRIS)',
    'nav.forecast': 'AI চাহিদা পূৰ্বাভাস',
    'nav.allocation': 'স্মাৰ্ট পানী বিতৰণ',
    'nav.reservoirs': 'জলাধাৰ সংৰক্ষণ',
    'nav.alerts': 'সতৰ্কতা কেন্দ্ৰ',
    'hdr.searchPlaceholder': 'চহৰ বা গাঁও লিখক',
    'hdr.go': 'বিচাৰক',
    'map.villagesTitle': 'ওচৰৰ গাঁওসমূহ',
  },
  mai: {
    'nav.dashboard': 'मुख्य डैशबोर्ड',
    'nav.flow': 'लाइव जल प्रवाह निगरानी',
    'nav.map3d': '3D भारतीय जल मानचित्र',
    'nav.wris': 'भारतक जल संपदा (WRIS)',
    'nav.forecast': 'AI मांग पूर्वानुमान',
    'nav.allocation': 'स्मार्ट जल आवंटन',
    'nav.reservoirs': 'जलाशय भंडारण',
    'nav.alerts': 'चेतावनी केंद्र',
    'hdr.go': 'ताकू',
    'map.villagesTitle': 'लगक गाम सभ',
  },
  sat: {
    'nav.dashboard': 'ᱢᱩᱬᱩᱛ ᱰᱮᱥᱵᱳᱨᱰ',
    'nav.flow': 'ᱞᱟᱭᱤᱵᱷ ᱫᱟᱜ ᱞᱤᱸᱜᱤᱱ ᱧᱮᱞ',
    'nav.map3d': '3D ᱥᱤᱧᱚᱛ ᱫᱟᱜ ᱱᱚᱠᱥᱟ',
    'nav.wris': 'ᱥᱤᱧᱚᱛ ᱨᱮᱭᱟᱜ ᱫᱟᱜ ᱥᱚᱢᱯᱚᱛᱤ (WRIS)',
    'nav.reservoirs': 'ᱫᱟᱜ ᱡᱚᱜᱟᱣ ᱴᱷᱟᱶ',
    'map.villagesTitle': 'ᱥᱩᱨ ᱨᱮᱭᱟᱜ ᱟᱹᱛᱩ ᱠᱚ',
  },
  ks: {
    'nav.dashboard': 'مرکزی ڈیش بورڈ',
    'nav.map3d': '3D ہندوستانی آبی نقشہ',
    'nav.wris': 'ہندوستانچ آب دولت (WRIS)',
    'nav.reservoirs': 'آبی ذخائر',
    'map.villagesTitle': 'قریبی گام',
  },
  ne: {
    'nav.dashboard': 'मुख्य ड्यासबोर्ड',
    'nav.flow': 'प्रत्यक्ष जल प्रवाह अनुगमन',
    'nav.map3d': '3D भारतीय जल नक्सा',
    'nav.wris': 'भारतको जल सम्पदा (WRIS)',
    'nav.forecast': 'AI जल माग पूर्वानुमान',
    'nav.allocation': 'स्मार्ट जल वितरण',
    'nav.reservoirs': 'जलाशय भण्डारण',
    'nav.alerts': 'चेतावनी केन्द्र',
    'hdr.go': 'खोज्नुहोस्',
    'map.villagesTitle': 'नजिकका गाउँहरू',
  },
  kok: {
    'nav.dashboard': 'मुखेल डॅशबोर्ड',
    'nav.flow': 'थेट उदक प्रवाह निरीक्षण',
    'nav.map3d': '3D भारतीय उदक नकाशा',
    'nav.wris': 'भारताची उदक संपत्ती (WRIS)',
    'nav.reservoirs': 'जलाशय सांठो',
    'map.villagesTitle': 'लागसारचीं गांवां',
  },
  sd: {
    'nav.dashboard': 'مکيه ڊيش بورڊ / मुख्य डैशबोर्ड',
    'nav.map3d': '3D ڀارت پاڻي نقشو',
    'nav.wris': 'ڀارت جي پاڻي دولت (WRIS)',
    'nav.reservoirs': 'پاڻي جا ذخيرا',
  },
  doi: {
    'nav.dashboard': 'मुक्ख डैशबोर्ड',
    'nav.flow': 'लाइव पानी ब्हाऽ निगरानी',
    'nav.map3d': '3D भारतीय जल नक्शा',
    'nav.wris': 'भारत दी जल संपदा (WRIS)',
    'nav.reservoirs': 'जलाशय भंडार',
    'map.villagesTitle': 'नेड़ले ग्रां',
  },
  mni: {
    'nav.dashboard': 'মরুওইবা দেসবোর্দ',
    'nav.flow': 'লাইভ ঈশিং চেনবা য়েংশিনবা',
    'nav.map3d': '3D ভারতকী ঈশিং মেপ',
    'nav.wris': 'ভারতকী ঈশিং লন (WRIS)',
    'nav.reservoirs': 'ঈশিং থমফম',
    'map.villagesTitle': 'মনাক নকপা খুঙ্গংশিং',
  },
  brx: {
    'nav.dashboard': 'गाहाय देसबर्ड',
    'nav.flow': 'लाइभ दै बोहैनाय नायबिजिरनाय',
    'nav.map3d': '3D भारत दै मेप',
    'nav.wris': 'भारतनि दै सम्पद (WRIS)',
    'nav.reservoirs': 'दै दोनथुमसालि',
    'map.villagesTitle': 'खाथिनि गामिफोर',
  },
  sa: {
    'nav.dashboard': 'मुख्य-फलकम्',
    'nav.flow': 'प्रत्यक्ष-जलप्रवाह-निरीक्षणम्',
    'nav.map3d': '3D भारत-जल-मानचित्रम्',
    'nav.wris': 'भारतस्य जलसम्पत्तिः (WRIS)',
    'nav.forecast': 'कृत्रिमबुद्धि-जलमांग-पूर्वानुमानम्',
    'nav.allocation': 'चतुर-जल-वितरणम्',
    'nav.anomalies': 'स्राव-विसंगति-शोधनम्',
    'nav.reservoirs': 'जलाशय-सङ्ग्रहः',
    'nav.consumers': 'उपभोक्तृ-पञ्जिका',
    'nav.alerts': 'सचेतना-केन्द्रम्',
    'nav.reports': 'प्रतिवेदनानि',
    'nav.admin': 'प्रशासनम्',
    'hdr.go': 'अन्विष्यताम्',
    'map.villagesTitle': 'समीपस्थ-ग्रामाः',
  },
  bho: {
    'nav.dashboard': 'मुख्य डैशबोर्ड',
    'nav.flow': 'लाइव पानी बहाव जांच',
    'nav.map3d': '3D भारत पानी नक्शा',
    'nav.wris': 'भारत के जल संपदा (WRIS)',
    'nav.reservoirs': 'जलाशय भंडार',
    'map.villagesTitle': 'आसपास के गांव',
  },
  raj: {
    'nav.dashboard': 'मुख डैशबोर्ड',
    'nav.flow': 'लाइव पाणी री जांच',
    'nav.map3d': '3D भारत पाणी नक्शो',
    'nav.wris': 'भारत री जल संपदा (WRIS)',
    'nav.reservoirs': 'जलाशय भंडार',
    'map.villagesTitle': 'नेड़ला गांव',
  },
  hne: {
    'nav.dashboard': 'मुखिया डैशबोर्ड',
    'nav.flow': 'लाइव पानी बहाव देखरेख',
    'nav.map3d': '3D भारत पानी नक्शा',
    'nav.wris': 'भारत के जल संपदा (WRIS)',
    'nav.reservoirs': 'बांध अउ जलाशय',
    'map.villagesTitle': 'आसपास के गांव मन',
  },
  tcy: {
    'nav.dashboard': 'ಮುಖ್ಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    'nav.flow': 'ಲೈವ್ ನೀರ್ ಪೋರು ಪರೀಕ್ಷೆ',
    'nav.map3d': '3D ಭಾರತ ನೀರ್ ನಕ್ಷೆ',
    'nav.wris': 'ಭಾರತದ ನೀರ್ ಸಂಪತ್ತ್ (WRIS)',
    'nav.reservoirs': 'ಜಲಾಶಯ ಸಂಗ್ರಹ',
    'map.villagesTitle': 'ಕೈತಲ್ದ ಊರುಲು',
  },
  lus: {
    'nav.dashboard': 'Dashboard Pui',
    'nav.flow': 'Tui Luang Enkawlna',
    'nav.map3d': '3D India Tui Map',
    'nav.wris': 'India Tui Hausakna (WRIS)',
    'nav.reservoirs': 'Tui Khawlna',
    'map.villagesTitle': 'Khaw Chhehvelte',
  },
  kha: {
    'nav.dashboard': 'Ka Dashboard Kongsan',
    'nav.flow': 'Ka Jingkhmih Um Ba Im',
    'nav.map3d': '3D India Map Um',
    'nav.wris': 'Ka Spah Um India (WRIS)',
    'nav.reservoirs': 'Ki Thliew Um',
    'map.villagesTitle': 'Ki Shnong Marjan',
  },
  trp: {
    'nav.dashboard': 'Twipani Dashboard',
    'nav.flow': 'Live Twi Boirok Naimani',
    'nav.map3d': '3D India Twi Map',
    'nav.wris': 'Bharatni Twi Sakhon (WRIS)',
    'nav.reservoirs': 'Twi Kotor',
    'map.villagesTitle': 'Kwrwngni Kamirok',
  },
};

export function translate(lang: IndianLanguageCode, key: TranslationKey): string {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

export function getLanguageMeta(code: IndianLanguageCode): IndianLanguageMeta {
  return INDIAN_LANGUAGES.find((l) => l.code === code) || INDIAN_LANGUAGES[0];
}
