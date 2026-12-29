// Dynamic localization helpers for Tourist & Travel Budget itinerary content
// Supports: en, ta (Tamil), hi (Hindi), te (Telugu), kn (Kannada), ml (Malayalam)

const LOCATION_NAMES = {
  ta: {
    India: 'இந்தியா',
    'United Arab Emirates': 'ஐக்கிய அரபு எமிரேட்ஸ்',
    Singapore: 'சிங்கப்பூர்',
    Thailand: 'தாய்லாந்து',
    Malaysia: 'மலேசியா',
    'United Kingdom': 'ஐக்கிய இராச்சியம்',
    'United States': 'அமெரிக்கா',
    'Tamil Nadu': 'தமிழ்நாடு',
    Puducherry: 'புதுச்சேரி',
    Pondicherry: 'புதுச்சேரி',
    Kerala: 'கேரளா',
    Karnataka: 'கர்நாடகா',
    Maharashtra: 'மகாராஷ்டிரா',
    Goa: 'கோவா',
    Delhi: 'டெல்லி',
    Rajasthan: 'ராஜஸ்தான்',
    'Uttar Pradesh': 'உத்தரப் பிரதேசம்',
    'West Bengal': 'மேற்கு வங்காளம்',
    Telangana: 'தெலங்கானா',
    'Andhra Pradesh': 'ஆந்திரப் பிரதேசம்',
    'Himachal Pradesh': 'இமாச்சலப் பிரதேசம்',
    Uttarakhand: 'உத்தரகண்ட்',
    Gujarat: 'குஜராத்',
    Chennai: 'சென்னை',
    Vellore: 'வேலூர்',
    Coimbatore: 'கோயம்புத்தூர்',
    Madurai: 'மதுரை',
    'Nilgiris (Ooty)': 'நீலகிரி (ஊட்டி)',
    Ooty: 'ஊட்டி',
    'Dindigul (Kodaikanal)': 'திண்டுக்கல் (கொடைக்கானல்)',
    Kodaikanal: 'கொடைக்கானல்',
    Thanjavur: 'தஞ்சாவூர்',
    Kanyakumari: 'கன்னியாகுமரி',
    Tiruchirappalli: 'திருச்சிராப்பள்ளி',
    Salem: 'சேலம்',
    Chengalpattu: 'செங்கல்பட்டு',
    Tirunelveli: 'திருநெல்வேலி',
    Karaikal: 'காரைக்கால்',
    Mahe: 'மாஹே',
    Yanam: 'யானாம்',
    'Idukki (Munnar)': 'இடுக்கி (மூணாறு)',
    Munnar: 'மூணாறு',
    'Ernakulam (Kochi)': 'எர்ணாகுளம் (கொச்சி)',
    Kochi: 'கொச்சி',
    Wayanad: 'வயநாடு',
    Alappuzha: 'ஆலப்புழா',
    Thiruvananthapuram: 'திருவனந்தபுரம்',
    Kozhikode: 'கோழிக்கோடு',
    'Bengaluru Urban': 'பெங்களூரு நகரம்',
    Bengaluru: 'பெங்களூரு',
    Mysuru: 'மைசூரு',
    'Kodagu (Coorg)': 'கொடகு (கூர்க்)',
    Udupi: 'உடுப்பி',
    Chikkamagaluru: 'சிக்கமகளூரு',
    'Vijayanagara (Hampi)': 'விஜயநகரா (ஹம்பி)',
    Mumbai: 'மும்பை',
    Pune: 'புனே',
    Nashik: 'நாசிக்',
    'Raigad (Lonavala)': 'ராய்காட் (லோனாவாலா)',
    'Satara (Mahabaleshwar)': 'சதாரா (மஹாபலேஷ்வர்)',
    'North Goa': 'வடக்கு கோவா',
    'South Goa': 'தெற்கு கோவா',
    'New Delhi': 'புது டெல்லி',
    'Central Delhi': 'மத்திய டெல்லி',
    'South Delhi': 'தெற்கு டெல்லி',
    Jaipur: 'ஜெய்ப்பூர்',
    Udaipur: 'உதய்பூர்',
    Jodhpur: 'ஜோத்பூர்',
    Jaisalmer: 'ஜெய்சல்மேர்',
    Agra: 'ஆக்ரா',
    Varanasi: 'வாரணாசி',
    Lucknow: 'லக்னோ',
    Mathura: 'மதுரா',
    Kolkata: 'கொல்கத்தா',
    Darjeeling: 'டார்ஜிலிங்',
    Siliguri: 'சிலிகுரி',
    Hyderabad: 'ஹைதராபாத்',
    Warangal: 'வாரங்கல்',
    Visakhapatnam: 'விசாகப்பட்டினம்',
    Tirupati: 'திருப்பதி',
    Vijayawada: 'விஜயவாடா',
    Shimla: 'சிம்லா',
    'Kullu (Manali)': 'குலு (மணாலி)',
    'Kangra (Dharamshala)': 'காங்ரா (தர்மசாலா)',
    'Dehradun (Mussoorie)': 'டேராடூன் (முசோரி)',
    Nainital: 'நைனிடால்',
    'Haridwar (Rishikesh)': 'ஹரித்வார் (ரிஷிகேஷ்)',
    Ahmedabad: 'அகமதாபாத்',
    Kutch: 'கட்ச்',
    'Gir Somnath': 'கிர் சோம்நாத்',
    Dubai: 'துபாய்',
    'Abu Dhabi': 'அபுதாபி',
    Sharjah: 'ஷார்ஜா',
    Bangkok: 'பாங்காக்',
    Phuket: 'புக்கெட்',
    'Kuala Lumpur': 'கோலாலம்பூர்',
    Penang: 'பினாங்கு',
    London: 'லண்டன்',
    'New York': 'நியூயார்க்',
    'Los Angeles': 'லாஸ் ஏஞ்சல்ஸ்',
    'Las Vegas': 'லாஸ் வேகாஸ்',
  },
  hi: {
    India: 'भारत',
    'Tamil Nadu': 'तमिलनाडु',
    Puducherry: 'पुडुचेरी',
    Kerala: 'केरल',
    Karnataka: 'कर्नाटक',
    Maharashtra: 'महाराष्ट्र',
    Goa: 'गोवा',
    Delhi: 'दिल्ली',
    Rajasthan: 'राजस्थान',
    'Uttar Pradesh': 'उत्तर प्रदेश',
    'West Bengal': 'पश्चिम बंगाल',
    Telangana: 'तेलंगाना',
    'Andhra Pradesh': 'आंध्र प्रदेश',
    'Himachal Pradesh': 'हिमाचल प्रदेश',
    Uttarakhand: 'उत्तराखंड',
    Gujarat: 'गुजरात',
    Chennai: 'चेन्नई',
    Vellore: 'वेल्लोर',
    Coimbatore: 'कोयंबटूर',
    Madurai: 'मदुरै',
    'Nilgiris (Ooty)': 'नीलगिरि (ऊटी)',
    Ooty: 'ऊटी',
    'Dindigul (Kodaikanal)': 'डिंडीगुल (कोडाइकनाल)',
    Kodaikanal: 'कोडाइकनाल',
    'Idukki (Munnar)': 'इडुक्की (मुन्नार)',
    Munnar: 'मुन्नार',
    'Ernakulam (Kochi)': 'एर्नाकुलम (कोच्चि)',
    'Bengaluru Urban': 'बेंगलुरु शहरी',
    Bengaluru: 'बेंगलुरु',
    Mysuru: 'मैसूरु',
    Mumbai: 'मुंबई',
    Pune: 'पुणे',
    'North Goa': 'उत्तरी गोवा',
    'South Goa': 'दक्षिणी गोवा',
    'New Delhi': 'नई दिल्ली',
    Jaipur: 'जयपुर',
    Agra: 'आगरा',
    Varanasi: 'वाराणसी',
    Kolkata: 'कोलकाता',
    Hyderabad: 'हैदराबाद',
    Singapore: 'सिंगापुर',
    Thailand: 'थाईलैंड',
    Malaysia: 'मलेशिया',
    'United Arab Emirates': 'संयुक्त अरब अमीरात',
    'United Kingdom': 'यूनाइटेड किंगडम',
    'United States': 'संयुक्त राज्य अमेरिका',
  },
  te: {
    India: 'భారతదేశం',
    'Tamil Nadu': 'తమిళనాడు',
    Puducherry: 'పుదుచ్చేరి',
    Kerala: 'కేరళ',
    Karnataka: 'కర్ణాటక',
    Maharashtra: 'మహారాష్ట్ర',
    Goa: 'గోవా',
    Delhi: 'ఢిల్లీ',
    Rajasthan: 'రాజస్థాన్',
    Telangana: 'తెలంగాణ',
    'Andhra Pradesh': 'ఆంధ్రప్రదేశ్',
    Chennai: 'చెన్నై',
    Vellore: 'వెల్లూరు',
    Coimbatore: 'కోయంబత్తూర్',
    Madurai: 'మదురై',
    'Nilgiris (Ooty)': 'నీలగిరి (ఊటీ)',
    Ooty: 'ఊటీ',
    'Dindigul (Kodaikanal)': 'దిండిగల్ (కొడైకెనాల్)',
    Kodaikanal: 'కొడైకెనాల్',
    'Idukki (Munnar)': 'ఇడుక్కి (మున్నార్)',
    Munnar: 'మున్నార్',
    'Bengaluru Urban': 'బెంగళూరు అర్బన్',
    Bengaluru: 'బెంగళూరు',
    Mysuru: 'మైసూరు',
    Mumbai: 'ముంబై',
    'North Goa': 'నార్త్ గోవా',
    'South Goa': 'సౌత్ గోవా',
    'New Delhi': 'న్యూఢిల్లీ',
    Jaipur: 'జైపూర్',
    Hyderabad: 'హైదరాబాద్',
    Visakhapatnam: 'విశాఖపట్నం',
    Tirupati: 'తిరుపతి',
  },
  kn: {
    India: 'ಭಾರತ',
    'Tamil Nadu': 'ತಮಿಳುನಾಡು',
    Puducherry: 'ಪುದುಚೇರಿ',
    Kerala: 'ಕೇರಳ',
    Karnataka: 'ಕರ್ನಾಟಕ',
    Maharashtra: 'ಮಹಾರಾಷ್ಟ್ರ',
    Goa: 'ಗೋವಾ',
    Delhi: 'ದೆಹಲಿ',
    Rajasthan: 'ರಾಜಸ್ಥಾನ',
    Telangana: 'ತೆಲಂಗಾಣ',
    'Andhra Pradesh': 'ಆಂಧ್ರ ಪ್ರದೇಶ',
    Chennai: 'ಚೆನ್ನೈ',
    Vellore: 'ವೇಲೂರು',
    Coimbatore: 'ಕೊಯಮತ್ತೂರು',
    Madurai: 'ಮಧುರೈ',
    'Nilgiris (Ooty)': 'ನೀಲಗಿರಿ (ಊಟಿ)',
    Ooty: 'ಊಟಿ',
    'Dindigul (Kodaikanal)': 'ದಿಂಡಿಗಲ್ (ಕೊಡೈಕೆನಾಲ್)',
    Kodaikanal: 'ಕೊಡೈಕೆನಾಲ್',
    'Idukki (Munnar)': 'ಇಡುಕ್ಕಿ (ಮುನ್ನಾರ್)',
    Munnar: 'ಮುನ್ನಾರ್',
    'Bengaluru Urban': 'ಬೆಂಗಳೂರು ನಗರ',
    Bengaluru: 'ಬೆಂಗಳೂರು',
    Mysuru: 'ಮೈಸೂರು',
    Mumbai: 'ಮುಂಬೈ',
    'North Goa': 'ಉತ್ತರ ಗೋವಾ',
    'South Goa': 'ದಕ್ಷಿಣ ಗೋವಾ',
    'New Delhi': 'ನವದೆಹಲಿ',
    Jaipur: 'ಜೈಪುರ',
    Hyderabad: 'ಹೈದರಾಬಾದ್',
  },
  ml: {
    India: 'ഇന്ത്യ',
    'Tamil Nadu': 'തമിഴ്നാട്',
    Puducherry: 'പുതുച്ചേരി',
    Kerala: 'കേരളം',
    Karnataka: 'കർണാടക',
    Maharashtra: 'മഹാരാഷ്ട്ര',
    Goa: 'ഗോവ',
    Delhi: 'ഡൽഹി',
    Rajasthan: 'രാജസ്ഥാൻ',
    Telangana: 'തെലങ്കാന',
    'Andhra Pradesh': 'ആന്ധ്രാപ്രദേശ്',
    Chennai: 'ചെന്നൈ',
    Vellore: 'വെല്ലൂർ',
    Coimbatore: 'കോയമ്പത്തൂർ',
    Madurai: 'മധുരൈ',
    'Nilgiris (Ooty)': 'നീലഗിരി (ഊട്ടി)',
    Ooty: 'ഊട്ടി',
    'Dindigul (Kodaikanal)': 'ഡിണ്ടിഗൽ (കൊടൈക്കനാൽ)',
    Kodaikanal: 'കൊടൈക്കനാൽ',
    'Idukki (Munnar)': 'ഇടുക്കി (മൂന്നാർ)',
    Munnar: 'മൂന്നാർ',
    'Ernakulam (Kochi)': 'എറണാകുളം (കൊച്ചി)',
    'Bengaluru Urban': 'ബെംഗളൂരു നഗരം',
    Bengaluru: 'ബെംഗളൂരു',
    Mysuru: 'മൈസൂരു',
    Mumbai: 'മുംബൈ',
    'North Goa': 'നോർത്ത് ഗോവ',
    'South Goa': 'സൗത്ത് ഗോവ',
    'New Delhi': 'ന്യൂഡൽഹി',
    Jaipur: 'ജയ്പൂർ',
    Hyderabad: 'ഹൈദരാബാദ്',
  },
};

// Exact Tamil translations for curated district areas, famous places, food spots & dishes
const TAMIL_PHRASES = {
  // === Areas ===
  'Vellore Fort, Jalakandeswarar Temple & Sripuram Golden Temple':
    'வேலூர் கோட்டை, ஜலகண்டேஸ்வரர் கோவில் & ஸ்ரீபுரம் தங்கக் கோவில்',
  'Yelagiri Hills & Punganoor Lake': 'ஏலகிரி மலை & புங்கனூர் ஏரி',
  'Vainu Bappu Observatory, Amirthi Forest & Ratnagiri':
    'வைனு பாப்பு ஆய்வகம், அமிர்தி காடு & ரத்னகிரி',
  'Marina Beach, Mylapore & Triplicane': 'மெரினா கடற்கரை, மயிலாப்பூர் & திருவல்லிக்கேணி',
  'Mahabalipuram & ECR': 'மகாபலிபுரம் & ECR',
  'Botanical Garden, Ooty Lake & Doddabetta': 'தாவரவியல் பூங்கா, ஊட்டி ஏரி & தொட்டபெட்டா',
  'Coonoor & Sim’s Park': 'குன்னூர் & சிம்ஸ் பூங்கா',
  'Pykara Falls, Pine Forest & Wenlock Downs': 'பைக்காரா அருவி, பைன் காடு & வென்லாக் டவுன்ஸ்',
  'Coaker’s Walk, Kodai Lake & Bryant Park': 'கோக்கர்ஸ் வாக், கொடை ஏரி & பிரையன்ட் பூங்கா',
  'Pillar Rocks, Guna Caves & Vattakanal': 'பில்லர் ராக்ஸ், குணா குகை & வட்டக்கானல்',
  'Meenakshi Amman Temple, Thirumalai Nayakkar Palace & Town Hall':
    'மீனாட்சி அம்மன் கோவில், திருமலை நாயக்கர் மஹால் & டவுன் ஹால்',
  'Alagar Kovil, Samanar Hills & Puthu Mandapam': 'அழகர் கோவில், சமணர் மலை & புது மண்டபம்',
  'Adiyogi Isha, Marudhamalai & Race Course': 'ஆதியோகி ஈஷா, மருதமலை & ரேஸ் கோர்ஸ்',
  'Kovai Kutralam, Valparai Foothills & Brookefields':
    'கோவை குற்றாலம், வால்பாறை அடிவாரம் & புரூக்ஃபீல்ட்ஸ்',
  'White Town & Promenade Beach': 'ஒயிட் டவுன் & பிராமனேட் கடற்கரை',
  'Auroville & Chunnambar Boat House': 'ஆரோவில் & சுண்ணாம்பாறு படகு இல்லம்',
  'Fort Aguada, Baga & Calangute Coastline': 'அகுவாடா கோட்டை, பாகா & கலங்குட் கடற்கரை',
  'Old Goa & Fontainhas Latin Quarter': 'பழைய கோவா & ஃபோன்டைன்ஹாஸ் லத்தீன் பகுதி',
  'Cabo de Rama, Cola Lagoon & Palolem': 'காபோ டி ராமா, கோலா காயல் & பாலோலெம்',
  'Colva, Benaulim & Chandor Heritage': 'கோல்வா, பெனௌலிம் & சாண்டோர் பாரம்பரியம்',
  'Eravikulam, Tea Museum & Old Munnar': 'இரவிகுளம், தேயிலை அருங்காட்சியகம் & பழைய மூணாறு',
  'Mattupetty Dam, Echo Point & Top Station': 'மாட்டுப்பட்டி அணை, எக்கோ பாயின்ட் & டாப் ஸ்டேஷன்',
  'Fort Kochi, Chinese Fishing Nets & Mattancherry':
    'கோட்டை கொச்சி, சீன மீன் வலைகள் & மட்டஞ்சேரி',
  'Marine Drive, Cherai Beach & Hill Palace': 'மரைன் டிரைவ், செராய் கடற்கரை & ஹில் பேலஸ்',
  'Lalbagh, Cubbon Park & MG Road Core': 'லால்பாக், கப்பன் பூங்கா & எம்.ஜி. ரோடு',
  'Indiranagar, Ulsoor & Art District': 'இந்திராநகர், அல்சூர் & கலைப் பகுதி',
  'Mysore Palace, Chamundi Hills & Devaraja Market':
    'மைசூர் அரண்மனை, சாமுண்டி மலை & தேவராஜா சந்தை',
  'Brindavan Gardens, St. Philomena’s & Karanji Lake':
    'பிருந்தாவனம் தோட்டம், புனித பிலோமினா & கரஞ்சி ஏரி',
  'Colaba, Gateway of India & Marine Drive': 'கொலாபா, கேட்வே ஆஃப் இந்தியா & மரைன் டிரைவ்',
  'Bandra Fort, Bandstand & Juhu Beach': 'பாந்த்ரா கோட்டை, பேண்ட்ஸ்டாண்ட் & ஜுஹு கடற்கரை',
  'Amber Fort, Jal Mahal & Pink City Old Town': 'அம்பர் கோட்டை, ஜல் மஹால் & பிங்க் சிட்டி',
  'Nahargarh Fort, Albert Hall & Bapu Bazaar': 'நாகர்கர் கோட்டை, ஆல்பர்ட் ஹால் & பாபு பஜார்',
  'India Gate, Humayun’s Tomb & Connaught Place':
    'இந்தியா கேட், ஹுமாயூன் கல்லறை & கன்னாட் பிளேஸ்',
  'Red Fort, Chandni Chowk & Qutub Minar': 'செங்கோட்டை, சாந்தினி சவுக் & குதுப் மினார்',

  // === Vellore Places ===
  'Vellore Fort & Government Museum': 'வேலூர் கோட்டை & அரசு அருங்காட்சியகம்',
  'Jalakandeswarar Temple (Inside Fort)': 'ஜலகண்டேஸ்வரர் கோவில் (கோட்டைக்குள்)',
  'Sripuram Sri Lakshmi Narayani Golden Temple': 'ஸ்ரீபுரம் ஸ்ரீ லக்ஷ்மி நாராயணி தங்கக் கோவில்',
  'Yelagiri Nature Park & Musical Fountain': 'ஏலகிரி இயற்கை பூங்கா & இசை நீரூற்று',
  'Punganoor Lake Boating & Herbal Garden': 'புங்கனூர் ஏரி படகு சவாரி & மூலிகை தோட்டம்',
  'Swamimalai Hills Sunset Viewpoint & Jalagamparai Trail':
    'சுவாமிமலை சூரிய அஸ்தமன காட்சிமுனை & ஜலகம்பாறை பாதை',
  'Ratnagiri Murugan Hill Temple': 'ரத்னகிரி முருகன் மலைக்கோவில்',
  'Amirthi Zoological Park & Waterfall': 'அமிர்தி விலங்கியல் பூங்கா & அருவி',
  'Vainu Bappu Astronomical Observatory (Kavalur)': 'வைனு பாப்பு வானியல் ஆய்வகம் (காவலூர்)',

  // === Chennai Places ===
  'Marina Beach Sunrise & Lighthouse Tower': 'மெரினா கடற்கரை சூரிய உதயம் & கலங்கரை விளக்கம்',
  'Kapaleeshwarar Temple & Mylapore Tank': 'கபாலீஸ்வரர் கோவில் & மயிலாப்பூர் குளம்',
  'Parthasarathy Temple (Triplicane) & Santhome Basilica':
    'பார்த்தசாரதி கோவில் (திருவல்லிக்கேணி) & சாந்தோம் தேவாலயம்',
  'DakshinaChitra Heritage Museum (ECR)': 'தக்ஷிணசித்ரா பாரம்பரிய அருங்காட்சியகம் (ECR)',
  'Shore Temple, Arjuna’s Penance & Pancha Rathas': 'கடற்கரை கோவில், அர்ஜுனன் தவம் & பஞ்ச ரதங்கள்',
  'Covelong / Besant Nagar Elliot’s Beach Walk': 'கோவளம் / பெசன்ட் நகர் எலியட்ஸ் கடற்கரை நடை',

  // === Ooty Places ===
  'Government Botanical Garden': 'அரசு தாவரவியல் பூங்கா',
  'Ooty Lake Boating & Cycle Track': 'ஊட்டி ஏரி படகு சவாரி & சைக்கிள் பாதை',
  'Doddabetta Peak Observatory & Rose Garden': 'தொட்டபெட்டா சிகரம் & ரோஜா பூங்கா',
  'Nilgiri Mountain Railway Toy Train to Coonoor': 'குன்னூர் நீலகிரி மலை ரயில் பயணம்',
  'Sim’s Park Botanical Terrace Walk': 'சிம்ஸ் பூங்கா தாவரவியல் நடை',
  'Dolphin’s Nose & Lamb’s Rock Viewpoint': 'டால்பின் நோஸ் & லாம்ப்ஸ் ராக் காட்சிமுனை',
  'Shooting Point (Wenlock Downs)': 'ஷூட்டிங் பாயின்ட் (வென்லாக் டவுன்ஸ்)',
  'Pykara Lake Speedboat & Waterfalls': 'பைக்காரா ஏரி படகு சவாரி & அருவி',
  'Pine Forest Sunset Trail': 'பைன் காடு சூரிய அஸ்தமன பாதை',

  // === Kodaikanal Places ===
  'Coaker’s Walk Misty Morning Trail': 'கோக்கர்ஸ் வாக் பனிமூட்ட காலை நடை',
  'Bryant Park & Kodai Lake Cycling': 'பிரையன்ட் பூங்கா & கொடை ஏரி சைக்கிள் பயணம்',
  'Upper Lake View & Kurinji Andavar Temple': 'அப்பர் லேக் காட்சி & குறிஞ்சி ஆண்டவர் கோவில்',
  'Moir Point & Pine Forest Trail': 'மொய்ர் பாயின்ட் & பைன் காடு பாதை',
  'Guna Caves & Pillar Rocks Viewpoint': 'குணா குகை & பில்லர் ராக்ஸ் காட்சிமுனை',
  'Vattakanal Dolphin’s Nose Trek': 'வட்டக்கானல் டால்பின் நோஸ் மலையேற்றம்',

  // === Madurai Places ===
  'Meenakshi Amman Temple Darshan': 'மீனாட்சி அம்மன் கோவில் தரிசனம்',
  'Thirumalai Nayakkar Mahal': 'திருமலை நாயக்கர் மஹால்',
  'Gandhi Memorial Museum & Vandiyur Teppakulam': 'காந்தி நினைவு அருங்காட்சியகம் & வண்டியூர் தெப்பக்குளம்',
  'Alagar Kovil & Pazhamudhir Solai': 'அழகர் கோவில் & பழமுதிர்சோலை',
  'Samanar Malai Ancient Caves': 'சமணர் மலை பண்டைய குகைகள்',
  'Puthu Mandapam Handicraft Walk': 'புது மண்டபம் கைவினை நடை',

  // === Coimbatore Places ===
  'Marudhamalai Hill Temple': 'மருதமலை முருகன் கோவில்',
  'Gass Forest Museum & VOC Park': 'காஸ் வன அருங்காட்சியகம் & வ.உ.சி. பூங்கா',
  'Adiyogi Statue & Isha Yoga Center (Velliangiri)': 'ஆதியோகி சிலை & ஈஷா யோகா மையம் (வெள்ளிங்கிரி)',
  'Kovai Kutralam Waterfalls (Siruvani)': 'கோவை குற்றாலம் அருவி (சிறுவாணி)',
  'Perur Pateeswarar Temple': 'பேரூர் பட்டீஸ்வரர் கோவில்',
  'Race Course Road Evening Heritage Walk': 'ரேஸ் கோர்ஸ் சாலை மாலை பாரம்பரிய நடை',

  // === Puducherry Places ===
  'Rock Beach (Promenade) Sunrise Walk': 'ராக் கடற்கரை (பிராமனேட்) சூரிய உதய நடை',
  'Sri Aurobindo Ashram': 'ஸ்ரீ அரவிந்தர் ஆசிரமம்',
  'French Quarter Heritage Lanes & Basilica': 'பிரஞ்சு பகுதி பாரம்பரிய தெருக்கள் & தேவாலயம்',
  'Bharathi Park & Puducherry Museum': 'பாரதி பூங்கா & புதுச்சேரி அருங்காட்சியகம்',
  'Auroville Matrimandir Viewpoint': 'ஆரோவில் மாத்ரிமந்திர் காட்சிமுனை',
  'Serenity Beach & Surf Walk': 'செரனிட்டி கடற்கரை நடை',
  'Chunnambar Boat House & Paradise Beach': 'சுண்ணாம்பாறு படகு இல்லம் & பாரடைஸ் கடற்கரை',

  // === Goa Places ===
  'Fort Aguada & Sinquerim Lighthouse': 'அகுவாடா கோட்டை & சின்குவெரிம் கலங்கரை விளக்கம்',
  'Candolim & Calangute Beachfront': 'கண்டோலிம் & கலங்குட் கடற்கரை',
  'Chapora Fort Sunset Point & Vagator': 'சபோரா கோட்டை சூரிய அஸ்தமன காட்சி & வாகடோர்',
  'Basilica of Bom Jesus & Se Cathedral': 'போம் ஜீசஸ் பசிலிக்கா & சே கதீட்ரல்',
  'Fontainhas Coloured Heritage Streets': 'ஃபோன்டைன்ஹாஸ் வண்ண பாரம்பரிய தெருக்கள்',
  'Dona Paula Jetty & Mandovi River Cruise': 'டோனா பவுலா ஜெட்டி & மாண்டோவி நதிப் பயணம்',
  'Cabo de Rama Fort Cliff View': 'காபோ டி ராமா கோட்டை குன்று காட்சி',
  'Cola Beach Lagoon Kayaking': 'கோலா கடற்கரை காயல் படகு பயணம்',
  'Palolem Crescent Beach Sunset': 'பாலோலெம் கடற்கரை சூரிய அஸ்தமனம்',
  'Menezes Braganza Heritage Mansion (Chandor)': 'மெனிசஸ் பிரகன்சா பாரம்பரிய மாளிகை (சாண்டோர்)',
  'Benaulim Quiet Shoreline': 'பெனௌலிம் அமைதியான கடற்கரை',
  'Colva Beach Promenade Evening': 'கோல்வா கடற்கரை மாலை நடை',

  // === Kerala Places ===
  'Eravikulam National Park (Rajamalai)': 'இரவிகுளம் தேசிய பூங்கா (ராஜமலை)',
  'Tata Tea Museum (Nallathanni)': 'டாடா தேயிலை அருங்காட்சியகம் (நல்லத்தண்ணி)',
  'Blossom Hydel Park & Town Market': 'பிளாசம் ஹைடல் பூங்கா & நகர சந்தை',
  'Mattupetty Dam Boating': 'மாட்டுப்பட்டி அணை படகு சவாரி',
  'Echo Point & Kundala Lake': 'எக்கோ பாயின்ட் & குண்டலா ஏரி',
  'Top Station Cloud Viewpoint': 'டாப் ஸ்டேஷன் மேகக் காட்சிமுனை',
  'Chinese Fishing Nets & Vasco da Gama Square': 'சீன மீன் வலைகள் & வாஸ்கோடகாமா சதுக்கம்',
  'Mattancherry Dutch Palace & Jew Town': 'மட்டஞ்சேரி டச்சு அரண்மனை & ஜூ டவுன்',
  'St. Francis Church & Fort Kochi Beach Sunset': 'புனித பிரான்சிஸ் தேவாலயம் & கொச்சி கடற்கரை',
  'Hill Palace Museum (Tripunithura)': 'ஹில் பேலஸ் அருங்காட்சியகம் (திருப்பூணித்துறை)',
  'Marine Drive Backwater Ferry Ride': 'மரைன் டிரைவ் படகு சவாரி',
  'Cherai Beach Sunset Shore': 'செராய் கடற்கரை சூரிய அஸ்தமனம்',

  // === Karnataka Places ===
  'Lalbagh Botanical Garden Glass House': 'லால்பாக் தாவரவியல் பூங்கா கண்ணாடி மாளிகை',
  'Cubbon Park & Vidhana Soudha Photo Walk': 'கப்பன் பூங்கா & விதான சௌதா நடை',
  'Bangalore Palace & Church Street': 'பெங்களூரு அரண்மனை & சர்ச் ஸ்ட்ரீட்',
  'ISKCON Temple & Orion Lakeside': 'இஸ்கான் கோவில் & ஓரியன் ஏரிக்கரை',
  'National Gallery of Modern Art': 'தேசிய நவீன கலைக்கூடம்',
  'Indiranagar 100ft Road Walk & Boutiques': 'இந்திராநகர் 100 அடி சாலை நடை',
  'Chamundi Hill Temple & Nandi Statue': 'சாமுண்டி மலைக்கோவில் & நந்தி சிலை',
  'Mysore Palace Royal Durbar Tour': 'மைசூர் அரண்மனை தர்பார் சுற்றுலா',
  'Devaraja Flower Market & Illuminated Palace View': 'தேவராஜா பூச்சந்தை & ஒளிரும் அரண்மனை',
  'St. Philomena’s Neo-Gothic Cathedral': 'புனித பிலோமினா தேவாலயம்',
  'Karanji Lake Nature Park & Aviary': 'கரஞ்சி ஏரி இயற்கை பூங்கா & பறவைக்கூடம்',
  'Brindavan Gardens Musical Fountain': 'பிருந்தாவனம் தோட்டம் இசை நீரூற்று',

  // === Mumbai, Jaipur & Delhi Places ===
  'Gateway of India & Elephanta Ferry Jetty': 'கேட்வே ஆஃப் இந்தியா & எலிபண்டா படகு துறை',
  'Chhatrapati Shivaji Maharaj Vastu Sangrahalaya & Kala Ghoda':
    'சத்ரபதி சிவாஜி மகாராஜ் அருங்காட்சியகம் & கலா கோடா',
  'Marine Drive Queen’s Necklace & Girgaum Chowpatty':
    'மரைன் டிரைவ் & கிர்காம் சவுப்பட்டி',
  'Siddhivinayak Temple & Worli Sea Face': 'சித்திவிநாயகர் கோவில் & வொர்லி கடற்கரை',
  'Bandra Fort, Mount Mary & Carter Road Walk': 'பாந்த்ரா கோட்டை, மவுண்ட் மேரி & கார்ட்டர் ரோடு',
  'Juhu Beach Sunset': 'ஜுஹு கடற்கரை சூரிய அஸ்தமனம்',
  'Amber (Amer) Fort & Sheesh Mahal': 'அம்பர் கோட்டை & ஷீஷ் மஹால்',
  'Jal Mahal Photo Stop & City Palace': 'ஜல் மஹால் & நகர அரண்மனை',
  'Hawa Mahal & Jantar Mantar': 'ஹவா மஹால் & ஜந்தர் மந்தர்',
  'Albert Hall Museum': 'ஆல்பர்ட் ஹால் அருங்காட்சியகம்',
  'Patrika Gate & Birla Mandir': 'பத்ரிகா கேட் & பிர்லா மந்திர்',
  'Nahargarh Fort Sunset Over Pink City': 'நாகர்கர் கோட்டை சூரிய அஸ்தமனம்',
  'Humayun’s Tomb & Sunder Nursery': 'ஹுமாயூன் கல்லறை & சுந்தர் நர்சரி',
  'India Gate & Kartavya Path Walk': 'இந்தியா கேட் & கர்தவ்ய பாதை நடை',
  'Connaught Place & Agrasen ki Baoli': 'கன்னாட் பிளேஸ் & அக்ரசென் கி பாவோலி',
  'Red Fort (Lal Qila) & Jama Masjid': 'செங்கோட்டை & ஜமா மஸ்ஜித்',
  'Qutub Minar Archaeological Complex': 'குதுப் மினார் தொல்பொருள் வளாகம்',
  'Hauz Khas Village Lake & Fort': 'ஹவுஸ் காஸ் ஏரி & கோட்டை',

  // === Common Food Spots & Dishes ===
  'Hotel Aryaas / Darling Residency': 'ஹோட்டல் ஆர்யாஸ் / டார்லிங் ரெசிடென்சி',
  'Ambur Star Biryani / Arcot Kitchen': 'ஆம்பூர் ஸ்டார் பிரியாணி / ஆற்காடு கிச்சன்',
  'Arcot Makkan Peda Sweet Stall': 'ஆற்காடு மக்கன் பேடா இனிப்பகம்',
  'Rangalaya Royal / Darling Bakery': 'ரங்காலயா ராயல் / டார்லிங் பேக்கரி',
  'Athanavoor Hill Tiffin Centre': 'அத்தனாவூர் மலை டிபன் சென்டர்',
  'Nigress / Hilltop Family Mess': 'நைக்ரஸ் / ஹில்டாப் குடும்ப மெஸ்',
  'Yelagiri Jackfruit & Honey Stalls': 'ஏலகிரி பலாப்பழம் & தேன் கடைகள்',
  'Vellore Kitchen / China Town': 'வேலூர் கிச்சன் / சைனா டவுன்',
  'Sri Murugan Bhavan (Katpadi)': 'ஸ்ரீ முருகன் பவன் (காட்பாடி)',
  'Arcot Heritage Biryani Point': 'ஆற்காடு பாரம்பரிய பிரியாணி பாயின்ட்',
  'Katpadi Bakery Corner': 'காட்பாடி பேக்கரி கார்னர்',
  'Vellore Food Bazaar': 'வேலூர் உணவு பஜார்',
  'Ratna Cafe (Triplicane)': 'ரத்னா கஃபே (திருவல்லிக்கேணி)',
  'Karpagambal Mess (Mylapore)': 'கற்பகாம்பாள் மெஸ் (மயிலாப்பூர்)',
  'Marina Beach Stalls': 'மெரினா கடற்கரை கடைகள்',
  'Murugan Idli Shop / Sangeetha': 'முருகன் இட்லி கடை / சங்கீதா',
  'Baker Street': 'பேக்கர் ஸ்ட்ரீட்',
  'Surguru Veg / Villa Shanti': 'சூர்குரு சைவம் / வில்லா சாந்தி',
  'Promenade Beach Carts': 'பிராமனேட் கடற்கரை கடைகள்',
  'Coromandel Cafe': 'கோரமண்டல் கஃபே',
  'Bread & Chocolate (Auroville)': 'பிரெட் & சாக்லேட் (ஆரோவில்)',
  'Auroville Solar Kitchen / Tantos': 'ஆரோவில் சோலார் கிச்சன் / டான்டோஸ்',
  'Marc’s Cafe': 'மார்க்ஸ் கஃபே',
  'Le Dupleix Courtyard': 'லீ டுப்ளெக்ஸ் கோர்ட்யார்ட்',
  'Murugan Idli Shop (West Masi)': 'முருகன் இட்லி கடை (மேல மாசி)',
  'Kumar Mess / Sree Sabarees': 'குமார் மெஸ் / ஸ்ரீ சபரீஸ்',
  'Famous Jigarthanda (Vilakkuthoon)': 'பிரபல ஜிகர்தண்டா (விளக்குத்தூண்)',
  'Konar Mess (Simmakkal)': 'கோனார் மெஸ் (சிம்மக்கல்)',
  'Modern Restaurant (Netaji Rd)': 'மாடர்ன் உணவகம் (நேதாஜி சாலை)',
  'Amma Mess (Alagar Kovil Rd)': 'அம்மா மெஸ் (அழகர் கோவில் சாலை)',
  'Simmakkal Paruthi Paal Stall': 'சிம்மக்கல் பருத்திப் பால் கடை',
  'Temple City Restaurant': 'டெம்பிள் சிட்டி உணவகம்',
  'Annapoorna Gowrishankar': 'அன்னபூர்ணா கௌரிசங்கர்',
  'HMR / Haribhavanam': 'HMR / ஹரிபவனம்',
  'That’s Y Food / RS Puram Stalls': 'தட்ஸ் ஒய் ஃபுட் / ஆர்.எஸ். புரம் கடைகள்',
  'Valarmathi Kongu Mess': 'வளர்மதி கொங்கு மெஸ்',
  'Ghee Pongal, Medu Vada & Filter Coffee': 'நெய் பொங்கல், மெது வடை & ஃபில்டர் காபி',
  'Authentic Seeraga Samba Ambur Biryani & Chicken 65':
    'சீரக சம்பா ஆம்பூர் பிரியாணி & சிக்கன் 65',
  'Famous Arcot Makkan Peda & Badam Milk': 'பிரபல ஆற்காடு மக்கன் பேடா & பாதாம் பால்',
  'South Indian Thali / Parotta & Salna': 'தென்னிந்திய சாப்பாடு / பரோட்டா & சால்னா',
  'Hot Idli, Kal Dosa & Mountain Tea': 'சூடான இட்லி, கல் தோசை & மலைத் தேநீர்',
  'Kongu & Arcot Style Meals with Rasam': 'கொங்கு & ஆற்காடு பாணி சாப்பாடு, ரசம்',
  'Fresh Hill Honey, Masala Corn & Chai': 'புதிய மலைத் தேன், மசாலா சோளம் & தேநீர்',
  'Pepper Chicken / Paneer Roast & Fried Rice':
    'மிளகு சிக்கன் / பன்னீர் ரோஸ்ட் & ஃப்ரைடு ரைஸ்',
  'Rava Dosa, Pongal & Filter Coffee': 'ரவா தோசை, பொங்கல் & ஃபில்டர் காபி',
  'Arcot Mutton/Veg Biryani & Brinjal Curry':
    'ஆற்காடு மட்டன்/சைவ பிரியாணி & கத்திரிக்காய் குழம்பு',
  'Warm Egg/Veg Puffs & Rose Milk': 'சூடான முட்டை/சைவ பஃப்ஸ் & ரோஸ் மில்க்',
  'Kothu Parotta & Crispy Dosas': 'கொத்து பரோட்டா & மொறுமொறு தோசைகள்',
  'Idli Drenched in Sambar & Filter Coffee': 'சாம்பார் இட்லி & ஃபில்டர் காபி',
  'Traditional Tamil Meals & Keerai Vadai': 'பாரம்பரிய தமிழ் சாப்பாடு & கீரை வடை',
  'Marina Sundal, Molaga Bajji & Mango Slices': 'மெரினா சுண்டல், மிளகாய் பஜ்ஜி & மாங்காய்',
  'Podi Idli, Kal Dosa & Madurai Jigarthanda': 'பொடி இட்லி, கல் தோசை & மதுரை ஜிகர்தண்டா',
  'Croissants, Quiche & Fresh Brewed Coffee': 'க்ரோசான்ட்ஸ், கிச் & புதிய காபி',
  'South Indian Thali / Coastal Platter': 'தென்னிந்திய சாப்பாடு / கடலோர உணவு',
  'Masala Sundal, Cold Coffee & Crepes': 'மசாலா சுண்டல், குளிர் காபி & கிரேப்ஸ்',
  'Pondy Seafood / Wood-Fired Flatbread': 'பாண்டி கடல் உணவு / விறகு அடுப்பு பிளாட்பிரெட்',
  'Sourdough Toast & Smoothie Bowl': 'சோர்டோ டோஸ்ட் & ஸ்மூத்தி பவுல்',
  'Organic Lunch / Wood-Fired Pizza': 'இயற்கை மதிய உணவு / விறகு அடுப்பு பீட்சா',
  'Artisanal Pour-Over & Banana Cake': 'கலை காபி & வாழைப்பழ கேக்',
  'Franco-Tamil Pepper Roast & Rice': 'பிரெஞ்சு-தமிழ் மிளகு ரோஸ்ட் & சாதம்',
  'Mallige Idli, 4 Chutneys & Coffee': 'மல்லிகை இட்லி, 4 சட்னி & காபி',
  'Madurai Virundhu / Mutton & Veg Meals': 'மதுரை விருந்து / மட்டன் & சைவ சாப்பாடு',
  'Signature Madurai Jigarthanda': 'பிரபல மதுரை ஜிகர்தண்டா',
  'Kari Dosa, Bun Parotta & Salna': 'கறி தோசை, பன் பரோட்டா & சால்னா',
  'Kaima Idli, Pongal & Filter Coffee': 'கைமா இட்லி, பொங்கல் & ஃபில்டர் காபி',
  'Traditional Banana Leaf Lunch': 'பாரம்பரிய வாழை இலை சாப்பாடு',
  'Warm Paruthi Paal & Crisp Vada': 'சூடான பருத்திப் பால் & மொறுமொறு வடை',
  'Bun Parotta, Kothu & Filter Coffee': 'பன் பரோட்டா, கொத்து & ஃபில்டர் காபி',
  'Ghee Roast, Sambar Vada & Filter Coffee': 'நெய் ரோஸ்ட், சாம்பார் வடை & ஃபில்டர் காபி',
  'Kongu Nattu Chicken / Veg Virundhu': 'கொங்கு நாட்டுக்கோழி / சைவ விருந்து',
  'Kalan Masala & Hot Filter Kaapi': 'காளான் மசாலா & சூடான ஃபில்டர் காபி',
  'Arisi Paruppu Sadam & Elaneer Payasam': 'அரிசி பருப்பு சாதம் & இளநீர் பாயாசம்',
  'Hot Idli-Vada, Dosa & Nilgiri Tea': 'சூடான இட்லி-வடை, தோசை & நீலகிரி தேநீர்',
  'Homemade Fudge & Hot Chocolate': 'வீட்டு சாக்லேட் ஃபட்ஜ் & ஹாட் சாக்லேட்',
  'Fresh Masala Chai & Varkey Biscuits': 'புதிய மசாலா டீ & வர்க்கி பிஸ்கட்',
  'Traditional Tiffin & Mess': 'பாரம்பரிய டிபன் & மெஸ்',
  'Regional Banana Leaf Mess': 'பிராந்திய வாழை இலை மெஸ்',
  'Town Street Stall': 'நகர தெருக் கடை',
  'Heritage Courtyard Kitchen': 'பாரம்பரிய உணவகம்',
  'Seeraga Samba Biryani / Tamil Virundhu Meals':
    'சீரக சம்பா பிரியாணி / தமிழ் விருந்து சாப்பாடு',
  'Hot Masala Sundal, Bajji & Jigarthanda': 'சூடான மசாலா சுண்டல், பஜ்ஜி & ஜிகர்தண்டா',
  'Kothu Parotta, Chettinad Roast & Payasam':
    'கொத்து பரோட்டா, செட்டிநாடு ரோஸ்ட் & பாயாசம்',
  'Fresh Bakes, Local Breakfast & Hot Tea/Coffee':
    'புதிய பேக்கரி உணவு, உள்ளூர் காலை உணவு & சூடான தேநீர்/காபி',
  'Hot Masala Chai & Crispy Local Bites': 'சூடான மசாலா தேநீர் & மொறுமொறு சிற்றுண்டி',
  'Charcoal Grill / Curry Bowl & Breads': 'கிரில் / குழம்பு & ரொட்டிகள்',
  'Traditional Morning Combo & Beverage': 'பாரம்பரிய காலை உணவு & பானம்',
  'Regional Curries, Rice & Lassi/Buttermilk': 'பிராந்திய குழம்புகள், சாதம் & மோர்/லஸ்ஸி',
  'Regional Street Chaat & Traditional Sweets': 'தெருச் சாட் & பாரம்பரிய இனிப்புகள்',
  'Chef Signature Dinner & Regional Sweet': 'சிறப்பு இரவு உணவு & பாரம்பரிய இனிப்பு',
  'Local Savory Snacks & Refreshments': 'உள்ளூர் சிற்றுண்டி & பானங்கள்',
  'Regional Specialty Dinner & Dessert': 'பிராந்திய சிறப்பு இரவு உணவு & இனிப்பு',
};

// Reusable multi-language phrase translations for fallback templates
const FALLBACK_TEMPLATES = {
  ta: {
    area1: (d) => `${d} பழைய பாரம்பரிய பகுதி, புகழ்பெற்ற கோவில் / நினைவுச்சின்னம் & நகர மையம்`,
    area2: (d) => `${d} இயற்கை நீர்க்கரை, மலை / தாவரவியல் காப்பகம் & சூரிய அஸ்தமன காட்சிமுனை`,
    area3: (d, s) => `${d} கைவினை கிராமங்கள் & ${s} புறநகர் பயணம்`,
    place1a: (d) => `${d} பாரம்பரிய நினைவுச்சின்னம் & வரலாற்று மையம்`,
    place1b: (d) => `${d} மாவட்ட அருங்காட்சியகம் & கலைக்கூடம்`,
    place1c: (d) => `${d} மாலை உலா பாதை & உள்ளூர் பஜார்`,
    place2a: (d) => `${d} சூரிய உதய மலை / நீர்க்கரை பூங்கா`,
    place2b: (d) => `${d} தாவரவியல் பூங்கா / இயற்கை ஏரி`,
    place2c: (d) => `${d} சூரிய அஸ்தமன காட்சிமுனை & படகு சவாரி`,
    place3a: (d) => `${d} கைத்தறி & கைவினைக் கூடங்கள்`,
    place3b: (d) => `${d} புறநகர் இயற்கை & அருவி / கோட்டை பாதை`,
    place3c: (d) => `${d} இரவு உணவு & நினைவுப்பொருள் சதுக்கம்`,
    spotBreakfast: (d) => `${d} காலை டிபன் & கஃபே`,
    spotLunch: (d) => `மத்திய ${d} உணவகம்`,
    spotSnacks: (d) => `${d} பழைய சந்தைக் கடை`,
    spotDinner: (d) => `${d} பாரம்பரிய உணவகம்`,
    spotLakeside: (d) => `${d} ஏரிக்கரை கஃபே & பேக்கரி`,
    spotGarden: (d) => `${d} தோட்ட உணவகம்`,
    spotViewpoint: 'காட்சிமுனை தேநீர் & சிற்றுண்டி கடை',
    spotRiverside: (d) => `${d} நதிக்கரை கிரில்`,
    spotSquare: (d) => `${d} நகர சதுக்க உணவகம்`,
    spotHighway: (s) => `${s} நெடுஞ்சாலை உணவகம்`,
    spotNightSquare: 'இரவு சதுக்க தெருக் கடைகள்',
    spotRooftop: (d) => `${d} மாடி உணவகம்`,
    extended: (n) => ` (கூடுதல் சுற்றுலா — நாள் ${n})`,
  },
  hi: {
    area1: (d) => `${d} पुराना विरासत क्षेत्र, प्रमुख मंदिर / स्मारक और शहर केंद्र`,
    area2: (d) => `${d} सुंदर जलतट, पहाड़ी / वनस्पति उद्यान और सूर्यास्त दृश्य बिंदु`,
    area3: (d, s) => `${d} शिल्प ग्राम और ${s} बाहरी क्षेत्र भ्रमण`,
    place1a: (d) => `${d} विरासत स्मारक और ऐतिहासिक केंद्र`,
    place1b: (d) => `${d} जिला संग्रहालय और सांस्कृतिक दीर्घा`,
    place1c: (d) => `${d} शाम का भ्रमण पथ और स्थानीय बाजार`,
    place2a: (d) => `${d} सूर्योदय पहाड़ी / जलतट पार्क`,
    place2b: (d) => `${d} वनस्पति उद्यान / सुंदर झील`,
    place2c: (d) => `${d} सूर्यास्त दृश्य बिंदु और नौका विहार`,
    place3a: (d) => `${d} हथकरघा और शिल्प स्टूडियो`,
    place3b: (d) => `${d} प्रकृति और झरना / किला मार्ग`,
    place3c: (d) => `${d} रात्रि भोजन और स्मृति चिह्न चौक`,
    spotBreakfast: (d) => `${d} सुबह का टिफिन और कैफ़े`,
    spotLunch: (d) => `मध्य ${d} किचन`,
    spotSnacks: (d) => `${d} पुरानी बाज़ार दुकान`,
    spotDinner: (d) => `${d} हेरिटेज बिस्ट्रो`,
    spotLakeside: (d) => `${d} झील किनारे कैफ़े और बेकरी`,
    spotGarden: (d) => `${d} गार्डन डाइनिंग`,
    spotViewpoint: 'व्यू-पॉइंट चाय और स्नैक कॉर्नर',
    spotRiverside: (d) => `${d} रिवरसाइड ग्रिल`,
    spotSquare: (d) => `${d} टाउन स्क्वायर डाइनर`,
    spotHighway: (s) => `${s} हाईवे स्पाइस किचन`,
    spotNightSquare: 'नाइट स्क्वायर स्ट्रीट कार्ट्स',
    spotRooftop: (d) => `${d} रूफटॉप डाइनिंग`,
    extended: (n) => ` (विस्तारित भ्रमण — दिन ${n})`,
  },
  te: {
    area1: (d) => `${d} పాత వారసత్వ ప్రాంతం, ప్రముఖ దేవాలయం / స్మారకం & పట్టణ కేంద్రం`,
    area2: (d) => `${d} సుందర జలతీరం, కొండలు / బొటానికల్ రిజర్వ్ & సూర్యాస్తమయ కేంద్రం`,
    area3: (d, s) => `${d} హస్తకళా గ్రామాలు & ${s} పరిసర ప్రాంత పర్యటన`,
    place1a: (d) => `${d} వారసత్వ స్మారకం & చారిత్రక కేంద్రం`,
    place1b: (d) => `${d} జిల్లా మ్యూజియం & సాంస్కృతిక గ్యాలరీ`,
    place1c: (d) => `${d} సాయంత్రం వాక్ & స్థానిక బజార్`,
    place2a: (d) => `${d} సూర్యోదయ కొండ / జలతీర పార్క్`,
    place2b: (d) => `${d} బొటానికల్ రిజర్వ్ / అందమైన సరస్సు`,
    place2c: (d) => `${d} సూర్యాస్తమయ వ్యూ పాయింట్ & బోటింగ్`,
    place3a: (d) => `${d} చేనేత & హస్తకళా స్టూడియోలు`,
    place3b: (d) => `${d} ప్రకృతి & జలపాతం / కోట మార్గం`,
    place3c: (d) => `${d} రాత్రి భోజనం & సావనీర్ స్క్వేర్`,
    spotBreakfast: (d) => `${d} మార్నింగ్ టిఫిన్ & కేఫ్`,
    spotLunch: (d) => `సెంట్రల్ ${d} కిచెన్`,
    spotSnacks: (d) => `${d} పాత మార్కెట్ స్టాల్`,
    spotDinner: (d) => `${d} హెరిటేజ్ బిస్ట్రో`,
    spotLakeside: (d) => `${d} లేక్‌సైడ్ కేఫ్ & బేకరీ`,
    spotGarden: (d) => `${d} గార్డెన్ డైనింగ్`,
    spotViewpoint: 'వ్యూపాయింట్ టీ & స్నాక్ కార్నర్',
    spotRiverside: (d) => `${d} రివర్‌సైడ్ గ్రిల్`,
    spotSquare: (d) => `${d} టౌన్ స్క్వేర్ డైనర్`,
    spotHighway: (s) => `${s} హైవే స్పైస్ కిచెన్`,
    spotNightSquare: 'నైట్ స్క్వేర్ స్ట్రీట్ కార్ట్స్',
    spotRooftop: (d) => `${d} రూఫ్‌టాప్ డైనింగ్`,
    extended: (n) => ` (విస్తృత పర్యటన — రోజు ${n})`,
  },
  kn: {
    area1: (d) => `${d} ಹಳೆಯ ಪರಂಪರೆ ಪ್ರದೇಶ, ಪ್ರಮುಖ ದೇವಾಲಯ / ಸ್ಮಾರಕ & ನಗರ ಕೇಂದ್ರ`,
    area2: (d) => `${d} ಸುಂದರ ಜಲತೀರ, ಬೆಟ್ಟಗಳು / ಸಸ್ಯಶಾಸ್ತ್ರೀಯ ಉದ್ಯಾನ & ಸೂರ್ಯಾಸ್ತ ವೀಕ್ಷಣಾ ಸ್ಥಳ`,
    area3: (d, s) => `${d} ಕರಕುಶಲ ಗ್ರಾಮಗಳು & ${s} ಹೊರವಲಯ ಪ್ರವಾಸ`,
    place1a: (d) => `${d} ಪರಂಪರೆ ಸ್ಮಾರಕ & ಐತಿಹಾಸಿಕ ಕೇಂದ್ರ`,
    place1b: (d) => `${d} ಜಿಲ್ಲಾ ವಸ್ತುಸಂಗ್ರಹಾಲಯ & ಸಾಂಸ್ಕೃತಿಕ ಗ್ಯಾಲರಿ`,
    place1c: (d) => `${d} ಸಂಜೆಯ ನಡಿಗೆ & ಸ್ಥಳೀಯ ಬಜಾರ್`,
    place2a: (d) => `${d} ಸೂರ್ಯೋದಯ ಬೆಟ್ಟ / ಜಲತೀರ ಉದ್ಯಾನ`,
    place2b: (d) => `${d} ಸಸ್ಯಶಾಸ್ತ್ರೀಯ ಉದ್ಯಾನ / ಸುಂದರ ಕೆರೆ`,
    place2c: (d) => `${d} ಸೂರ್ಯಾಸ್ತ ವೀಕ್ಷಣಾ ಸ್ಥಳ & ದೋಣಿ ವಿಹಾರ`,
    place3a: (d) => `${d} ಕೈಮಗ್ಗ & ಕರಕುಶಲ ಸ್ಟುಡಿಯೋಗಳು`,
    place3b: (d) => `${d} ಪ್ರಕೃತಿ & ಜಲಪಾತ / ಕೋಟೆ ಮಾರ್ಗ`,
    place3c: (d) => `${d} ರಾತ್ರಿ ಆಹಾರ & ನೆನಪಿನ ವಸ್ತು ಚೌಕ`,
    spotBreakfast: (d) => `${d} ಬೆಳಗಿನ ಟಿಫಿನ್ & ಕೆಫೆ`,
    spotLunch: (d) => `ಸೆಂಟ್ರಲ್ ${d} ಕಿಚನ್`,
    spotSnacks: (d) => `${d} ಹಳೆಯ ಮಾರುಕಟ್ಟೆ ಅಂಗಡಿ`,
    spotDinner: (d) => `${d} ಪರಂಪರೆ ಬಿಸ್ಟ್ರೋ`,
    spotLakeside: (d) => `${d} ಕೆರೆದಂಡೆ ಕೆಫೆ & ಬೇಕರಿ`,
    spotGarden: (d) => `${d} ಗಾರ್ಡನ್ ಡೈನಿಂಗ್`,
    spotViewpoint: 'ವ್ಯೂಪಾಯಿಂಟ್ ಚಹಾ & ಸ್ನ್ಯಾಕ್ಸ್ ಕಾರ್ನರ್',
    spotRiverside: (d) => `${d} ನದಿತೀರದ ಗ್ರಿಲ್`,
    spotSquare: (d) => `${d} ಟೌನ್ ಸ್ಕ್ವೇರ್ ಡೈನರ್`,
    spotHighway: (s) => `${s} ಹೈವೇ ಸ್ಪೈಸ್ ಕಿಚನ್`,
    spotNightSquare: 'ನೈಟ್ ಸ್ಕ್ವೇರ್ ಸ್ಟ್ರೀಟ್ ಕಾರ್ಟ್ಸ್',
    spotRooftop: (d) => `${d} ರೂಫ್‌ಟಾಪ್ ಡೈನಿಂಗ್`,
    extended: (n) => ` (ವಿಸ್ತೃತ ಪ್ರವಾಸ — ದಿನ ${n})`,
  },
  ml: {
    area1: (d) => `${d} പഴയ പൈതൃക മേഖല, പ്രശസ്ത ക്ഷേത്രം / സ്മാരകം & നഗരകേന്ദ്രം`,
    area2: (d) => `${d} മനോഹര ജലതീരം, കുന്നുകൾ / ബൊട്ടാണിക്കൽ റിസർവ് & സൂര്യാസ്തമയ പോയിന്റ്`,
    area3: (d, s) => `${d} കരകൗശല ഗ്രാമങ്ങൾ & ${s} പ്രാന്തപ്രദേശ യാത്ര`,
    place1a: (d) => `${d} പൈതൃക സ്മാരകവും ചരിത്ര കേന്ദ്രവും`,
    place1b: (d) => `${d} ജില്ലാ മ്യൂസിയവും സാംസ്കാരിക ഗാലറിയും`,
    place1c: (d) => `${d} സായാഹ്ന നടത്തവും പ്രാദേശിക ബസാറും`,
    place2a: (d) => `${d} സൂര്യോദയ കുന്ന് / വാട്ടർഫ്രണ്ട് പാർക്ക്`,
    place2b: (d) => `${d} ബൊട്ടാണിക്കൽ റിസർവ് / മനോഹര തടാകം`,
    place2c: (d) => `${d} സൂര്യാസ്തമയ പോയിന്റും ബോട്ടിംഗും`,
    place3a: (d) => `${d} കൈത്തറി & കരകൗശല സ്റ്റുഡിയോകൾ`,
    place3b: (d) => `${d} പ്രകൃതി & വെള്ളച്ചാട്ടം / കോട്ട പാത`,
    place3c: (d) => `${d} രാത്രി ഭക്ഷണവും സുവനീർ സ്ക്വയറും`,
    spotBreakfast: (d) => `${d} പ്രഭാത ടിഫിൻ & കഫേ`,
    spotLunch: (d) => `സെൻട്രൽ ${d} കിച്ചൺ`,
    spotSnacks: (d) => `${d} പഴയ മാർക്കറ്റ് സ്റ്റാൾ`,
    spotDinner: (d) => `${d} ഹെറിറ്റേജ് ബിസ്ട്രോ`,
    spotLakeside: (d) => `${d} തടാകക്കര കഫേ & ബേക്കറി`,
    spotGarden: (d) => `${d} ഗാർഡൻ ഡൈനിംഗ്`,
    spotViewpoint: 'വ്യൂപോയിന്റ് ചായ & സ്നാക്ക് കോർണർ',
    spotRiverside: (d) => `${d} റിവർസൈഡ് ഗ്രിൽ`,
    spotSquare: (d) => `${d} ടൗൺ സ്ക്വയർ ഡൈനർ`,
    spotHighway: (s) => `${s} ഹൈവേ സ്പൈസ് കിച്ചൺ`,
    spotNightSquare: 'നൈറ്റ് സ്ക്വയർ സ്ട്രീറ്റ് കാർട്ടുകൾ',
    spotRooftop: (d) => `${d} റൂഫ്‌ടോപ്പ് ഡൈനിംഗ്`,
    extended: (n) => ` (വിപുലീകരിച്ച യാത്ര — ദിവസം ${n})`,
  },
};

const MEAL_LABELS = {
  ta: { breakfast: 'காலை உணவு', lunch: 'மதிய உணவு', snacks: 'சிற்றுண்டி', dinner: 'இரவு உணவு' },
  hi: { breakfast: 'नाश्ता', lunch: 'दोपहर का भोजन', snacks: 'स्नैक्स', dinner: 'रात का खाना' },
  te: { breakfast: 'అల్పాహారం', lunch: 'మధ్యాహ్న భోజనం', snacks: 'స్నాక్స్', dinner: 'రాత్రి భోజనం' },
  kn: { breakfast: 'ಬೆಳಗಿನ ಉಪಹಾರ', lunch: 'ಮಧ್ಯಾಹ್ನದ ಊಟ', snacks: 'ತಿಂಡಿ', dinner: 'ರಾತ್ರಿಯ ಊಟ' },
  ml: { breakfast: 'പ്രഭാതഭക്ഷണം', lunch: 'ഉച്ചഭക്ഷണം', snacks: 'ലഘുഭക്ഷണം', dinner: 'അത്താഴം' },
};

const TIMING_PERIODS = {
  ta: { AM: 'காலை', PM: 'மாலை' },
  hi: { AM: 'सुबह', PM: 'शाम' },
  te: { AM: 'ఉదయం', PM: 'సాయంత్రం' },
  kn: { AM: 'ಬೆಳಿಗ್ಗೆ', PM: 'ಸಂಜೆ' },
  ml: { AM: 'രാവിലെ', PM: 'വൈകുന്നേരം' },
};

// Broad word/term replacements so curated places & dishes outside Tamil also get localized cleanly
const TERM_GLOSSARY = {
  ta: [
    ['Fort', 'கோட்டை'],
    ['Temple', 'கோவில்'],
    ['Beach', 'கடற்கரை'],
    ['Lake', 'ஏரி'],
    ['Park', 'பூங்கா'],
    ['Garden', 'தோட்டம்'],
    ['Gardens', 'தோட்டங்கள்'],
    ['Museum', 'அருங்காட்சியகம்'],
    ['Palace', 'அரண்மனை'],
    ['Waterfalls', 'அருவி'],
    ['Waterfall', 'அருவி'],
    ['Falls', 'அருவி'],
    ['Hills', 'மலை'],
    ['Hill', 'மலை'],
    ['Peak', 'சிகரம்'],
    ['Viewpoint', 'காட்சிமுனை'],
    ['Sunrise', 'சூரிய உதயம்'],
    ['Sunset', 'சூரிய அஸ்தமனம்'],
    ['Boating', 'படகு சவாரி'],
    ['Forest', 'காடு'],
    ['Market', 'சந்தை'],
    ['Bazaar', 'பஜார்'],
    ['Lighthouse', 'கலங்கரை விளக்கம்'],
    ['Church', 'தேவாலயம்'],
    ['Basilica', 'பசிலிக்கா'],
    ['Cathedral', 'கதீட்ரல்'],
    ['Caves', 'குகைகள்'],
    ['Cave', 'குகை'],
    ['Street', 'தெரு'],
    ['Road', 'சாலை'],
    ['Walk', 'நடை'],
    ['Tour', 'சுற்றுலா'],
    ['Heritage', 'பாரம்பரிய'],
    ['Memorial', 'நினைவு'],
    ['Observatory', 'ஆய்வகம்'],
    ['Dam', 'அணை'],
    ['Botanical', 'தாவரவியல்'],
    ['Island', 'தீவு'],
    ['Zoo', 'விலங்கியல் பூங்கா'],
    ['Breakfast', 'காலை உணவு'],
    ['Lunch', 'மதிய உணவு'],
    ['Snacks', 'சிற்றுண்டி'],
    ['Dinner', 'இரவு உணவு'],
    ['Filter Coffee', 'ஃபில்டர் காபி'],
    ['Coffee', 'காபி'],
    ['Masala Chai', 'மசாலா தேநீர்'],
    ['Tea', 'தேநீர்'],
    ['Chai', 'தேநீர்'],
    ['Biryani', 'பிரியாணி'],
    ['Idli', 'இட்லி'],
    ['Dosa', 'தோசை'],
    ['Pongal', 'பொங்கல்'],
    ['Vada', 'வடை'],
    ['Parotta', 'பரோட்டா'],
    ['Thali', 'சாப்பாடு'],
    ['Meals', 'சாப்பாடு'],
    ['Pizza', 'பீட்சா'],
    ['Pasta', 'பாஸ்தா'],
    ['Cafe', 'கஃபே'],
    ['Restaurant', 'உணவகம்'],
    ['Hotel', 'ஹோட்டல்'],
    ['Bakery', 'பேக்கரி'],
    ['Mess', 'மெஸ்'],
    ['Kitchen', 'கிச்சன்'],
    ['Stalls', 'கடைகள்'],
    ['Stall', 'கடை'],
    ['Corner', 'கார்னர்'],
  ],
  hi: [
    ['Temple', 'मंदिर'],
    ['Fort', 'किला'],
    ['Beach', 'समुद्र तट'],
    ['Lake', 'झील'],
    ['Park', 'पार्क'],
    ['Garden', 'उद्यान'],
    ['Museum', 'संग्रहालय'],
    ['Palace', 'महल'],
    ['Waterfalls', 'झरना'],
    ['Waterfall', 'झरना'],
    ['Hills', 'पहाड़ियाँ'],
    ['Hill', 'पहाड़ी'],
    ['Viewpoint', 'व्यू-पॉइंट'],
    ['Sunrise', 'सूर्योदय'],
    ['Sunset', 'सूर्यास्त'],
    ['Boating', 'नौका विहार'],
    ['Forest', 'वन'],
    ['Market', 'बाज़ार'],
    ['Walk', 'सैर'],
    ['Heritage', 'विरासत'],
    ['Church', 'चर्च'],
    ['Filter Coffee', 'फ़िल्टर कॉफ़ी'],
    ['Masala Chai', 'मसाला चाय'],
    ['Biryani', 'बिरयानी'],
    ['Thali', 'थाली'],
    ['Meals', 'भोजन'],
    ['Idli', 'इडली'],
    ['Dosa', 'डोसा'],
    ['Restaurant', 'रेस्तरां'],
    ['Cafe', 'कैफ़े'],
    ['Bakery', 'बेकरी'],
    ['Hotel', 'होटल'],
  ],
  te: [
    ['Temple', 'దేవాలయం'],
    ['Fort', 'కోట'],
    ['Beach', 'బీచ్'],
    ['Lake', 'సరస్సు'],
    ['Park', 'పార్క్'],
    ['Garden', 'తోట'],
    ['Museum', 'మ్యూజియం'],
    ['Palace', 'ప్యాలెస్'],
    ['Waterfalls', 'జలపాతాలు'],
    ['Waterfall', 'జలపాతం'],
    ['Hills', 'కొండలు'],
    ['Viewpoint', 'వ్యూ పాయింట్'],
    ['Sunrise', 'సూర్యోదయం'],
    ['Sunset', 'సూర్యాస్తమయం'],
    ['Boating', 'బోటింగ్'],
    ['Market', 'మార్కెట్'],
    ['Biryani', 'బిర్యానీ'],
    ['Thali', 'థాలి'],
    ['Meals', 'భోజనం'],
    ['Restaurant', 'రెస్టారెంట్'],
    ['Cafe', 'కేఫ్'],
  ],
  kn: [
    ['Temple', 'ದೇವಾಲಯ'],
    ['Fort', 'ಕೋಟೆ'],
    ['Beach', 'ಬೀಚ್'],
    ['Lake', 'ಕೆರೆ'],
    ['Park', 'ಉದ್ಯಾನ'],
    ['Garden', 'ತೋಟ'],
    ['Museum', 'ವಸ್ತುಸಂಗ್ರಹಾಲಯ'],
    ['Palace', 'ಅರಮನೆ'],
    ['Waterfalls', 'ಜಲಪಾತ'],
    ['Hills', 'ಬೆಟ್ಟಗಳು'],
    ['Viewpoint', 'ವೀಕ್ಷಣಾ ಸ್ಥಳ'],
    ['Sunrise', 'ಸೂರ್ಯೋದಯ'],
    ['Sunset', 'ಸೂರ್ಯಾಸ್ತ'],
    ['Boating', 'ದೋಣಿ ವಿಹಾರ'],
    ['Market', 'ಮಾರುಕಟ್ಟೆ'],
    ['Biryani', 'ಬಿರಿಯಾನಿ'],
    ['Thali', 'ಥಾಲಿ'],
    ['Meals', 'ಊಟ'],
    ['Restaurant', 'ರೆಸ್ಟೋರೆಂಟ್'],
    ['Cafe', 'ಕೆಫೆ'],
  ],
  ml: [
    ['Temple', 'ക്ഷേത്രം'],
    ['Fort', 'കോട്ട'],
    ['Beach', 'ബീച്ച്'],
    ['Lake', 'തടാകം'],
    ['Park', 'പാർക്ക്'],
    ['Garden', 'ഉദ്യാനം'],
    ['Museum', 'മ്യൂസിയം'],
    ['Palace', 'കൊട്ടാരം'],
    ['Waterfalls', 'വെള്ളച്ചാട്ടം'],
    ['Hills', 'കുന്നുകൾ'],
    ['Viewpoint', 'വ്യൂപോയിന്റ്'],
    ['Sunrise', 'സൂര്യോദയം'],
    ['Sunset', 'സൂര്യാസ്തമയം'],
    ['Boating', 'ബോട്ടിംഗ്'],
    ['Market', 'മാർക്കറ്റ്'],
    ['Biryani', 'ബിരിയാണി'],
    ['Thali', 'ഊണ്'],
    ['Meals', 'ഭക്ഷണം'],
    ['Restaurant', 'റസ്റ്റോറന്റ്'],
    ['Cafe', 'കഫേ'],
  ],
};

function applyGlossary(text, language) {
  const glossary = TERM_GLOSSARY[language];
  if (!glossary || !text) return text;
  let out = text;
  glossary.forEach(([src, dst]) => {
    const escaped = src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'g'), dst);
  });
  return out;
}

export function localizeLocationName(name, language = 'en') {
  if (!name || language === 'en') return name || '';
  const map = LOCATION_NAMES[language];
  if (map && map[name]) return map[name];
  // Handle "District (Alias)" fallback
  const parenMatch = String(name).match(/^(.+?)\s*\((.+?)\)$/);
  if (parenMatch && map) {
    const first = map[parenMatch[1].trim()] || parenMatch[1].trim();
    const second = map[parenMatch[2].trim()] || parenMatch[2].trim();
    if (first !== parenMatch[1].trim() || second !== parenMatch[2].trim()) {
      return `${first} (${second})`;
    }
  }
  return name;
}

export function localizeMeal(meal, language = 'en') {
  if (!meal || language === 'en') return meal || '';
  const key = String(meal).trim().toLowerCase();
  return MEAL_LABELS[language]?.[key] || meal;
}

export function localizeTiming(timing, language = 'en') {
  if (!timing || language === 'en') return timing || '';
  const periods = TIMING_PERIODS[language];
  if (!periods) return timing;
  return String(timing)
    .replace(/\bAM\b/g, periods.AM)
    .replace(/\bPM\b/g, periods.PM);
}

export function localizeAreaText(area, language = 'en') {
  if (!area || language === 'en') return area || '';
  let text = String(area);
  let suffix = '';

  const extMatch = text.match(/\s*\(Extended Exploration — Day (\d+)\)$/);
  if (extMatch) {
    text = text.slice(0, extMatch.index);
    const extFn = FALLBACK_TEMPLATES[language]?.extended;
    suffix = extFn ? extFn(extMatch[1]) : extMatch[0];
  }

  if (language === 'ta' && TAMIL_PHRASES[text]) {
    return `${TAMIL_PHRASES[text]}${suffix}`;
  }

  const fb = FALLBACK_TEMPLATES[language];
  if (fb) {
    let m = text.match(/^(.+?) Old Heritage Quarter, Landmark Temple \/ Monument & Town Core$/);
    if (m) return `${fb.area1(localizeLocationName(m[1], language))}${suffix}`;

    m = text.match(/^(.+?) Scenic Waterfront, Hills \/ Botanical Reserve & Sunset Lookout$/);
    if (m) return `${fb.area2(localizeLocationName(m[1], language))}${suffix}`;

    m = text.match(/^(.+?) Artisan Craft Villages & (.+?) Outskirts Excursion$/);
    if (m) {
      return `${fb.area3(
        localizeLocationName(m[1], language),
        localizeLocationName(m[2], language)
      )}${suffix}`;
    }
  }

  return `${applyGlossary(text, language)}${suffix}`;
}

export function localizePlaceName(name, language = 'en') {
  if (!name || language === 'en') return name || '';
  const text = String(name);
  if (language === 'ta' && TAMIL_PHRASES[text]) {
    return TAMIL_PHRASES[text];
  }

  const fb = FALLBACK_TEMPLATES[language];
  if (fb) {
    const patterns = [
      [/^(.+?) Heritage Landmark & Historic Core$/, fb.place1a],
      [/^(.+?) District Museum & Cultural Gallery$/, fb.place1b],
      [/^(.+?) Evening Promenade & Local Bazaar$/, fb.place1c],
      [/^(.+?) Sunrise Hill \/ Waterfront Park$/, fb.place2a],
      [/^(.+?) Botanical Reserve \/ Scenic Lake$/, fb.place2b],
      [/^(.+?) Sunset Viewpoint & Leisure Boating$/, fb.place2c],
      [/^(.+?) Handloom & Artisan Studios$/, fb.place3a],
      [/^(.+?) Outskirts Nature & Falls \/ Fort Trail$/, fb.place3b],
      [/^(.+?) Night Food & Souvenir Square$/, fb.place3c],
    ];
    for (const [regex, fn] of patterns) {
      const m = text.match(regex);
      if (m) return fn(localizeLocationName(m[1], language));
    }
  }

  return applyGlossary(text, language);
}

export function localizeFoodSpot(spot, language = 'en') {
  if (!spot || language === 'en') return spot || '';
  const text = String(spot);
  if (language === 'ta' && TAMIL_PHRASES[text]) {
    return TAMIL_PHRASES[text];
  }

  const fb = FALLBACK_TEMPLATES[language];
  if (fb) {
    const patterns = [
      [/^(.+?) Morning Tiffin & Cafe$/, fb.spotBreakfast],
      [/^Central (.+?) Kitchen$/, fb.spotLunch],
      [/^(.+?) Old Market Stall$/, fb.spotSnacks],
      [/^(.+?) Heritage Bistro$/, fb.spotDinner],
      [/^(.+?) Lakeside Cafe & Bakery$/, fb.spotLakeside],
      [/^(.+?) Garden Dining$/, fb.spotGarden],
      [/^(.+?) Riverside Grill$/, fb.spotRiverside],
      [/^(.+?) Town Square Diner$/, fb.spotSquare],
      [/^(.+?) Highway Spice Kitchen$/, fb.spotHighway],
      [/^(.+?) Rooftop Dining$/, fb.spotRooftop],
    ];
    for (const [regex, fn] of patterns) {
      const m = text.match(regex);
      if (m) return fn(localizeLocationName(m[1], language));
    }
    if (text === 'Viewpoint Tea & Snack Corner') return fb.spotViewpoint;
    if (text === 'Night Square Street Carts') return fb.spotNightSquare;
  }

  if (language === 'ta') {
    for (const [eng, ta] of Object.entries(TAMIL_PHRASES)) {
      if (text.endsWith(` ${eng}`)) {
        const prefix = text.slice(0, text.length - eng.length - 1);
        return `${localizeLocationName(prefix, language)} ${ta}`;
      }
    }
  }

  return applyGlossary(text, language);
}

export function localizeFoodDish(dish, language = 'en') {
  if (!dish || language === 'en') return dish || '';
  const text = String(dish);
  if (language === 'ta' && TAMIL_PHRASES[text]) {
    return TAMIL_PHRASES[text];
  }
  return applyGlossary(text, language);
}

export function localizeBudgetTier(tierId, fallbackLabel, language = 'en', t) {
  if (language === 'en') return fallbackLabel;
  if (typeof t === 'function') {
    const key = `tt_tier_${tierId}`;
    return t(key, fallbackLabel);
  }
  return fallbackLabel;
}

export function localizeRegionalTier(tierId, fallbackLabel, language = 'en', t) {
  if (language === 'en') return fallbackLabel;
  if (typeof t === 'function') {
    const key = `tt_rt_${tierId}`;
    return t(key, fallbackLabel);
  }
  return fallbackLabel;
}

export function formatLocalizedDate(date, language = 'en') {
  const localeMap = {
    en: 'en-GB',
    ta: 'ta-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
  };
  try {
    return new Intl.DateTimeFormat(localeMap[language] || 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      numberingSystem: 'latn',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }
}

export function localizeDayForDisplay(day, language = 'en') {
  if (!day || language === 'en') return day;
  return {
    ...day,
    displayArea: localizeAreaText(day.area, language),
    displayPlaces: (day.places || []).map((p) => ({
      ...p,
      displayName: localizePlaceName(p.name, language),
      displayTiming: localizeTiming(p.timing, language),
    })),
    displayFood: (day.food || []).map((f) => ({
      ...f,
      displayMeal: localizeMeal(f.meal, language),
      displaySpot: localizeFoodSpot(f.spot, language),
      displayDish: localizeFoodDish(f.dish, language),
    })),
  };
}
