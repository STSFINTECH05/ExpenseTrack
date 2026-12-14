import React, { createContext, useContext, useState, useEffect } from 'react';

export const LANGUAGES = [
  {
    code: 'en',
    label: 'English',
    native: 'English',
    subtitle: 'Default International',
    flag: '🌐',
    greeting: 'Welcome to STS FINTECH Ledger',
  },
  {
    code: 'ta',
    label: 'Tamil',
    native: 'தமிழ்',
    subtitle: 'தமிழ்நாடு • Tamil Nadu',
    flag: '🇮🇳',
    greeting: 'எஸ்.டி.எஸ் ஃபின்டெக்-க்கு நல்வரவு!',
  },
  {
    code: 'hi',
    label: 'Hindi',
    native: 'हिन्दी',
    subtitle: 'भारत • National Language',
    flag: '🇮🇳',
    greeting: 'एसटीएस फिनटेक में आपका हार्दिक स्वागत है!',
  },
  {
    code: 'te',
    label: 'Telugu',
    native: 'తెలుగు',
    subtitle: 'ఆంధ్రప్రదేశ్ & తెలంగాణ',
    flag: '🇮🇳',
    greeting: 'STS ఫిన్‌టెక్‌కు స్వాగతం!',
  },
  {
    code: 'kn',
    label: 'Kannada',
    native: 'ಕನ್ನಡ',
    subtitle: 'ಕರ್ನಾಟಕ • Karnataka',
    flag: '🇮🇳',
    greeting: 'STS ಫಿನ್‌ಟೆಕ್‌ಗೆ ಸುಸ್ವಾಗತ!',
  },
  {
    code: 'ml',
    label: 'Malayalam',
    native: 'മലയാളം',
    subtitle: 'കേരളം • Kerala',
    flag: '🇮🇳',
    greeting: 'STS ഫിൻടെക്കിലേക്ക് സ്വാഗതം!',
  },
];

export const TRANSLATIONS = {
  en: {
    // Navigation / Tabs
    dashboard: 'Dashboard',
    financial_intelligence: 'Financial Intelligence',
    ai_financial_assistant: 'AI Financial Assistant',
    sidebar_income_expense: 'Income & Expense',
    expenses: 'Expenses',
    segregation: 'Expenses',
    split_collect: 'Split & Collect',
    goal_target: 'Goal Target',
    bills_reminders: 'Bill & Reminder',
    income_streams: 'Income Streams',
    live_worth: 'Live Worth',
    organisation_maintainer: 'Organisation Maintainer',
    reward: 'Reward',
    rewards: 'Reward',
    business_plan: 'Business Plan',
    business_plan_subtitle: 'Manage product inventory, buying/selling rates, VIP customer pricing, and live POS billing',
    tourist_travel_budget: 'Tourist & Travel Budget',
    tourist_travel_budget_subtitle: 'Plan group trip budgets, Day 1 to Day N famous places & local food, customize your notes, preview live, and download a PDF.',
    bp_total_products: 'TOTAL PRODUCTS',
    bp_inventory_value: 'INVENTORY VALUE (BUY COST)',
    bp_todays_revenue: "TODAY'S BILLING REVENUE",
    bp_net_profit: 'NET PROFIT EARNED',
    bp_add_product: 'Add Product',
    bp_regular_customer: 'Regular Customer',
    bp_favourite_customer: 'Favourite Customer',
    bp_complete_bill: 'Complete & Generate Bill',
    bp_recent_bills: 'Recent Bills & Sales History',
    reward_subtitle: 'Earn 3 points per search (up to 60 points / 20 searches daily) and redeem at 7,000 points',
    search_to_earn: 'SEARCH-TO-EARN',
    daily_reset: 'Daily reset',
    total_reward_points: 'Total Reward Points',
    todays_search_points: "Today's Search Points",
    todays_earned_points: "Today's Earned Points",
    search_points_label: 'Search points',
    module_visit_points_label: 'Module Visit points',
    daily_module_quests_title: 'Daily Module Check-In Quests (+5 Points Each Per Session)',
    daily_module_quests_subtitle: 'Visit any of the 12 core modules once per session every day to earn +5 reward points',
    earn_per_session_daily: 'Earn +5 points per session every day',
    claimed_plus_5: '✓ Claimed (+5 pts)',
    go_to_prefix: 'Go to',
    earn_plus_5_suffix: '(Earn +5)',
    modules_claimed_today: 'modules claimed today',
    claim_status: 'Claim Status',
    admin_gift_cards: 'Admin-Provided Gift Cards',
    claim_history: 'Claim History',
    recent_search_activity: 'Recent Search Activity',
    wallets: 'Wallets',
    contact_us: 'Contact Us',
    contact: 'Contact Us',
    settings: 'Settings',
    subscription_plan: 'Subscription plan',
    subscription: 'Subscription plan',

    // Top Header
    expense_tab: 'Expense',
    wallet_tab: 'Wallet',
    social_tab: 'Social',
    search_placeholder: 'Search transactions...',
    search_transactions: 'Search transactions...',
    notifications: 'Notifications',
    manage_account: 'Manage Account',
    profile_subtitle: 'Profile, password & theme',
    sign_out: 'Sign Out',
    sign_out_desc: 'Clear session & log out',
    active_session: 'Active Session',

    // Sidebar Subscription Badge
    plan: 'PLAN',
    days: 'DAYS',

    // Common Actions
    add: 'Add',
    edit: 'Edit',
    delete: 'Delete',
    save_changes: 'Save Changes',
    cancel: 'Cancel',
    sync: 'Sync',
    filter: 'Filter',
    search: 'Search',
    all: 'All',

    // Dashboard
    upload_statement: 'Upload Last 12 Months Bank Statement',
    upload_desc: 'Automated transaction extraction for all recognized banks',
    total_income: 'Total Income',
    total_expenses: 'Total Expenses',
    monthly_savings: 'Monthly Savings',
    net_worth: 'Net Worth',

    // Organisation Maintainer
    org_title: 'Organisation Maintainer',
    org_subtitle: 'Staff & employee directory, payroll structures, allowances, and departmental expenses',
    add_staff: 'Add Staff / Employee',
    total_headcount: 'TOTAL HEADCOUNT',
    base_payroll: 'BASE PAYROLL',
    allowances_extra: 'ALLOWANCES & EXTRA',
    total_net_outflow: 'TOTAL NET OUTFLOW',
    members_count: 'Members',
    cat_all: 'All',
    cat_faculty: 'Faculty',
    cat_admin: 'Administrative Staff',
    cat_tech: 'Technical Staff',
    cat_support: 'Support Employee',
    th_staff: 'Staff / Employee',
    th_category_role: 'Category & Role',
    th_base_salary: 'Base Salary',
    th_additional_comp: 'Additional Comp',
    th_expense_claim: 'Expense / Claim',
    th_net_payout: 'Net Monthly Payout',
    th_actions: 'Actions',
    no_staff_found: 'No staff or employee records found matching your filters.',

    // Settings Page
    settings_title: 'Settings & Preferences',
    settings_desc: 'Configure your personal profile identity, workspace visual theme, and mother tongue language.',
    profile_info: 'Profile Information',
    profile_desc: 'View and update your personal credentials and ledger account',
    edit_profile: 'Edit Profile',
    full_name: 'Full Name',
    age: 'Age',
    email: 'Gmail / Email',
    password: 'Password',
    theme_preference: 'Theme Preference',
    theme_desc: 'Toggle dynamically between clean light canvas and dark obsidian mode',
    light_mode: 'Light Mode',
    dark_mode: 'Dark Mode',
    language_selector: 'Language Selector (Mother Tongue Support)',
    language_desc: 'Choose your mother tongue language for native script recognition and localization',
    localized_greeting: 'Localized Greeting',
    quick_select_lang: 'Quick Select Mother Tongue',

    // Landing Page
    landing_about: 'About',
    landing_sign_in: 'Sign In',
    landing_get_started: 'Get Started',
    landing_tagline: 'Smart tracking. Collaborative splits. Effortless wealth.',
    landing_video_title: 'How Everyday Expense Tracking Empowers the Common Man',
    landing_video_badge: 'FINANCIAL LITERACY MASTERCLASS',
    landing_video_title_line1: 'How Everyday Expense Tracking',
    landing_video_title_line2: 'Empowers the Common Man',
    landing_video_subtitle: 'Simple Day-to-Day Budgeting • Zero Circular Debt • Financial Freedom',
    landing_poster_outflow_label: 'Daily Outflow Tracking',
    landing_poster_outflow_badge: '✓ 100% Accounted & Segregated',
    landing_poster_savings_label: 'Net Monthly Savings',
    landing_poster_savings_badge: '↑ 32% Hidden Leaks Eliminated',
    landing_video_unsupported: 'Your browser does not support the video tag.',
  },
  ta: {
    // Navigation / Tabs
    dashboard: 'டாஷ்போர்டு',
    financial_intelligence: 'நிதி நுண்ணறிவு',
    ai_financial_assistant: 'AI நிதி உதவியாளர்',
    expenses: 'செலவுகள்',
    segregation: 'செலவுகள்',
    split_collect: 'பகிர்ந்து வசூலி',
    goal_target: 'இலக்கு நோக்கம்',
    bills_reminders: 'ரசீது & நினைவூட்டல்',
    income_streams: 'வருமான வழிகள்',
    live_worth: 'நேரலை மதிப்பு',
    organisation_maintainer: 'நிறுவன பராமரிப்பாளர்',
    reward: 'வெகுமதி',
    rewards: 'வெகுமதி',
    business_plan: 'வணிகத் திட்டம்',
    business_plan_subtitle: 'தயாரிப்பு இருப்பு, வாங்கும்/விற்கும் விலை, விருப்ப வாடிக்கையாளர் விலை மற்றும் நேரடி POS பில்லிங்கை நிர்வகிக்கவும்',
    tourist_travel_budget: 'சுற்றுலா & பயண பட்ஜெட்',
    tourist_travel_budget_subtitle: 'குழு பயண பட்ஜெட்டுகள், நாள் வாரியான பிரபல இடங்கள் & உணவுத் திட்டம், தனிப்பயன் குறிப்புகள் மற்றும் PDF பதிவிறக்கம்.',
    bp_total_products: 'மொத்த தயாரிப்புகள்',
    bp_inventory_value: 'இருப்பு மதிப்பு (வாங்கும் விலை)',
    bp_todays_revenue: 'இன்றைய பில்லிங் வருவாய்',
    bp_net_profit: 'ஈட்டிய நிகர லாபம்',
    bp_add_product: 'தயாரிப்பைச் சேர்',
    bp_regular_customer: 'சாதாரண வாடிக்கையாளர்',
    bp_favourite_customer: 'விருப்ப வாடிக்கையாளர்',
    bp_complete_bill: 'பில்லை முடித்து உருவாக்கவும்',
    bp_recent_bills: 'சமீபத்திய பில்கள் & விற்பனை வரலாறு',
    reward_subtitle: 'ஒவ்வொரு தேடலுக்கும் 3 புள்ளிகள் பெறுங்கள் (தினசரி 60 புள்ளிகள் / 20 தேடல்கள் வரை) மற்றும் 7,000 புள்ளிகளில் மீட்டெடுக்கவும்',
    search_to_earn: 'தேடல்-மூலம்-சம்பாதிக்க',
    daily_reset: 'தினசரி மீட்டமைப்பு',
    total_reward_points: 'மொத்த வெகுமதி புள்ளிகள்',
    todays_search_points: 'இன்றைய தேடல் புள்ளிகள்',
    todays_earned_points: 'இன்று பெற்ற புள்ளிகள்',
    search_points_label: 'தேடல் புள்ளிகள்',
    module_visit_points_label: 'தொகுதி வருகை புள்ளிகள்',
    daily_module_quests_title: 'தினசரி தொகுதி வருகை பணிகள் (ஒரு அமர்வுக்கு +5 புள்ளிகள்)',
    daily_module_quests_subtitle: 'தினமும் ஒரு அமர்வில் 12 முக்கிய தொகுதிகளையும் பார்வையிட்டு +5 வெகுமதி புள்ளிகள் பெறுங்கள்',
    earn_per_session_daily: 'ஒவ்வொரு நாளும் ஒரு அமர்வுக்கு +5 புள்ளிகள் பெறுங்கள்',
    claimed_plus_5: '✓ பெறப்பட்டது (+5 புள்ளிகள்)',
    go_to_prefix: 'செல்லவும்:',
    earn_plus_5_suffix: '(+5 பெறுக)',
    modules_claimed_today: 'தொகுதிகள் இன்று பெறப்பட்டன',
    claim_status: 'கோரிக்கை நிலை',
    admin_gift_cards: 'நிர்வாகி வழங்கும் பரிசு அட்டைகள்',
    claim_history: 'கோரிக்கை வரலாறு',
    recent_search_activity: 'சமீபத்திய தேடல் செயல்பாடு',
    wallets: 'பணப்பைகள்',
    contact_us: 'எங்களை தொடர்பு கொள்ள',
    contact: 'எங்களை தொடர்பு கொள்ள',
    settings: 'அமைப்புகள்',
    subscription_plan: 'சந்தா திட்டம்',
    subscription: 'சந்தா திட்டம்',

    // Top Header
    expense_tab: 'செலவு',
    wallet_tab: 'பணப்பை',
    social_tab: 'சமூகம்',
    search_placeholder: 'பரிவர்த்தனைகளைத் தேடவும்...',
    search_transactions: 'பரிவர்த்தனைகளைத் தேடவும்...',
    notifications: 'அறிவிப்புகள்',
    manage_account: 'கணக்கை நிர்வகிக்கவும்',
    profile_subtitle: 'சுயவிவரம், கடவுச்சொல் & தீம்',
    sign_out: 'வெளியேறு',
    sign_out_desc: 'அமர்வை அழித்து வெளியேறவும்',
    active_session: 'செயலில் உள்ள அமர்வு',

    // Sidebar Subscription Badge
    plan: 'திட்டம்',
    days: 'நாட்கள்',

    // Common Actions
    add: 'சேர்க்க',
    edit: 'திருத்த',
    delete: 'நீக்கு',
    save_changes: 'மாற்றங்களைச் சேமி',
    cancel: 'ரத்து செய்',
    sync: 'ஒத்திசைக்க',
    filter: 'வடிகட்டு',
    search: 'தேடு',
    all: 'அனைத்தும்',

    // Dashboard
    upload_statement: 'கடந்த 12 மாத வங்கி அறிக்கையைப் பதிவேற்றவும்',
    upload_desc: 'அனைத்து அங்கீகரிக்கப்பட்ட வங்கிகளுக்கான தானியங்கி பரிவர்த்தனை பிரித்தெடுத்தல்',
    total_income: 'மொத்த வருமானம்',
    total_expenses: 'மொத்த செலவுகள்',
    monthly_savings: 'மாதாந்திர சேமிப்பு',
    net_worth: 'நிகர மதிப்பு',

    // Organisation Maintainer
    org_title: 'நிறுவன பராமரிப்பாளர்',
    org_subtitle: 'பணியாளர்கள் & ஊழியர்கள் அடைவு, சம்பள அமைப்புகள், படிகள் மற்றும் துறை சார்ந்த செலவுகள்',
    add_staff: 'பணியாளர் / ஊழியரைச் சேர்க்க',
    total_headcount: 'மொத்த எண்ணிக்கை',
    base_payroll: 'அடிப்படை ஊதியம்',
    allowances_extra: 'படிகள் & கூடுதல்',
    total_net_outflow: 'மொத்த நிகர வெளியேற்றம்',
    members_count: 'உறுப்பினர்கள்',
    cat_all: 'அனைத்தும்',
    cat_faculty: 'ஆசிரியர்',
    cat_admin: 'நிர்வாகப் பணியாளர்கள்',
    cat_tech: 'தொழில்நுட்பப் பணியாளர்கள்',
    cat_support: 'ஆதரவு ஊழியர்',
    th_staff: 'பணியாளர் / ஊழியர்',
    th_category_role: 'வகை & பதவி',
    th_base_salary: 'அடிப்படை சம்பளம்',
    th_additional_comp: 'கூடுதல் ஊதியம்',
    th_expense_claim: 'செலவு / கோரிக்கை',
    th_net_payout: 'மாதாந்திர நிகர கொடுப்பனவு',
    th_actions: 'செயல்கள்',
    no_staff_found: 'உங்கள் வடிப்பான்களுடன் பொருந்தக்கூடிய ஊழியர் பதிவுகள் எதுவும் கிடைக்கவில்லை.',

    // Settings Page
    settings_title: 'அமைப்புகள் & விருப்பங்கள்',
    settings_desc: 'சுயவிவர அடையாளம், காட்சி தீம் மற்றும் தாய்மொழி விருப்பங்களை அமைக்கவும்.',
    profile_info: 'சுயவிவர தகவல்',
    profile_desc: 'உங்கள் தனிப்பட்ட சான்றுகள் மற்றும் கணக்கு தகவல்களைப் பார்க்கவும் திருத்தவும்',
    edit_profile: 'சுயவிவரத்தை திருத்து',
    full_name: 'முழு பெயர்',
    age: 'வயது',
    email: 'மின்னஞ்சல்',
    password: 'கடவுச்சொல்',
    theme_preference: 'தீம் தேர்வு',
    theme_desc: 'பகல் முறை மற்றும் இரவு முறைக்கிடையே உடனடியாக மாற்றவும்',
    light_mode: 'பகல் முறை (Light)',
    dark_mode: 'இரவு முறை (Dark)',
    language_selector: 'மொழி தேர்வு (தாய்மொழி ஆதரவு)',
    language_desc: 'பயன்பாட்டுக்கான தாய்மொழி மற்றும் பிராந்திய மொழி விருப்பத்தை தேர்வு செய்யவும்',
    localized_greeting: 'உள்ளூர் வாழ்த்து',
    quick_select_lang: 'தாய்மொழியை விரைவாகத் தேர்ந்தெடுங்கள்',

    // Landing Page
    landing_about: 'எங்களை பற்றி',
    landing_sign_in: 'உள்நுழைக',
    landing_get_started: 'தொடங்குங்கள்',
    landing_tagline: 'ஸ்மார்ட் கண்காணிப்பு. கூட்டுப் பகிர்வு. எளிதான செல்வ வளர்ச்சி.',
    landing_video_title: 'தினசரி செலவு கண்காணிப்பு சாமானிய மனிதனை எவ்வாறு மேம்படுத்துகிறது',
    landing_video_badge: 'நிதி அறிவு சிறப்பு வகுப்பு',
    landing_video_title_line1: 'தினசரி செலவு கண்காணிப்பு',
    landing_video_title_line2: 'சாமானிய மனிதனை எவ்வாறு மேம்படுத்துகிறது',
    landing_video_subtitle: 'எளிய தினசரி பட்ஜெட் • சுழற்சி கடன் இல்லை • நிதி சுதந்திரம்',
    landing_poster_outflow_label: 'தினசரி செலவு கண்காணிப்பு',
    landing_poster_outflow_badge: '✓ 100% கணக்கிடப்பட்டு பிரிக்கப்பட்டது',
    landing_poster_savings_label: 'மாதாந்திர நிகர சேமிப்பு',
    landing_poster_savings_badge: '↑ 32% மறைமுக செலவுகள் குறைந்தன',
    landing_video_unsupported: 'உங்கள் உலாவி வீடியோவை ஆதரிக்கவில்லை.',
  },
  hi: {
    // Navigation / Tabs
    dashboard: 'डैशबोर्ड',
    financial_intelligence: 'वित्तीय बुद्धिमत्ता',
    ai_financial_assistant: 'एआई वित्तीय सहायक',
    expenses: 'खर्चे',
    segregation: 'खर्चे',
    split_collect: 'बांटें और वसूलें',
    goal_target: 'लक्ष्य निर्धारण',
    bills_reminders: 'बिल और अनुस्मारक',
    income_streams: 'आय के स्रोत',
    live_worth: 'लाइव वर्थ',
    organisation_maintainer: 'संगठन प्रबंधक',
    reward: 'इनाम',
    rewards: 'इनाम',
    business_plan: 'बिज़नेस प्लान',
    business_plan_subtitle: 'उत्पाद इन्वेंट्री, खरीद/बिक्री दरें, पसंदीदा ग्राहक मूल्य और लाइव POS बिलिंग प्रबंधित करें',
    tourist_travel_budget: 'पर्यटन और यात्रा बजट',
    tourist_travel_budget_subtitle: 'समूह यात्रा बजट, दिन-प्रतिदिन प्रसिद्ध स्थान और स्थानीय भोजन की योजना बनाएं, नोट्स संपादित करें और PDF डाउनलोड करें।',
    bp_total_products: 'कुल उत्पाद',
    bp_inventory_value: 'इन्वेंट्री मूल्य (खरीद लागत)',
    bp_todays_revenue: 'आज का बिलिंग राजस्व',
    bp_net_profit: 'अर्जित शुद्ध लाभ',
    bp_add_product: 'उत्पाद जोड़ें',
    bp_regular_customer: 'नियमित ग्राहक',
    bp_favourite_customer: 'पसंदीदा ग्राहक',
    bp_complete_bill: 'बिल पूरा करें और जनरेट करें',
    bp_recent_bills: 'हाल के बिल और बिक्री इतिहास',
    reward_subtitle: 'प्रत्येक खोज पर 3 अंक कमाएं (दैनिक अधिकतम 60 अंक / 20 खोजें) और 7,000 अंकों पर रिडीम करें',
    search_to_earn: 'खोज-से-कमाई',
    daily_reset: 'दैनिक रीसेट',
    total_reward_points: 'कुल इनाम अंक',
    todays_search_points: 'आज के खोज अंक',
    todays_earned_points: 'आज अर्जित अंक',
    search_points_label: 'खोज अंक',
    module_visit_points_label: 'मॉड्यूल विज़िट अंक',
    daily_module_quests_title: 'दैनिक मॉड्यूल चेक-इन क्वेस्ट (प्रति सत्र +5 अंक प्रत्येक)',
    daily_module_quests_subtitle: 'प्रतिदिन एक सत्र में सभी 12 मुख्य मॉड्यूल पर जाएं और +5 इनाम अंक अर्जित करें',
    earn_per_session_daily: 'प्रतिदिन प्रति सत्र +5 अंक अर्जित करें',
    claimed_plus_5: '✓ प्राप्त (+5 अंक)',
    go_to_prefix: 'जाएं:',
    earn_plus_5_suffix: '(+5 कमाएं)',
    modules_claimed_today: 'मॉड्यूल आज प्राप्त हुए',
    claim_status: 'दावा स्थिति',
    admin_gift_cards: 'एडमिन-प्रदत्त गिफ्ट कार्ड',
    claim_history: 'दावा इतिहास',
    recent_search_activity: 'हाल की खोज गतिविधि',
    wallets: 'वॉलेट्स',
    contact_us: 'संपर्क करें',
    contact: 'संपर्क करें',
    settings: 'सेटिंग्स',
    subscription_plan: 'सदस्यता योजना',
    subscription: 'सदस्यता योजना',

    // Top Header
    expense_tab: 'खर्च',
    wallet_tab: 'वॉलेट',
    social_tab: 'सोशल',
    search_placeholder: 'लेन-देन खोजें...',
    search_transactions: 'लेन-देन खोजें...',
    notifications: 'सूचनाएं',
    manage_account: 'खाता प्रबंधित करें',
    profile_subtitle: 'प्रोफ़ाइल, पासवर्ड और थीम',
    sign_out: 'साइन आउट',
    sign_out_desc: 'सत्र साफ़ करें और लॉग आउट करें',
    active_session: 'सक्रिय सत्र',

    // Sidebar Subscription Badge
    plan: 'योजना',
    days: 'दिन',

    // Common Actions
    add: 'जोड़ें',
    edit: 'संपादित करें',
    delete: 'हटाएं',
    save_changes: 'परिवर्तन सहेजें',
    cancel: 'रद्द करें',
    sync: 'सिंक करें',
    filter: 'फ़िल्टर',
    search: 'खोजें',
    all: 'सभी',

    // Dashboard
    upload_statement: 'पिछले 12 महीनों का बैंक विवरण अपलोड करें',
    upload_desc: 'सभी मान्यता प्राप्त बैंकों के लिए स्वचालित लेनदेन निष्कर्षण',
    total_income: 'कुल आय',
    total_expenses: 'कुल व्यय',
    monthly_savings: 'मासिक बचत',
    net_worth: 'कुल संपत्ति',

    // Organisation Maintainer
    org_title: 'संगठन प्रबंधक',
    org_subtitle: 'कर्मचारी और स्टाफ निर्देशिका, पेरोल संरचनाएं, भत्ते और विभागीय खर्च',
    add_staff: 'स्टाफ / कर्मचारी जोड़ें',
    total_headcount: 'कुल संख्या',
    base_payroll: 'मूल पेरोल',
    allowances_extra: 'भत्ते और अतिरिक्त',
    total_net_outflow: 'कुल शुद्ध बहिर्वाह',
    members_count: 'सदस्य',
    cat_all: 'सभी',
    cat_faculty: 'संकाय (फैकल्टी)',
    cat_admin: 'प्रशासनिक स्टाफ',
    cat_tech: 'तकनीकी स्टाफ',
    cat_support: 'सहायक कर्मचारी',
    th_staff: 'स्टाफ / कर्मचारी',
    th_category_role: 'श्रेणी और भूमिका',
    th_base_salary: 'मूल वेतन',
    th_additional_comp: 'अतिरिक्त मुआवजा',
    th_expense_claim: 'खर्च / दावा',
    th_net_payout: 'शुद्ध मासिक भुगतान',
    th_actions: 'कार्रवाई',
    no_staff_found: 'आपके फ़िल्टर से मेल खाने वाला कोई स्टाफ रिकॉर्ड नहीं मिला।',

    // Settings Page
    settings_title: 'सेटिंग्स और प्राथमिकताएं',
    settings_desc: 'अपनी प्रोफ़ाइल पहचान, विज़ुअल थीम और मातृभाषा प्राथमिकताओं को कॉन्फ़िगर करें।',
    profile_info: 'प्रोफ़ाइल जानकारी',
    profile_desc: 'अपने व्यक्तिगत क्रेडेंशियल्स और लेज़र खाते को देखें और अपडेट करें',
    edit_profile: 'प्रोफ़ाइल संपादित करें',
    full_name: 'पूरा नाम',
    age: 'उम्र',
    email: 'जीमेल / ईमेल',
    password: 'पासवर्ड',
    theme_preference: 'थीम प्राथमिकता',
    theme_desc: 'लाइट कैनवास और डार्क ओब्सीडियन मोड के बीच गतिशील रूप से टॉगल करें',
    light_mode: 'लाइट मोड',
    dark_mode: 'डार्क मोड',
    language_selector: 'भाषा चयन (मातृभाषा समर्थन)',
    language_desc: 'अपनी पसंदीदा मातृभाषा और क्षेत्रीय लिपि का चयन करें',
    localized_greeting: 'स्थानीय अभिवादन',
    quick_select_lang: 'मातृभाषा का त्वरित चयन',

    // Landing Page
    landing_about: 'हमारे बारे में',
    landing_sign_in: 'साइन इन',
    landing_get_started: 'शुरू करें',
    landing_tagline: 'स्मार्ट ट्रैकिंग. साझा विभाजन. सहज समृद्धि.',
    landing_video_title: 'रोज़मर्रा के खर्च की ट्रैकिंग आम आदमी को कैसे सशक्त बनाती है',
    landing_video_badge: 'वित्तीय साक्षरता मास्टरक्लास',
    landing_video_title_line1: 'रोज़मर्रा के खर्च की ट्रैकिंग',
    landing_video_title_line2: 'आम आदमी को कैसे सशक्त बनाती है',
    landing_video_subtitle: 'सरल दैनिक बजटिंग • शून्य चक्रीय कर्ज़ • वित्तीय स्वतंत्रता',
    landing_poster_outflow_label: 'दैनिक व्यय ट्रैकिंग',
    landing_poster_outflow_badge: '✓ 100% हिसाब और वर्गीकरण',
    landing_poster_savings_label: 'शुद्ध मासिक बचत',
    landing_poster_savings_badge: '↑ 32% छिपे रिसाव समाप्त',
    landing_video_unsupported: 'आपका ब्राउज़र वीडियो टैग का समर्थन नहीं करता है।',
  },
  te: {
    // Navigation / Tabs
    dashboard: 'డాష్‌బోర్డ్',
    financial_intelligence: 'ఫైనాన్షియల్ ఇంటెలిజెన్స్',
    ai_financial_assistant: 'AI ఫైనాన్షియల్ అసిస్టెంట్',
    expenses: 'ఖర్చులు',
    segregation: 'ఖర్చులు',
    split_collect: 'స్ప్లిట్ & కలెక్ట్',
    goal_target: 'లక్ష్య టార్గెట్',
    bills_reminders: 'బిల్లు & రిమైండర్',
    income_streams: 'ఆదాయ మార్గాలు',
    live_worth: 'లైవ్ వర్త్',
    organisation_maintainer: 'సంస్థ నిర్వహణ',
    reward: 'రివార్డ్',
    rewards: 'రివార్డ్',
    business_plan: 'బిజినెస్ ప్లాన్',
    tourist_travel_budget: 'పర్యాటక & ప్రయాణ బడ్జెట్',
    wallets: 'వాలెట్లు',
    contact_us: 'మమ్మల్ని సంప్రదించండి',
    contact: 'మమ్మల్ని సంప్రదించండి',
    settings: 'సెట్టింగులు',
    subscription_plan: 'సబ్‌స్క్రిప్షన్ ప్లాన్',
    subscription: 'సబ్‌స్క్రిప్షన్ ప్లాన్',

    // Top Header
    expense_tab: 'ఖర్చు',
    wallet_tab: 'వాలెట్',
    social_tab: 'సోషల్',
    search_placeholder: 'లావాదేవీలను శోధించండి...',
    search_transactions: 'లావాదేవీలను శోధించండి...',
    notifications: 'నోటిఫికేషన్‌లు',
    manage_account: 'ఖాతాను నిర్వహించండి',
    profile_subtitle: 'ప్రొఫైల్, పాస్‌వర్డ్ & థీమ్',
    sign_out: 'సైన్ అవుట్',
    sign_out_desc: 'సెషన్‌ను క్లియర్ చేసి లాగ్ అవుట్ చేయండి',
    active_session: 'క్రియాశీల సెషన్',

    // Sidebar Subscription Badge
    plan: 'ప్లాన్',
    days: 'రోజులు',

    // Common Actions
    add: 'జోడించు',
    edit: 'సవరించు',
    delete: 'తొలగించు',
    save_changes: 'మార్పులను సేవ్ చేయండి',
    cancel: 'రద్దు చేయి',
    sync: 'సింక్ చేయండి',
    filter: 'ఫిల్టర్',
    search: 'శోధించు',
    all: 'అన్నీ',

    // Dashboard
    upload_statement: 'గత 12 నెలల బ్యాంక్ స్టేట్‌మెంట్‌ను అప్‌లోడ్ చేయండి',
    upload_desc: 'గుర్తింపు పొందిన బ్యాంకుల కోసం స్వయంచాలక లావాదేవీ సంగ్రహణ',
    total_income: 'మొత్తం ఆదాయం',
    total_expenses: 'మొత్తం ఖర్చులు',
    monthly_savings: 'నెలవారీ పొదుపు',
    net_worth: 'నికర విలువ',

    // Organisation Maintainer
    org_title: 'సంస్థ నిర్వహణ',
    org_subtitle: 'సిబ్బంది & ఉద్యోగుల డైరెక్టరీ, పేరోల్ నిర్మాణాలు మరియు ఖర్చులు',
    add_staff: 'సిబ్బందిని జోడించండి',
    total_headcount: 'మొత్తం సిబ్బంది',
    base_payroll: 'ప్రాథమిక పేరోల్',
    allowances_extra: 'అలవెన్సులు & అదనం',
    total_net_outflow: 'మొత్తం నికర ఖర్చు',
    members_count: 'సభ్యులు',
    cat_all: 'అన్నీ',
    cat_faculty: 'ఫ్యాకల్టీ',
    cat_admin: 'అడ్మినిస్ట్రేటివ్ స్టాఫ్',
    cat_tech: 'టెక్నికల్ స్టాఫ్',
    cat_support: 'సహాయక సిబ్బంది',
    th_staff: 'సిబ్బంది / ఉద్యోగి',
    th_category_role: 'కేటగిరీ & రోల్',
    th_base_salary: 'ప్రాథమిక జీతం',
    th_additional_comp: 'అదనపు పరిహారం',
    th_expense_claim: 'ఖర్చు / క్లెయిమ్',
    th_net_payout: 'నికర నెలవారీ చెల్లింపు',
    th_actions: 'చర్యలు',
    no_staff_found: 'రికార్డులు ఏవీ కనుగొనబడలేదు.',

    // Settings Page
    settings_title: 'సెట్టింగ్‌లు & ప్రాధాన్యతలు',
    settings_desc: 'మీ వ్యక్తిగత ప్రొఫైల్ గుర్తింపు, థీమ్ మరియు మాతృభాషను కాన్ఫిగర్ చేయండి.',
    profile_info: 'ప్రొఫైల్ సమాచారం',
    profile_desc: 'మీ వ్యక్తిగత ఆధారాలు మరియు ఖాతాను వీక్షించండి మరియు నవీకరించండి',
    edit_profile: 'ప్రొఫైల్‌ను సవరించండి',
    full_name: 'పూర్తి పేరు',
    age: 'వయస్సు',
    email: 'జీమెయిల్ / ఇమెయిల్',
    password: 'పాస్‌వర్డ్',
    theme_preference: 'థీమ్ ప్రాధాన్యత',
    theme_desc: 'లైట్ మోడ్ మరియు డార్క్ మోడ్ మధ్య మారండి',
    light_mode: 'లైట్ మోడ్',
    dark_mode: 'డార్క్ మోడ్',
    language_selector: 'భాష ఎంపిక (మాతృభాష మద్దతు)',
    language_desc: 'మీకు కావలసిన మాతృభాషను ఎంచుకోండి',
    localized_greeting: 'స్థానిక శుభాకాంక్షలు',
    quick_select_lang: 'మాతృభాషను త్వరగా ఎంచుకోండి',

    // Landing Page
    landing_about: 'మా గురించి',
    landing_sign_in: 'సైన్ ఇన్',
    landing_get_started: 'ప్రారంభించండి',
    landing_tagline: 'స్మార్ట్ ట్రాకింగ్. సహకార విభజనలు. సులభమైన సంపద.',
    landing_video_title: 'రోజువారీ ఖర్చుల ట్రాకింగ్ సామాన్య వ్యక్తిని ఎలా శక్తివంతం చేస్తుంది',
    landing_video_badge: 'ఆర్థిక అక్షరాస్యత మాస్టర్‌క్లాస్',
    landing_video_title_line1: 'రోజువారీ ఖర్చుల ట్రాకింగ్',
    landing_video_title_line2: 'సామాన్య వ్యక్తిని ఎలా శక్తివంతం చేస్తుంది',
    landing_video_subtitle: 'సరళమైన రోజువారీ బడ్జెట్ • సున్నా చక్రీయ అప్పు • ఆర్థిక స్వేచ్ఛ',
    landing_poster_outflow_label: 'రోజువారీ ఖర్చు ట్రాకింగ్',
    landing_poster_outflow_badge: '✓ 100% లెక్కించబడింది & వేరు చేయబడింది',
    landing_poster_savings_label: 'నికర నెలవారీ పొదుపు',
    landing_poster_savings_badge: '↑ 32% దాచిన ఖర్చులు తగ్గాయి',
    landing_video_unsupported: 'మీ బ్రౌజర్ వీడియో ట్యాగ్‌కు మద్దతు ఇవ్వదు.',
  },
  kn: {
    // Navigation / Tabs
    dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    financial_intelligence: 'ಹಣಕಾಸು ಬುದ್ಧಿವಂತಿಕೆ',
    ai_financial_assistant: 'AI ಹಣಕಾಸು ಸಹಾಯಕ',
    expenses: 'ವೆಚ್ಚಗಳು',
    segregation: 'ವೆಚ್ಚಗಳು',
    split_collect: 'ವಿಭಜಿಸಿ & ಸಂಗ್ರಹಿಸಿ',
    goal_target: 'ಗುರಿ ಗುರಿ',
    bills_reminders: 'ಬಿಲ್ ಮತ್ತು ಜ್ಞಾಪನೆ',
    income_streams: 'ಆದಾಯದ ಮೂಲಗಳು',
    live_worth: 'ಲೈವ್ ವರ್ತ್',
    organisation_maintainer: 'ಸಂಸ್ಥೆ ನಿರ್ವಾಹಕ',
    reward: 'ಬಹುಮಾನ',
    rewards: 'ಬಹುಮಾನ',
    business_plan: 'ಬಿಸಿನೆಸ್ ಪ್ಲಾನ್',
    tourist_travel_budget: 'ಪ್ರವಾಸಿ & ಪ್ರಯಾಣ ಬಜೆಟ್',
    wallets: 'ವಾಲೆಟ್‌ಗಳು',
    contact_us: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ',
    contact: 'ನಮ್ಮನ್ನು ಸಂಪರ್ಕಿಸಿ',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    subscription_plan: 'ಚಂದಾದಾರಿಕೆ ಯೋಜನೆ',
    subscription: 'ಚಂದಾದಾರಿಕೆ ಯೋಜನೆ',

    // Top Header
    expense_tab: 'ವೆಚ್ಚ',
    wallet_tab: 'ವಾಲೆಟ್',
    social_tab: 'ಸಾಮಾಜಿಕ',
    search_placeholder: 'ವಹಿವಾಟುಗಳನ್ನು ಹುಡುಕಿ...',
    search_transactions: 'ವಹಿವಾಟುಗಳನ್ನು ಹುಡುಕಿ...',
    notifications: 'ಸೂಚನೆಗಳು',
    manage_account: 'ಖಾತೆಯನ್ನು ನಿರ್ವಹಿಸಿ',
    profile_subtitle: 'ಪ್ರೊಫೈಲ್, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಥೀಮ್',
    sign_out: 'ಸೈನ್ ಔಟ್',
    sign_out_desc: 'ಸೆಷನ್ ತೆರವುಗೊಳಿಸಿ ಮತ್ತು ಲಾಗ್ ಔಟ್ ಮಾಡಿ',
    active_session: 'ಸಕ್ರಿಯ ಸೆಷನ್',

    // Sidebar Subscription Badge
    plan: 'ಯೋಜನೆ',
    days: 'ದಿನಗಳು',

    // Common Actions
    add: 'ಸೇರಿಸಿ',
    edit: 'ತಿದ್ದು',
    delete: 'ಅಳಿಸಿ',
    save_changes: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    sync: 'ಸಿಂಕ್ ಮಾಡಿ',
    filter: 'ಫಿಲ್ಟರ್',
    search: 'ಹುಡುಕಿ',
    all: 'ಎಲ್ಲಾ',

    // Dashboard
    upload_statement: 'ಕಳೆದ 12 ತಿಂಗಳ ಬ್ಯಾಂಕ್ ಹೇಳಿಕೆಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
    upload_desc: 'ಗುರುತಿಸಲಾದ ಬ್ಯಾಂಕ್‌ಗಳಿಗೆ ಸ್ವಯಂಚಾಲಿತ ವಹಿವಾಟು ಹೊರತೆಗೆಯುವಿಕೆ',
    total_income: 'ಒಟ್ಟು ಆದಾಯ',
    total_expenses: 'ಒಟ್ಟು ವೆಚ್ಚಗಳು',
    monthly_savings: 'ಮಾಸಿಕ ಉಳಿತಾಯ',
    net_worth: 'ನಿವ್ವಳ ಮೌಲ್ಯ',

    // Organisation Maintainer
    org_title: 'ಸಂಸ್ಥೆ ನಿರ್ವಾಹಕ',
    org_subtitle: 'ಸಿಬ್ಬಂದಿ ಮತ್ತು ನೌಕರರ ಡೈರೆಕ್ಟರಿ, ವೇತನ ರಚನೆಗಳು ಮತ್ತು ವೆಚ್ಚಗಳು',
    add_staff: 'ಸಿಬ್ಬಂದಿ ಸೇರಿಸಿ',
    total_headcount: 'ಒಟ್ಟು ಸಿಬ್ಬಂದಿ',
    base_payroll: 'ಮೂಲ ವೇತನದಾರರ ಪಟ್ಟಿ',
    allowances_extra: 'ಭತ್ಯೆಗಳು ಮತ್ತು ಹೆಚ್ಚುವರಿ',
    total_net_outflow: 'ಒಟ್ಟು ನಿವ್ವಳ ವೆಚ್ಚ',
    members_count: 'ಸದಸ್ಯರು',
    cat_all: 'ಎಲ್ಲಾ',
    cat_faculty: 'ಬೋಧಕ ಸಿಬ್ಬಂದಿ',
    cat_admin: 'ಆಡಳಿತ ಸಿಬ್ಬಂದಿ',
    cat_tech: 'ತಾಂತ್ರಿಕ ಸಿಬ್ಬಂದಿ',
    cat_support: 'ಬೆಂಬಲ ಸಿಬ್ಬಂದಿ',
    th_staff: 'ಸಿಬ್ಬಂದಿ / ನೌಕರ',
    th_category_role: 'ವರ್ಗ ಮತ್ತು ಪಾತ್ರ',
    th_base_salary: 'ಮೂಲ ವೇತನ',
    th_additional_comp: 'ಹೆಚ್ಚುವರಿ ಪರಿಹಾರ',
    th_expense_claim: 'ವೆಚ್ಚ / ಕ್ಲೈಮ್',
    th_net_payout: 'ನಿವ್ವಳ ಮಾಸಿಕ ಪಾವತಿ',
    th_actions: 'ಕ್ರಿಯೆಗಳು',
    no_staff_found: 'ಯಾವುದೇ ದಾಖಲೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ.',

    // Settings Page
    settings_title: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು ಮತ್ತು ಆದ್ಯತೆಗಳು',
    settings_desc: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಗುರುತು, ದೃಶ್ಯ ಥೀಮ್ ಮತ್ತು ಮಾತೃಭಾಷೆಯನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಿ.',
    profile_info: 'ಪ್ರೊಫೈಲ್ ಮಾಹಿತಿ',
    profile_desc: 'ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಖಾತೆಯನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ನವೀಕರಿಸಿ',
    edit_profile: 'ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ',
    full_name: 'ಪೂರ್ಣ ಹೆಸರು',
    age: 'ವಯಸ್ಸು',
    email: 'ಜಿಮೇಲ್ / ಇಮೇಲ್',
    password: 'ಪಾಸ್ವರ್ಡ್',
    theme_preference: 'ಥೀಮ್ ಆದ್ಯತೆ',
    theme_desc: 'ಲೈಟ್ ಮೋಡ್ ಮತ್ತು ಡಾರ್ಕ್ ಮೋಡ್ ನಡುವೆ ಬದಲಿಸಿ',
    light_mode: 'ಲೈಟ್ ಮೋಡ್',
    dark_mode: 'ಡಾರ್ಕ್ ಮೋಡ್',
    language_selector: 'ಭಾಷಾ ಆಯ್ಕೆ (ಮಾತೃಭಾಷೆ ಬೆಂಬಲ)',
    language_desc: 'ನಿಮ್ಮ ಆದ್ಯತೆಯ ಮಾತೃಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    localized_greeting: 'ಸ್ಥಳೀಯ ಶುಭಾಶಯ',
    quick_select_lang: 'ಮಾತೃಭಾಷೆಯನ್ನು ತ್ವರಿತವಾಗಿ ಆಯ್ಕೆಮಾಡಿ',

    // Landing Page
    landing_about: 'ನಮ್ಮ ಬಗ್ಗೆ',
    landing_sign_in: 'ಸೈನ್ ಇನ್',
    landing_get_started: 'ಪ್ರಾರಂಭಿಸಿ',
    landing_tagline: 'ಸ್ಮಾರ್ಟ್ ಟ್ರ್ಯಾಕಿಂಗ್. ಸಹಕಾರಿ ವಿಭಜನೆ. ಸುಲಭ ಸಂಪತ್ತು.',
    landing_video_title: 'ದೈನಂದಿನ ವೆಚ್ಚ ಟ್ರ್ಯಾಕಿಂಗ್ ಸಾಮಾನ್ಯ ವ್ಯಕ್ತಿಯನ್ನು ಹೇಗೆ ಸಬಲಗೊಳಿಸುತ್ತದೆ',
    landing_video_badge: 'ಹಣಕಾಸು ಸಾಕ್ಷರತೆ ಮಾಸ್ಟರ್‌ಕ್ಲಾಸ್',
    landing_video_title_line1: 'ದೈನಂದಿನ ವೆಚ್ಚ ಟ್ರ್ಯಾಕಿಂಗ್',
    landing_video_title_line2: 'ಸಾಮಾನ್ಯ ವ್ಯಕ್ತಿಯನ್ನು ಹೇಗೆ ಸಬಲಗೊಳಿಸುತ್ತದೆ',
    landing_video_subtitle: 'ಸರಳ ದೈನಂದಿನ ಬಜೆಟ್ • ಶೂನ್ಯ ಚಕ್ರೀಯ ಸಾಲ • ಹಣಕಾಸು ಸ್ವಾತಂತ್ರ್ಯ',
    landing_poster_outflow_label: 'ದೈನಂದಿನ ವೆಚ್ಚ ಟ್ರ್ಯಾಕಿಂಗ್',
    landing_poster_outflow_badge: '✓ 100% ಲೆಕ್ಕ ಮತ್ತು ವರ್ಗೀಕರಣ',
    landing_poster_savings_label: 'ನಿವ್ವಳ ಮಾಸಿಕ ಉಳಿತಾಯ',
    landing_poster_savings_badge: '↑ 32% ಗುಪ್ತ ಸೋರಿಕೆ ತಡೆದಿದೆ',
    landing_video_unsupported: 'ನಿಮ್ಮ ಬ್ರೌಸರ್ ವೀಡಿಯೊ ಟ್ಯಾಗ್ ಅನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.',
  },
  ml: {
    // Navigation / Tabs
    dashboard: 'ഡാഷ്‌ബോർഡ്',
    financial_intelligence: 'ഫിനാൻഷ്യൽ ഇന്റലിജൻസ്',
    ai_financial_assistant: 'AI ഫിനാൻഷ്യൽ അസിസ്റ്റന്റ്',
    expenses: 'ചെലവുകൾ',
    segregation: 'ചെലവുകൾ',
    split_collect: 'വിഭജിച്ചു ശേഖരിക്കുക',
    goal_target: 'ലക്ഷ്യസ്ഥാനം',
    bills_reminders: 'ബില്ലും ഓർമ്മപ്പെടുത്തലും',
    income_streams: 'വരുമാന സ്രോതസ്സുകൾ',
    live_worth: 'ലൈവ് വേർത്ത്',
    organisation_maintainer: 'ഓർഗനൈസേഷൻ മെയിന്റനർ',
    reward: 'റിവാർഡ്',
    rewards: 'റിവാർഡ്',
    business_plan: 'ബിസിനസ് പ്ലാൻ',
    tourist_travel_budget: 'ടൂറിസ്റ്റ് & ട്രാവൽ ബജറ്റ്',
    wallets: 'വാലറ്റുകൾ',
    contact_us: 'ഞങ്ങളെ ബന്ധപ്പെടുക',
    contact: 'ഞങ്ങളെ ബന്ധപ്പെടുക',
    settings: 'ക്രമീകരണങ്ങൾ',
    subscription_plan: 'സബ്‌സ്‌ക്രിപ്ഷൻ പ്ലാൻ',
    subscription: 'സബ്‌സ്‌ക്രിപ്ഷൻ പ്ലാൻ',

    // Top Header
    expense_tab: 'ചെലവ്',
    wallet_tab: 'വാലറ്റ്',
    social_tab: 'സോഷ്യൽ',
    search_placeholder: 'ഇടപാടുകൾ തിരയുക...',
    search_transactions: 'ഇടപാടുകൾ തിരയുക...',
    notifications: 'അറിയിപ്പുകൾ',
    manage_account: 'അക്കൗണ്ട് കൈകാര്യം ചെയ്യുക',
    profile_subtitle: 'പ്രൊഫൈൽ, പാസ്‌വേഡ് & തീം',
    sign_out: 'സൈൻ ഔട്ട്',
    sign_out_desc: 'സെഷൻ മായ്‌ച്ച് ലോഗ് ഔട്ട് ചെയ്യുക',
    active_session: 'സജീവ സെഷൻ',

    // Sidebar Subscription Badge
    plan: 'പ്ലാൻ',
    days: 'ദിവസങ്ങൾ',

    // Common Actions
    add: 'ചേർക്കുക',
    edit: 'തിരുത്തുക',
    delete: 'ഇല്ലാതാക്കുക',
    save_changes: 'മാറ്റങ്ങൾ സംരക്ഷിക്കുക',
    cancel: 'റദ്ദാക്കുക',
    sync: 'സമന്വയിപ്പിക്കുക',
    filter: 'ഫിൽട്ടർ',
    search: 'തിരയുക',
    all: 'എല്ലാം',

    // Dashboard
    upload_statement: 'കഴിഞ്ഞ 12 മാസത്തെ ബാങ്ക് സ്റ്റേറ്റ്‌മെന്റ് അപ്‌ലോഡ് ചെയ്യുക',
    upload_desc: 'അംഗീകൃത ബാങ്കുകൾക്കായുള്ള ഓട്ടോമേറ്റഡ് ഇടപാട് വേർതിരിക്കൽ',
    total_income: 'ആകെ വരുമാനം',
    total_expenses: 'ആകെ ചെലവുകൾ',
    monthly_savings: 'പ്രതിമാസ സമ്പാദ്യം',
    net_worth: 'അറ്റമൂല്യം',

    // Organisation Maintainer
    org_title: 'ഓർഗനൈസേഷൻ മെയിന്റനർ',
    org_subtitle: 'ജീവനക്കാരുടെ ഡയറക്ടറി, ശമ്പള ഘടനകൾ, ചെലവുകൾ',
    add_staff: 'ജീവനക്കാരനെ ചേർക്കുക',
    total_headcount: 'ആകെ ജീവനക്കാർ',
    base_payroll: 'അടിസ്ഥാന ശമ്പളം',
    allowances_extra: 'അലവൻസുകളും അധികവും',
    total_net_outflow: 'ആകെ അറ്റ ​​ചെലവ്',
    members_count: 'അംഗങ്ങൾ',
    cat_all: 'എല്ലാം',
    cat_faculty: 'ഫാക്കൽറ്റി',
    cat_admin: 'അഡ്മിനിസ്ട്രേറ്റീവ് സ്റ്റാഫ്',
    cat_tech: 'ടെക്നിക്കൽ സ്റ്റാഫ്',
    cat_support: 'സപ്പോർട്ട് ജീവനക്കാർ',
    th_staff: 'ജീവനക്കാരൻ',
    th_category_role: 'വിഭാഗവും റോളും',
    th_base_salary: 'അടിസ്ഥാന ശമ്പളം',
    th_additional_comp: 'അധിക നഷ്ടപരിഹാരം',
    th_expense_claim: 'ചെലവ് / ക്ലെയിം',
    th_net_payout: 'അറ്റ ​​പ്രതിമാസ പേഔട്ട്',
    th_actions: 'നടപടികൾ',
    no_staff_found: 'രേഖകളൊന്നും കണ്ടെത്തിയില്ല.',

    // Settings Page
    settings_title: 'ക്രമീകരണങ്ങളും മുൻഗണനകളും',
    settings_desc: 'നിങ്ങളുടെ പ്രൊഫൈൽ, തീം, മാതൃഭാഷ എന്നിവ ക്രമീകരിക്കുക.',
    profile_info: 'പ്രൊഫൈൽ വിവരങ്ങൾ',
    profile_desc: 'നിങ്ങളുടെ ക്രെഡൻഷ്യലുകളും അക്കൗണ്ടും കാണുക, അപ്ഡേറ്റ് ചെയ്യുക',
    edit_profile: 'പ്രൊഫൈൽ തിരുത്തുക',
    full_name: 'പൂർണ്ണ നാമം',
    age: 'വയസ്സ്',
    email: 'ജിമെയിൽ / ഇമെയിൽ',
    password: 'പാസ്‌വേഡ്',
    theme_preference: 'തീം മുൻഗണന',
    theme_desc: 'ലൈറ്റ് മോഡിനും ഡാർക്ക് മോഡിനും ഇടയിൽ മാറുക',
    light_mode: 'ലൈറ്റ് മോഡ്',
    dark_mode: 'ഡാർക്ക് മോഡ്',
    language_selector: 'ഭാഷാ തിരഞ്ഞെടുക്കൽ (മാതൃഭാഷ പിന്തുണ)',
    language_desc: 'നിങ്ങളുടെ മാതൃഭാഷ തിരഞ്ഞെടുക്കുക',
    localized_greeting: 'പ്രാദേശിക ആശംസകൾ',
    quick_select_lang: 'മാതൃഭാഷ വേഗത്തിൽ തിരഞ്ഞെടുക്കുക',

    // Landing Page
    landing_about: 'ഞങ്ങളെക്കുറിച്ച്',
    landing_sign_in: 'സൈൻ ഇൻ',
    landing_get_started: 'ആരംഭിക്കുക',
    landing_tagline: 'സ്മാർട്ട് ട്രാക്കിംഗ്. കൂട്ടായ വിഭജനങ്ങൾ. എളുപ്പമുള്ള സമ്പത്ത്.',
    landing_video_title: 'ദൈനംദിന ചെലവ് ട്രാക്കിംഗ് സാധാരണക്കാരനെ എങ്ങനെ ശാക്തീകരിക്കുന്നു',
    landing_video_badge: 'സാമ്പത്തിക സാക്ഷരതാ മാസ്റ്റർക്ലാസ്',
    landing_video_title_line1: 'ദൈനംദിന ചെലവ് ട്രാക്കിംഗ്',
    landing_video_title_line2: 'സാധാരണക്കാരനെ എങ്ങനെ ശാക്തീകരിക്കുന്നു',
    landing_video_subtitle: 'ലളിതമായ ദൈനംദിന ബജറ്റിംഗ് • കടരഹിത ജീവിതം • സാമ്പത്തിക സ്വാതന്ത്ര്യം',
    landing_poster_outflow_label: 'ദൈനംദിന ചെലവ് ട്രാക്കിംഗ്',
    landing_poster_outflow_badge: '✓ 100% കൃത്യമായ വിഭജനം',
    landing_poster_savings_label: 'ആകെ പ്രതിമാസ സമ്പാദ്യം',
    landing_poster_savings_badge: '↑ 32% മറഞ്ഞിരിക്കുന്ന ചെലവുകൾ കുറച്ചു',
    landing_video_unsupported: 'നിങ്ങളുടെ ബ്രൗസർ വീഡിയോ ടാഗിനെ പിന്തുണയ്ക്കുന്നില്ല.',
  },
};

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key, fallback) => fallback || key,
  languages: LANGUAGES,
  translations: TRANSLATIONS,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const stored =
        localStorage.getItem('sts_app_language') ||
        localStorage.getItem('sts_language');
      if (stored && TRANSLATIONS[stored]) return stored;
    } catch (e) {
      console.warn(e);
    }
    return 'en';
  });

  const setLanguage = (langCode) => {
    if (!TRANSLATIONS[langCode]) return;
    setLanguageState(langCode);
    try {
      localStorage.setItem('sts_app_language', langCode);
      localStorage.setItem('sts_language', langCode);
    } catch (e) {
      console.warn(e);
    }
    window.dispatchEvent(new Event('sts_language_changed'));
  };

  // Listen for language changes across tabs or other component dispatches
  useEffect(() => {
    const handleSync = () => {
      try {
        const stored =
          localStorage.getItem('sts_app_language') ||
          localStorage.getItem('sts_language');
        if (stored && TRANSLATIONS[stored] && stored !== language) {
          setLanguageState(stored);
        }
      } catch (e) {
        console.warn(e);
      }
    };

    window.addEventListener('sts_language_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('sts_language_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [language]);

  const t = (key, fallback = '') => {
    const langDict = TRANSLATIONS[language] || TRANSLATIONS.en;
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    const enDict = TRANSLATIONS.en;
    if (enDict && enDict[key]) {
      return enDict[key];
    }
    return fallback || key;
  };

  const activeLangDetails = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        currentLanguage: language,
        setLanguage,
        t,
        languages: LANGUAGES,
        translations: TRANSLATIONS,
        activeLangDetails,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      language: 'en',
      currentLanguage: 'en',
      setLanguage: () => {},
      t: (key, fallback) => fallback || key,
      languages: LANGUAGES,
      translations: TRANSLATIONS,
      activeLangDetails: LANGUAGES[0],
    };
  }
  return context;
}

export default LanguageContext;
