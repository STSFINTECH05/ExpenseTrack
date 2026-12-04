// Cascading Country -> State -> District Travel Catalog & Regional Prediction Engine

export const COUNTRY_OPTIONS = [
  'India',
  'United Arab Emirates',
  'Singapore',
  'Thailand',
  'Malaysia',
  'United Kingdom',
  'United States',
];

export const STATES_BY_COUNTRY = {
  India: [
    'Tamil Nadu',
    'Puducherry',
    'Kerala',
    'Karnataka',
    'Maharashtra',
    'Goa',
    'Delhi',
    'Rajasthan',
    'Uttar Pradesh',
    'West Bengal',
    'Telangana',
    'Andhra Pradesh',
    'Himachal Pradesh',
    'Uttarakhand',
    'Gujarat',
  ],
  'United Arab Emirates': ['Dubai', 'Abu Dhabi', 'Sharjah', 'Ras Al Khaimah'],
  Singapore: ['Central Region', 'Sentosa & Southern Islands', 'East Region'],
  Thailand: ['Bangkok', 'Phuket', 'Chiang Mai', 'Krabi'],
  Malaysia: ['Kuala Lumpur', 'Penang', 'Selangor', 'Sabah'],
  'United Kingdom': ['Greater London', 'Scotland', 'Greater Manchester', 'Oxfordshire'],
  'United States': ['California', 'New York', 'Florida', 'Nevada'],
};

export const DISTRICTS_BY_STATE = {
  'Tamil Nadu': [
    'Chennai',
    'Vellore',
    'Coimbatore',
    'Madurai',
    'Nilgiris (Ooty)',
    'Dindigul (Kodaikanal)',
    'Thanjavur',
    'Kanyakumari',
    'Tiruchirappalli',
    'Salem',
    'Chengalpattu',
    'Tirunelveli',
  ],
  Puducherry: ['Puducherry', 'Karaikal', 'Mahe', 'Yanam'],
  Kerala: [
    'Idukki (Munnar)',
    'Ernakulam (Kochi)',
    'Wayanad',
    'Alappuzha',
    'Thiruvananthapuram',
    'Kozhikode',
  ],
  Karnataka: [
    'Bengaluru Urban',
    'Mysuru',
    'Kodagu (Coorg)',
    'Udupi',
    'Chikkamagaluru',
    'Vijayanagara (Hampi)',
  ],
  Maharashtra: [
    'Mumbai',
    'Pune',
    'Nashik',
    'Raigad (Lonavala)',
    'Chhatrapati Sambhajinagar',
    'Satara (Mahabaleshwar)',
  ],
  Goa: ['North Goa', 'South Goa'],
  Delhi: ['New Delhi', 'Central Delhi', 'South Delhi'],
  Rajasthan: ['Jaipur', 'Udaipur', 'Jodhpur', 'Jaisalmer'],
  'Uttar Pradesh': ['Agra', 'Varanasi', 'Lucknow', 'Mathura'],
  'West Bengal': ['Kolkata', 'Darjeeling', 'Siliguri'],
  Telangana: ['Hyderabad', 'Warangal'],
  'Andhra Pradesh': ['Visakhapatnam', 'Tirupati', 'Vijayawada'],
  'Himachal Pradesh': ['Shimla', 'Kullu (Manali)', 'Kangra (Dharamshala)'],
  Uttarakhand: ['Dehradun (Mussoorie)', 'Nainital', 'Haridwar (Rishikesh)'],
  Gujarat: ['Ahmedabad', 'Kutch', 'Gir Somnath'],
  Dubai: ['Dubai Downtown & Marina', 'Palm Jumeirah & JBR', 'Deira & Old Dubai'],
  'Abu Dhabi': ['Abu Dhabi City', 'Yas Island', 'Saadiyat Island'],
  Sharjah: ['Sharjah City', 'Al Majaz'],
  'Ras Al Khaimah': ['Al Marjan Island', 'Jebel Jais'],
  'Central Region': ['Marina Bay & Civic District', 'Orchard & Bugis', 'Chinatown & Little India'],
  'Sentosa & Southern Islands': ['Sentosa Island', 'HarbourFront'],
  'East Region': ['Changi & Katong'],
  Bangkok: ['Sukhumvit & Siam', 'Old City (Rattanakosin)'],
  Phuket: ['Patong & Kata', 'Old Phuket Town'],
  'Chiang Mai': ['Chiang Mai Old City', 'Nimman'],
  Krabi: ['Ao Nang', 'Railay'],
  'Kuala Lumpur': ['KLCC & Bukit Bintang', 'Batu Caves & Sentral'],
  Penang: ['George Town', 'Batu Ferringhi'],
  Selangor: ['Petaling Jaya', 'Sunway City'],
  Sabah: ['Kota Kinabalu'],
  'Greater London': ['Central London', 'Westminster & Soho', 'Greenwich'],
  Scotland: ['Edinburgh', 'Highlands (Inverness)'],
  'Greater Manchester': ['Manchester City Centre'],
  Oxfordshire: ['Oxford'],
  California: ['Los Angeles', 'San Francisco', 'San Diego'],
  'New York': ['Manhattan (NYC)', 'Brooklyn & Queens'],
  Florida: ['Miami', 'Orlando'],
  Nevada: ['Las Vegas'],
};

export const POPULAR_QUICK_PICKS = [
  'Puducherry',
  'Goa',
  'Ooty',
  'Munnar',
  'Chennai',
  'Bengaluru',
  'Kodaikanal',
  'Madurai',
  'Vellore',
];

export const REGIONAL_TIER_CONFIG = {
  metro: {
    id: 'metro',
    label: 'Metro / Tier-1',
    basePerPerson: { stay: 2100, food: 980, travel: 620 },
  },
  tourist_hub: {
    id: 'tourist_hub',
    label: 'Hill Station / Tourist Hub',
    basePerPerson: { stay: 1650, food: 840, travel: 580 },
  },
  tier2: {
    id: 'tier2',
    label: 'Tier-2 / Heritage District',
    basePerPerson: { stay: 1180, food: 640, travel: 420 },
  },
  international: {
    id: 'international',
    label: 'International Hub',
    basePerPerson: { stay: 5800, food: 2400, travel: 1600 },
  },
};

export const BUDGET_TIERS = [
  {
    id: 'budget',
    label: 'Budget',
    multiplier: 0.75,
    stayNote: 'Hostels / Budget Guesthouses',
    travelNote: 'Shared Autos, Buses & Rentals',
  },
  {
    id: 'standard',
    label: 'Standard',
    multiplier: 1.0,
    stayNote: '3-Star Hotels / Boutique Stays',
    travelNote: 'Scooter / Cab & Local Rides',
  },
  {
    id: 'comfort',
    label: 'Comfort',
    multiplier: 1.65,
    stayNote: 'Premium Resorts / Heritage Hotels',
    travelNote: 'Private AC Cab & Chauffeur',
  },
];

// District-specific curated Day-1..Day-N itineraries + regional tier overrides
export const DISTRICT_TEMPLATES = {
  vellore: {
    district: 'Vellore',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'tier2',
    basePerPerson: { stay: 1150, food: 620, travel: 420 },
    days: [
      {
        area: 'Vellore Fort, Jalakandeswarar Temple & Sripuram Golden Temple',
        places: [
          { name: 'Vellore Fort & Government Museum', timing: '8:30 AM - 11:00 AM', cost: 20 },
          { name: 'Jalakandeswarar Temple (Inside Fort)', timing: '11:15 AM - 12:30 PM', cost: 0 },
          { name: 'Sripuram Sri Lakshmi Narayani Golden Temple', timing: '3:30 PM - 6:30 PM', cost: 50 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Hotel Aryaas / Darling Residency', dish: 'Ghee Pongal, Medu Vada & Filter Coffee', cost: 150 },
          { meal: 'Lunch', spot: 'Ambur Star Biryani / Arcot Kitchen', dish: 'Authentic Seeraga Samba Ambur Biryani & Chicken 65', cost: 260 },
          { meal: 'Snacks', spot: 'Arcot Makkan Peda Sweet Stall', dish: 'Famous Arcot Makkan Peda & Badam Milk', cost: 110 },
          { meal: 'Dinner', spot: 'Rangalaya Royal / Darling Bakery', dish: 'South Indian Thali / Parotta & Salna', cost: 240 },
        ],
      },
      {
        area: 'Yelagiri Hills & Punganoor Lake',
        places: [
          { name: 'Yelagiri Nature Park & Musical Fountain', timing: '9:00 AM - 11:30 AM', cost: 40 },
          { name: 'Punganoor Lake Boating & Herbal Garden', timing: '12:00 PM - 2:00 PM', cost: 180 },
          { name: 'Swamimalai Hills Sunset Viewpoint & Jalagamparai Trail', timing: '3:30 PM - 6:00 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Athanavoor Hill Tiffin Centre', dish: 'Hot Idli, Kal Dosa & Mountain Tea', cost: 130 },
          { meal: 'Lunch', spot: 'Nigress / Hilltop Family Mess', dish: 'Kongu & Arcot Style Meals with Rasam', cost: 220 },
          { meal: 'Snacks', spot: 'Yelagiri Jackfruit & Honey Stalls', dish: 'Fresh Hill Honey, Masala Corn & Chai', cost: 100 },
          { meal: 'Dinner', spot: 'Vellore Kitchen / China Town', dish: 'Pepper Chicken / Paneer Roast & Fried Rice', cost: 250 },
        ],
      },
      {
        area: 'Vainu Bappu Observatory, Amirthi Forest & Ratnagiri',
        places: [
          { name: 'Ratnagiri Murugan Hill Temple', timing: '8:00 AM - 10:00 AM', cost: 0 },
          { name: 'Amirthi Zoological Park & Waterfall', timing: '11:00 AM - 2:00 PM', cost: 50 },
          { name: 'Vainu Bappu Astronomical Observatory (Kavalur)', timing: '4:00 PM - 6:30 PM', cost: 40 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Sri Murugan Bhavan (Katpadi)', dish: 'Rava Dosa, Pongal & Filter Coffee', cost: 140 },
          { meal: 'Lunch', spot: 'Arcot Heritage Biryani Point', dish: 'Arcot Mutton/Veg Biryani & Brinjal Curry', cost: 250 },
          { meal: 'Snacks', spot: 'Katpadi Bakery Corner', dish: 'Warm Egg/Veg Puffs & Rose Milk', cost: 90 },
          { meal: 'Dinner', spot: 'Vellore Food Bazaar', dish: 'Kothu Parotta & Crispy Dosas', cost: 210 },
        ],
      },
    ],
  },
  chennai: {
    district: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'metro',
    basePerPerson: { stay: 1850, food: 880, travel: 550 },
    days: [
      {
        area: 'Marina Beach, Mylapore & Triplicane',
        places: [
          { name: 'Marina Beach Sunrise & Lighthouse Tower', timing: '6:30 AM - 8:30 AM', cost: 20 },
          { name: 'Kapaleeshwarar Temple & Mylapore Tank', timing: '9:00 AM - 11:00 AM', cost: 0 },
          { name: 'Parthasarathy Temple (Triplicane) & Santhome Basilica', timing: '4:00 PM - 6:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Ratna Cafe (Triplicane)', dish: 'Idli Drenched in Sambar & Filter Coffee', cost: 170 },
          { meal: 'Lunch', spot: 'Karpagambal Mess (Mylapore)', dish: 'Traditional Tamil Meals & Keerai Vadai', cost: 270 },
          { meal: 'Snacks', spot: 'Marina Beach Stalls', dish: 'Marina Sundal, Molaga Bajji & Mango Slices', cost: 120 },
          { meal: 'Dinner', spot: 'Murugan Idli Shop / Sangeetha', dish: 'Podi Idli, Kal Dosa & Madurai Jigarthanda', cost: 300 },
        ],
      },
      {
        area: 'Mahabalipuram & ECR',
        places: [
          { name: 'DakshinaChitra Heritage Museum (ECR)', timing: '9:30 AM - 12:00 PM', cost: 150 },
          { name: 'Shore Temple, Arjuna’s Penance & Pancha Rathas', timing: '2:30 PM - 5:30 PM', cost: 40 },
          { name: 'Covelong / Besant Nagar Elliot’s Beach Walk', timing: '6:00 PM - 7:15 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Amethyst Cafe / Tryst (ECR)', dish: 'Pancakes, Eggs & Fresh Brewed Filter Coffee', cost: 320 },
          { meal: 'Lunch', spot: 'Moonrakers (Mahabalipuram)', dish: 'Coastal Seafood Platter / Garlic Butter Paneer', cost: 390 },
          { meal: 'Snacks', spot: 'Besant Nagar Murukku Sandwich Cart', dish: 'Murukku Cheese Sandwich & Rose Milk', cost: 130 },
          { meal: 'Dinner', spot: 'Buhari / Junior Kuppanna', dish: 'Chicken 65 & Seeraga Samba Biryani', cost: 360 },
        ],
      },
    ],
  },
  'nilgiris (ooty)': {
    district: 'Nilgiris (Ooty)',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1650, food: 800, travel: 560 },
    days: [
      {
        area: 'Botanical Garden, Ooty Lake & Doddabetta',
        places: [
          { name: 'Government Botanical Garden', timing: '8:30 AM - 10:45 AM', cost: 50 },
          { name: 'Ooty Lake Boating & Cycle Track', timing: '11:15 AM - 1:30 PM', cost: 280 },
          { name: 'Doddabetta Peak Observatory & Rose Garden', timing: '3:30 PM - 6:00 PM', cost: 60 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'A2B / Nahar Sidewalk Cafe', dish: 'Hot Idli-Vada, Dosa & Nilgiri Tea', cost: 180 },
          { meal: 'Lunch', spot: 'Hyderabad Biryani House / Shinkows', dish: 'Steaming Biryani / Mountain Hakka', cost: 320 },
          { meal: 'Snacks', spot: 'Moddy’s Chocolates & King Star', dish: 'Homemade Fudge & Hot Chocolate', cost: 170 },
          { meal: 'Dinner', spot: 'Earl’s Secret (Kings Cliff)', dish: 'Herb Soup, Roast & Warm Brownie', cost: 420 },
        ],
      },
      {
        area: 'Coonoor & Sim’s Park',
        places: [
          { name: 'Nilgiri Mountain Railway Toy Train to Coonoor', timing: '9:00 AM - 10:30 AM', cost: 290 },
          { name: 'Sim’s Park Botanical Terrace Walk', timing: '11:00 AM - 1:00 PM', cost: 40 },
          { name: 'Dolphin’s Nose & Lamb’s Rock Viewpoint', timing: '2:30 PM - 5:30 PM', cost: 30 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Junior Kuppanna / Sri Ambika', dish: 'Appam, Stew & Filter Coffee', cost: 170 },
          { meal: 'Lunch', spot: 'Culinarium (Coonoor)', dish: 'Mountain Pot Pie & Wood-Fired Pasta', cost: 390 },
          { meal: 'Snacks', spot: 'Highfield Tea Estate', dish: 'Fresh Masala Chai & Varkey Biscuits', cost: 110 },
          { meal: 'Dinner', spot: 'Place To Bee', dish: 'Organic Millets & Wood-Fired Pizza', cost: 360 },
        ],
      },
      {
        area: 'Pykara Falls, Pine Forest & Wenlock Downs',
        places: [
          { name: 'Shooting Point (Wenlock Downs)', timing: '8:30 AM - 10:00 AM', cost: 30 },
          { name: 'Pykara Lake Speedboat & Waterfalls', timing: '10:30 AM - 1:00 PM', cost: 250 },
          { name: 'Pine Forest Sunset Trail', timing: '3:30 PM - 5:45 PM', cost: 40 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Willy’s Coffee Pub', dish: 'Toast, Eggs & French Press', cost: 210 },
          { meal: 'Lunch', spot: 'Pykara View Mess', dish: 'Hot Kongu Meals & Pepper Rasam', cost: 240 },
          { meal: 'Snacks', spot: 'Pine Forest Stalls', dish: 'Steamed Masala Corn & Hot Tea', cost: 100 },
          { meal: 'Dinner', spot: 'Ascot Multi-Cuisine', dish: 'Tandoori Platter & Butter Naan', cost: 380 },
        ],
      },
    ],
  },
  'dindigul (kodaikanal)': {
    district: 'Dindigul (Kodaikanal)',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1550, food: 760, travel: 550 },
    days: [
      {
        area: 'Coaker’s Walk, Kodai Lake & Bryant Park',
        places: [
          { name: 'Coaker’s Walk Misty Morning Trail', timing: '7:30 AM - 9:30 AM', cost: 20 },
          { name: 'Bryant Park & Kodai Lake Cycling', timing: '10:00 AM - 1:00 PM', cost: 200 },
          { name: 'Upper Lake View & Kurinji Andavar Temple', timing: '4:00 PM - 6:00 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Astoria Veg Restaurant', dish: 'Mini Tiffin & Hot Filter Coffee', cost: 170 },
          { meal: 'Lunch', spot: 'Tava Vegetarian / Muncheez', dish: 'North Indian Thali / Hot Wraps', cost: 290 },
          { meal: 'Snacks', spot: 'Pastry Corner & Pot Luck Cafe', dish: 'Cinnamon Roll, Hot Chocolate & Fudge', cost: 180 },
          { meal: 'Dinner', spot: 'Cloud Street', dish: 'Wood-Fired Pizza & Garlic Bread', cost: 380 },
        ],
      },
      {
        area: 'Pillar Rocks, Guna Caves & Vattakanal',
        places: [
          { name: 'Moir Point & Pine Forest Trail', timing: '8:30 AM - 10:30 AM', cost: 30 },
          { name: 'Guna Caves & Pillar Rocks Viewpoint', timing: '11:00 AM - 1:30 PM', cost: 40 },
          { name: 'Vattakanal Dolphin’s Nose Trek', timing: '3:00 PM - 5:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Aby’s Cafe', dish: 'Shakshuka, Pancakes & Mountain Tea', cost: 240 },
          { meal: 'Lunch', spot: 'Royal Tibet', dish: 'Steaming Momos & Thukpa', cost: 270 },
          { meal: 'Snacks', spot: 'Altaf’s Cafe (Vattakanal)', dish: 'Falafel Wrap & Mint Lemon Tea', cost: 200 },
          { meal: 'Dinner', spot: 'Hilltop Inn Restaurant', dish: 'Pepper Chicken / Paneer Butter Masala', cost: 350 },
        ],
      },
    ],
  },
  madurai: {
    district: 'Madurai',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'tier2',
    basePerPerson: { stay: 1200, food: 660, travel: 420 },
    days: [
      {
        area: 'Meenakshi Amman Temple, Thirumalai Nayakkar Palace & Town Hall',
        places: [
          { name: 'Meenakshi Amman Temple Darshan', timing: '7:00 AM - 10:00 AM', cost: 50 },
          { name: 'Thirumalai Nayakkar Mahal', timing: '10:30 AM - 12:30 PM', cost: 30 },
          { name: 'Gandhi Memorial Museum & Vandiyur Teppakulam', timing: '4:00 PM - 6:30 PM', cost: 20 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Murugan Idli Shop (West Masi)', dish: 'Mallige Idli, 4 Chutneys & Coffee', cost: 160 },
          { meal: 'Lunch', spot: 'Kumar Mess / Sree Sabarees', dish: 'Madurai Virundhu / Mutton & Veg Meals', cost: 280 },
          { meal: 'Snacks', spot: 'Famous Jigarthanda (Vilakkuthoon)', dish: 'Signature Madurai Jigarthanda', cost: 90 },
          { meal: 'Dinner', spot: 'Konar Mess (Simmakkal)', dish: 'Kari Dosa, Bun Parotta & Salna', cost: 270 },
        ],
      },
      {
        area: 'Alagar Kovil, Samanar Hills & Puthu Mandapam',
        places: [
          { name: 'Alagar Kovil & Pazhamudhir Solai', timing: '8:00 AM - 11:30 AM', cost: 20 },
          { name: 'Samanar Malai Ancient Caves', timing: '3:30 PM - 5:30 PM', cost: 0 },
          { name: 'Puthu Mandapam Handicraft Walk', timing: '6:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Modern Restaurant (Netaji Rd)', dish: 'Kaima Idli, Pongal & Filter Coffee', cost: 140 },
          { meal: 'Lunch', spot: 'Amma Mess (Alagar Kovil Rd)', dish: 'Traditional Banana Leaf Lunch', cost: 260 },
          { meal: 'Snacks', spot: 'Simmakkal Paruthi Paal Stall', dish: 'Warm Paruthi Paal & Crisp Vada', cost: 80 },
          { meal: 'Dinner', spot: 'Temple City Restaurant', dish: 'Bun Parotta, Kothu & Filter Coffee', cost: 240 },
        ],
      },
    ],
  },
  coimbatore: {
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    country: 'India',
    regionalTier: 'tier2',
    basePerPerson: { stay: 1300, food: 680, travel: 450 },
    days: [
      {
        area: 'Adiyogi Isha, Marudhamalai & Race Course',
        places: [
          { name: 'Marudhamalai Hill Temple', timing: '7:30 AM - 10:00 AM', cost: 0 },
          { name: 'Gass Forest Museum & VOC Park', timing: '11:00 AM - 1:00 PM', cost: 30 },
          { name: 'Adiyogi Statue & Isha Yoga Center (Velliangiri)', timing: '4:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Annapoorna Gowrishankar', dish: 'Ghee Roast, Sambar Vada & Filter Coffee', cost: 170 },
          { meal: 'Lunch', spot: 'HMR / Haribhavanam', dish: 'Kongu Nattu Chicken / Veg Virundhu', cost: 290 },
          { meal: 'Snacks', spot: 'That’s Y Food / RS Puram Stalls', dish: 'Kalan Masala & Hot Filter Kaapi', cost: 110 },
          { meal: 'Dinner', spot: 'Valarmathi Kongu Mess', dish: 'Arisi Paruppu Sadam & Elaneer Payasam', cost: 260 },
        ],
      },
      {
        area: 'Kovai Kutralam, Valparai Foothills & Brookefields',
        places: [
          { name: 'Kovai Kutralam Waterfalls (Siruvani)', timing: '8:30 AM - 12:30 PM', cost: 60 },
          { name: 'Perur Pateeswarar Temple', timing: '3:00 PM - 4:30 PM', cost: 0 },
          { name: 'Race Course Road Evening Heritage Walk', timing: '5:30 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Sri Krishna Sweets & Tiffin', dish: 'Pongal, Mysore Pak & Filter Coffee', cost: 160 },
          { meal: 'Lunch', spot: 'Sree Annapoorna (RS Puram)', dish: 'Mini Lunch Thali & Curd Rice', cost: 240 },
          { meal: 'Snacks', spot: 'Race Course Food Carts', dish: 'Sweet Corn, Bun Butter & Cold Badam Milk', cost: 110 },
          { meal: 'Dinner', spot: 'Afghan Grill / Cockraco', dish: 'Kongu Grill Platter & Parotta', cost: 310 },
        ],
      },
    ],
  },
  puducherry: {
    district: 'Puducherry',
    state: 'Puducherry',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1500, food: 850, travel: 500 },
    days: [
      {
        area: 'White Town & Promenade Beach',
        places: [
          { name: 'Rock Beach (Promenade) Sunrise Walk', timing: '6:00 AM - 8:30 AM', cost: 0 },
          { name: 'Sri Aurobindo Ashram', timing: '9:00 AM - 11:00 AM', cost: 0 },
          { name: 'French Quarter Heritage Lanes & Basilica', timing: '11:30 AM - 1:30 PM', cost: 50 },
          { name: 'Bharathi Park & Puducherry Museum', timing: '4:00 PM - 6:00 PM', cost: 30 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Baker Street', dish: 'Croissants, Quiche & Fresh Brewed Coffee', cost: 260 },
          { meal: 'Lunch', spot: 'Surguru Veg / Villa Shanti', dish: 'South Indian Thali / Coastal Platter', cost: 340 },
          { meal: 'Snacks', spot: 'Promenade Beach Carts', dish: 'Masala Sundal, Cold Coffee & Crepes', cost: 120 },
          { meal: 'Dinner', spot: 'Coromandel Cafe', dish: 'Pondy Seafood / Wood-Fired Flatbread', cost: 420 },
        ],
      },
      {
        area: 'Auroville & Chunnambar Boat House',
        places: [
          { name: 'Auroville Matrimandir Viewpoint', timing: '8:30 AM - 11:30 AM', cost: 0 },
          { name: 'Serenity Beach & Surf Walk', timing: '12:00 PM - 1:30 PM', cost: 0 },
          { name: 'Chunnambar Boat House & Paradise Beach', timing: '3:00 PM - 6:00 PM', cost: 350 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Bread & Chocolate (Auroville)', dish: 'Sourdough Toast & Smoothie Bowl', cost: 280 },
          { meal: 'Lunch', spot: 'Auroville Solar Kitchen / Tantos', dish: 'Organic Lunch / Wood-Fired Pizza', cost: 360 },
          { meal: 'Snacks', spot: 'Marc’s Cafe', dish: 'Artisanal Pour-Over & Banana Cake', cost: 180 },
          { meal: 'Dinner', spot: 'Le Dupleix Courtyard', dish: 'Franco-Tamil Pepper Roast & Rice', cost: 430 },
        ],
      },
    ],
  },
  'north goa': {
    district: 'North Goa',
    state: 'Goa',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1850, food: 1100, travel: 650 },
    days: [
      {
        area: 'Fort Aguada, Baga & Calangute Coastline',
        places: [
          { name: 'Fort Aguada & Sinquerim Lighthouse', timing: '8:30 AM - 10:30 AM', cost: 50 },
          { name: 'Candolim & Calangute Beachfront', timing: '11:00 AM - 1:30 PM', cost: 0 },
          { name: 'Chapora Fort Sunset Point & Vagator', timing: '4:30 PM - 6:45 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Infantaria (Calangute)', dish: 'Goan Omelette, Poi Bread & Bebinca', cost: 280 },
          { meal: 'Lunch', spot: 'Britto’s (Baga)', dish: 'Goan Fish Curry Rice / Veg Xacuti', cost: 420 },
          { meal: 'Snacks', spot: 'Anjuna Cliff Shacks', dish: 'Cutlet Pao & Kokum Cooler', cost: 180 },
          { meal: 'Dinner', spot: 'Thalassa / Curlies', dish: 'Grilled Skewers & Coastal Platter', cost: 520 },
        ],
      },
      {
        area: 'Old Goa & Fontainhas Latin Quarter',
        places: [
          { name: 'Basilica of Bom Jesus & Se Cathedral', timing: '9:00 AM - 11:30 AM', cost: 0 },
          { name: 'Fontainhas Coloured Heritage Streets', timing: '12:00 PM - 1:30 PM', cost: 0 },
          { name: 'Dona Paula Jetty & Mandovi River Cruise', timing: '4:30 PM - 7:30 PM', cost: 500 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Cafe Bhonsle (Panjim)', dish: 'Bhaji Pao & Mirchi Bajji', cost: 140 },
          { meal: 'Lunch', spot: 'Viva Panjim', dish: 'Prawn Balchao / Mushroom Vindaloo', cost: 440 },
          { meal: 'Snacks', spot: 'Confeitaria 31 de Janeiro', dish: 'Serradura & Traditional Goan Tarts', cost: 160 },
          { meal: 'Dinner', spot: 'Ritz Classic (Panjim)', dish: 'Kingfish Thali & Solkadhi', cost: 450 },
        ],
      },
    ],
  },
  'south goa': {
    district: 'South Goa',
    state: 'Goa',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1800, food: 1050, travel: 650 },
    days: [
      {
        area: 'Cabo de Rama, Cola Lagoon & Palolem',
        places: [
          { name: 'Cabo de Rama Fort Cliff View', timing: '9:00 AM - 11:00 AM', cost: 0 },
          { name: 'Cola Beach Lagoon Kayaking', timing: '11:30 AM - 2:00 PM', cost: 350 },
          { name: 'Palolem Crescent Beach Sunset', timing: '4:30 PM - 6:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Art Resort Cafe (Palolem)', dish: 'Pancakes, Eggs & Fresh Coconut Water', cost: 260 },
          { meal: 'Lunch', spot: 'Dropadi Beach Shack', dish: 'Cafreal Chicken / Paneer Masala & Rice', cost: 380 },
          { meal: 'Snacks', spot: 'Zest Cafe (Agonda)', dish: 'Avocado Toast & Iced Chai', cost: 220 },
          { meal: 'Dinner', spot: 'Martin’s Corner (Betalbatim)', dish: 'Butter Garlic Crab / Goan Veg Curry', cost: 550 },
        ],
      },
      {
        area: 'Colva, Benaulim & Chandor Heritage',
        places: [
          { name: 'Menezes Braganza Heritage Mansion (Chandor)', timing: '9:30 AM - 11:30 AM', cost: 100 },
          { name: 'Benaulim Quiet Shoreline', timing: '12:30 PM - 3:00 PM', cost: 0 },
          { name: 'Colva Beach Promenade Evening', timing: '4:30 PM - 6:45 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Cafe Tato (Margao)', dish: 'Goan Sukha Bhaji & Pao', cost: 150 },
          { meal: 'Lunch', spot: 'Johncy’s Beach Shack', dish: 'Goan Prawn Curry / Veg Thali', cost: 390 },
          { meal: 'Snacks', spot: 'Margao Market Bakery', dish: 'Bebinca & Dodol Bites', cost: 150 },
          { meal: 'Dinner', spot: 'Fisherman’s Wharf (Cavelossim)', dish: 'Riverfront Goan Grill & Solkadhi', cost: 540 },
        ],
      },
    ],
  },
  'idukki (munnar)': {
    district: 'Idukki (Munnar)',
    state: 'Kerala',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1600, food: 800, travel: 600 },
    days: [
      {
        area: 'Eravikulam, Tea Museum & Old Munnar',
        places: [
          { name: 'Eravikulam National Park (Rajamalai)', timing: '8:00 AM - 11:30 AM', cost: 200 },
          { name: 'Tata Tea Museum (Nallathanni)', timing: '12:00 PM - 1:30 PM', cost: 150 },
          { name: 'Blossom Hydel Park & Town Market', timing: '4:00 PM - 6:00 PM', cost: 30 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Saravana Bhavan (Munnar)', dish: 'Ghee Roast Dosa & Cardamom Tea', cost: 180 },
          { meal: 'Lunch', spot: 'Rapsy Restaurant', dish: 'Kerala Parotta & Pepper Chicken/Paneer', cost: 300 },
          { meal: 'Snacks', spot: 'Tea Tales Cafe', dish: 'Single-Estate Tea & Pazham Pori', cost: 140 },
          { meal: 'Dinner', spot: 'Eastend Spice Route', dish: 'Puttu, Kadala Curry & Appam', cost: 340 },
        ],
      },
      {
        area: 'Mattupetty Dam, Echo Point & Top Station',
        places: [
          { name: 'Mattupetty Dam Boating', timing: '9:00 AM - 11:00 AM', cost: 250 },
          { name: 'Echo Point & Kundala Lake', timing: '11:30 AM - 1:30 PM', cost: 100 },
          { name: 'Top Station Cloud Viewpoint', timing: '3:30 PM - 5:45 PM', cost: 50 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Sree Mahaveer Bhojanalaya', dish: 'Poori Bhaji & Hot Masala Chai', cost: 150 },
          { meal: 'Lunch', spot: 'Guru’s Restaurant', dish: 'Kerala Sadya Meal on Banana Leaf', cost: 280 },
          { meal: 'Snacks', spot: 'Top Station Ridge Stalls', dish: 'Hot Maggi, Corn & Ginger Tea', cost: 120 },
          { meal: 'Dinner', spot: 'Copper Castle', dish: 'Malabar Biryani & Grilled Veg/Fish', cost: 360 },
        ],
      },
    ],
  },
  'ernakulam (kochi)': {
    district: 'Ernakulam (Kochi)',
    state: 'Kerala',
    country: 'India',
    regionalTier: 'metro',
    basePerPerson: { stay: 1750, food: 880, travel: 520 },
    days: [
      {
        area: 'Fort Kochi, Chinese Fishing Nets & Mattancherry',
        places: [
          { name: 'Chinese Fishing Nets & Vasco da Gama Square', timing: '7:30 AM - 9:30 AM', cost: 0 },
          { name: 'Mattancherry Dutch Palace & Jew Town', timing: '10:00 AM - 1:00 PM', cost: 40 },
          { name: 'St. Francis Church & Fort Kochi Beach Sunset', timing: '4:30 PM - 6:45 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Kashi Art Cafe', dish: 'Appam, Egg Bake & Fresh Coffee', cost: 290 },
          { meal: 'Lunch', spot: 'Paragon / Kayees Rahmathulla', dish: 'Malabar Biryani & Fish Mango Curry', cost: 350 },
          { meal: 'Snacks', spot: 'Princess Street Bakeries', dish: 'Banana Chips, Pazham Pori & Sulaimani Tea', cost: 130 },
          { meal: 'Dinner', spot: 'Oceanos / Seagull', dish: 'Kerala Karimeen Pollichathu / Veg Stew', cost: 430 },
        ],
      },
      {
        area: 'Marine Drive, Cherai Beach & Hill Palace',
        places: [
          { name: 'Hill Palace Museum (Tripunithura)', timing: '9:30 AM - 12:00 PM', cost: 60 },
          { name: 'Marine Drive Backwater Ferry Ride', timing: '3:00 PM - 4:30 PM', cost: 150 },
          { name: 'Cherai Beach Sunset Shore', timing: '5:00 PM - 7:00 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Pai Brothers (MG Road)', dish: '36-Variety Dosa & Filter Coffee', cost: 190 },
          { meal: 'Lunch', spot: 'Brindhavan Vegetarian', dish: 'Kerala Sadya Lunch', cost: 260 },
          { meal: 'Snacks', spot: 'Marine Drive Walkway Stalls', dish: 'Tender Coconut & Unniyappam', cost: 110 },
          { meal: 'Dinner', spot: 'Grand Pavilion (Kochi)', dish: 'Appam, Fish Molee & Payasam', cost: 410 },
        ],
      },
    ],
  },
  'bengaluru urban': {
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    country: 'India',
    regionalTier: 'metro',
    basePerPerson: { stay: 1900, food: 950, travel: 580 },
    days: [
      {
        area: 'Lalbagh, Cubbon Park & MG Road Core',
        places: [
          { name: 'Lalbagh Botanical Garden Glass House', timing: '7:30 AM - 10:00 AM', cost: 30 },
          { name: 'Cubbon Park & Vidhana Soudha Photo Walk', timing: '10:30 AM - 12:30 PM', cost: 0 },
          { name: 'Bangalore Palace & Church Street', timing: '3:30 PM - 6:30 PM', cost: 240 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'MTR (Lalbagh Road)', dish: 'Rava Idli, Khara Bath & Brass-Cup Coffee', cost: 180 },
          { meal: 'Lunch', spot: 'Vidyarthi Bhavan / Koshy’s', dish: 'Benne Masala Dosa / Roast Platter', cost: 290 },
          { meal: 'Snacks', spot: 'Third Wave Coffee (Church St)', dish: 'Cold Brew & Croissant', cost: 220 },
          { meal: 'Dinner', spot: 'VV Puram Food Street', dish: 'Holige, Paddu & Congress Bun', cost: 340 },
        ],
      },
      {
        area: 'Indiranagar, Ulsoor & Art District',
        places: [
          { name: 'ISKCON Temple & Orion Lakeside', timing: '9:00 AM - 11:30 AM', cost: 0 },
          { name: 'National Gallery of Modern Art', timing: '12:30 PM - 2:30 PM', cost: 50 },
          { name: 'Indiranagar 100ft Road Walk & Boutiques', timing: '4:30 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Rameshwaram Cafe (Indiranagar)', dish: 'Ghee Pudi Idli & Open Butter Dosa', cost: 190 },
          { meal: 'Lunch', spot: 'Meghana Foods', dish: 'Boneless Biryani / Paneer Curry Meal', cost: 350 },
          { meal: 'Snacks', spot: 'Corner House (Indiranagar)', dish: 'Death By Chocolate Sundae', cost: 210 },
          { meal: 'Dinner', spot: 'Toit / Glen’s Bakehouse', dish: 'Wood-Fired Pizza & Red Velvet Cupcake', cost: 440 },
        ],
      },
    ],
  },
  mysuru: {
    district: 'Mysuru',
    state: 'Karnataka',
    country: 'India',
    regionalTier: 'tier2',
    basePerPerson: { stay: 1300, food: 680, travel: 450 },
    days: [
      {
        area: 'Mysore Palace, Chamundi Hills & Devaraja Market',
        places: [
          { name: 'Chamundi Hill Temple & Nandi Statue', timing: '7:30 AM - 9:30 AM', cost: 0 },
          { name: 'Mysore Palace Royal Durbar Tour', timing: '10:30 AM - 1:30 PM', cost: 100 },
          { name: 'Devaraja Flower Market & Illuminated Palace View', timing: '5:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Mylari Hotel (Nazarbad)', dish: 'Authentic Mylari Benne Masala Dosa & Coffee', cost: 150 },
          { meal: 'Lunch', spot: 'RRR / Vinayaka Mylari', dish: 'Mysuru Banana Leaf Meals / Donne Biryani', cost: 280 },
          { meal: 'Snacks', spot: 'Guru Sweet Mart', dish: 'Melt-in-Mouth Ghee Mysore Pak', cost: 120 },
          { meal: 'Dinner', spot: 'Oyster Bay / Regaliaa', dish: 'Bisi Bele Bath, Ragi Mudde & Curry', cost: 290 },
        ],
      },
      {
        area: 'Brindavan Gardens, St. Philomena’s & Karanji Lake',
        places: [
          { name: 'St. Philomena’s Neo-Gothic Cathedral', timing: '9:00 AM - 10:30 AM', cost: 0 },
          { name: 'Karanji Lake Nature Park & Aviary', timing: '11:00 AM - 1:00 PM', cost: 60 },
          { name: 'Brindavan Gardens Musical Fountain', timing: '5:00 PM - 7:30 PM', cost: 50 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Gayathri Tiffin Room', dish: 'Idli Vada, Khara Bath & Filter Kaapi', cost: 140 },
          { meal: 'Lunch', spot: 'Hotel Hanumanthu', dish: 'Traditional Mysuru Pulao', cost: 260 },
          { meal: 'Snacks', spot: 'Chaat Street (Sayyaji Rao Rd)', dish: 'Masala Puri & Nippat Masala', cost: 100 },
          { meal: 'Dinner', spot: 'La Uppu', dish: 'Karnataka Coastal & Royal Thali', cost: 340 },
        ],
      },
    ],
  },
  mumbai: {
    district: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    regionalTier: 'metro',
    basePerPerson: { stay: 2400, food: 1050, travel: 620 },
    days: [
      {
        area: 'Colaba, Gateway of India & Marine Drive',
        places: [
          { name: 'Gateway of India & Elephanta Ferry Jetty', timing: '8:30 AM - 11:30 AM', cost: 260 },
          { name: 'Chhatrapati Shivaji Maharaj Vastu Sangrahalaya & Kala Ghoda', timing: '12:00 PM - 2:30 PM', cost: 150 },
          { name: 'Marine Drive Queen’s Necklace & Girgaum Chowpatty', timing: '5:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Kyani & Co. / Britannia & Co.', dish: 'Irani Chai, Bun Maska & Kheema Pav', cost: 240 },
          { meal: 'Lunch', spot: 'Bademiya / Trishna (Fort)', dish: 'Butter Garlic Crab / Paneer Tikka Roll', cost: 450 },
          { meal: 'Snacks', spot: 'Ashok Vada Pav & Chowpatty Stalls', dish: 'Mumbai Vada Pav, Bhel Puri & Kulfi', cost: 140 },
          { meal: 'Dinner', spot: 'Sardar Pav Bhaji (Tardeo)', dish: 'Amul Butter Pav Bhaji & Tawa Pulao', cost: 320 },
        ],
      },
      {
        area: 'Bandra Fort, Bandstand & Juhu Beach',
        places: [
          { name: 'Siddhivinayak Temple & Worli Sea Face', timing: '8:00 AM - 10:30 AM', cost: 0 },
          { name: 'Bandra Fort, Mount Mary & Carter Road Walk', timing: '3:30 PM - 5:45 PM', cost: 0 },
          { name: 'Juhu Beach Sunset', timing: '6:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Candies (Bandra)', dish: 'Club Sandwich, Cutlets & Iced Coffee', cost: 260 },
          { meal: 'Lunch', spot: 'Pali Bhavan / Gajalee', dish: 'Malvani Thali & Solkadhi', cost: 430 },
          { meal: 'Snacks', spot: 'Elco Pani Puri Centre (Hill Rd)', dish: 'Hygienic Pani Puri, Sev Puri & Ragda Pattice', cost: 180 },
          { meal: 'Dinner', spot: 'Juhu Chowpatty & Kailash Parbat', dish: 'Chole Bhature & Pav Bhaji', cost: 340 },
        ],
      },
    ],
  },
  jaipur: {
    district: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
    regionalTier: 'tourist_hub',
    basePerPerson: { stay: 1600, food: 820, travel: 550 },
    days: [
      {
        area: 'Amber Fort, Jal Mahal & Pink City Old Town',
        places: [
          { name: 'Amber (Amer) Fort & Sheesh Mahal', timing: '8:00 AM - 11:30 AM', cost: 100 },
          { name: 'Jal Mahal Photo Stop & City Palace', timing: '12:30 PM - 3:00 PM', cost: 200 },
          { name: 'Hawa Mahal & Jantar Mantar', timing: '4:00 PM - 6:00 PM', cost: 100 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Rawat Mishthan Bhandar', dish: 'Pyaaz Kachori, Mirchi Vada & Lassi', cost: 180 },
          { meal: 'Lunch', spot: 'Laxmi Mishthan Bhandar (LMB)', dish: 'Rajasthani Royal Thali & Ghevar', cost: 420 },
          { meal: 'Snacks', spot: 'Lassiwala (MI Road)', dish: 'Kulhad Sweet Lassi & Samosa', cost: 110 },
          { meal: 'Dinner', spot: 'Chokhi Dhani / Spice Court', dish: 'Dal Baati Churma & Gatte Ki Sabzi', cost: 450 },
        ],
      },
      {
        area: 'Nahargarh Fort, Albert Hall & Bapu Bazaar',
        places: [
          { name: 'Albert Hall Museum', timing: '9:30 AM - 11:30 AM', cost: 50 },
          { name: 'Patrika Gate & Birla Mandir', timing: '12:30 PM - 2:30 PM', cost: 0 },
          { name: 'Nahargarh Fort Sunset Over Pink City', timing: '4:30 PM - 6:45 PM', cost: 50 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Tapri Central', dish: 'Masala Chai, Vada Pav & Poha', cost: 240 },
          { meal: 'Lunch', spot: 'Thali & More (C-Scheme)', dish: 'Jaipuri Marwari Thali', cost: 340 },
          { meal: 'Snacks', spot: 'Bapu Bazaar Kulhad Coffee', dish: 'Kulfi Falooda & Chaat', cost: 130 },
          { meal: 'Dinner', spot: 'Peacock Rooftop Restaurant', dish: 'Ker Sangri, Tandoori Roti & Paneer', cost: 390 },
        ],
      },
    ],
  },
  'new delhi': {
    district: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    regionalTier: 'metro',
    basePerPerson: { stay: 2000, food: 920, travel: 560 },
    days: [
      {
        area: 'India Gate, Humayun’s Tomb & Connaught Place',
        places: [
          { name: 'Humayun’s Tomb & Sunder Nursery', timing: '8:30 AM - 11:30 AM', cost: 50 },
          { name: 'India Gate & Kartavya Path Walk', timing: '4:00 PM - 5:45 PM', cost: 0 },
          { name: 'Connaught Place & Agrasen ki Baoli', timing: '6:00 PM - 8:00 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Saravana Bhavan / Wenger’s (CP)', dish: 'Chole Bhature / Classic Bakery Patties', cost: 200 },
          { meal: 'Lunch', spot: 'Andhra Bhavan / Karim’s', dish: 'Authentic Delhi Thali / Mughlai Kebabs', cost: 360 },
          { meal: 'Snacks', spot: 'Bengali Market & CP', dish: 'Gol Gappe, Aloo Tikki & Cold Coffee', cost: 160 },
          { meal: 'Dinner', spot: 'Gulati / United Coffee House', dish: 'Dal Makhani, Butter Naan & Paneer', cost: 450 },
        ],
      },
      {
        area: 'Red Fort, Chandni Chowk & Qutub Minar',
        places: [
          { name: 'Red Fort (Lal Qila) & Jama Masjid', timing: '9:00 AM - 12:00 PM', cost: 50 },
          { name: 'Qutub Minar Archaeological Complex', timing: '2:30 PM - 5:00 PM', cost: 40 },
          { name: 'Hauz Khas Village Lake & Fort', timing: '5:30 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Paranthe Wali Gali (Chandni Chowk)', dish: 'Stuffed Paranthas & Sweet Lassi', cost: 170 },
          { meal: 'Lunch', spot: 'Haldiram’s / Natraj Dahi Bhalla', dish: 'Dahi Bhalla, Raj Kachori & Chole', cost: 280 },
          { meal: 'Snacks', spot: 'Old Famous Jalebi Wala', dish: 'Desi Ghee Jalebi & Rabri', cost: 120 },
          { meal: 'Dinner', spot: 'SodaBottleOpenerWala / Hauz Khas', dish: 'North Indian Curry Platter', cost: 420 },
        ],
      },
    ],
  },
};

// Alias map to resolve quick-pick names, Split & Collect titles/locations, or common spellings
const LOCATION_ALIAS_TO_HIERARCHY = {
  puducherry: { country: 'India', state: 'Puducherry', district: 'Puducherry' },
  pondicherry: { country: 'India', state: 'Puducherry', district: 'Puducherry' },
  pondy: { country: 'India', state: 'Puducherry', district: 'Puducherry' },
  goa: { country: 'India', state: 'Goa', district: 'North Goa' },
  'north goa': { country: 'India', state: 'Goa', district: 'North Goa' },
  'south goa': { country: 'India', state: 'Goa', district: 'South Goa' },
  ooty: { country: 'India', state: 'Tamil Nadu', district: 'Nilgiris (Ooty)' },
  nilgiris: { country: 'India', state: 'Tamil Nadu', district: 'Nilgiris (Ooty)' },
  udhagamandalam: { country: 'India', state: 'Tamil Nadu', district: 'Nilgiris (Ooty)' },
  munnar: { country: 'India', state: 'Kerala', district: 'Idukki (Munnar)' },
  idukki: { country: 'India', state: 'Kerala', district: 'Idukki (Munnar)' },
  chennai: { country: 'India', state: 'Tamil Nadu', district: 'Chennai' },
  madras: { country: 'India', state: 'Tamil Nadu', district: 'Chennai' },
  vellore: { country: 'India', state: 'Tamil Nadu', district: 'Vellore' },
  coimbatore: { country: 'India', state: 'Tamil Nadu', district: 'Coimbatore' },
  madurai: { country: 'India', state: 'Tamil Nadu', district: 'Madurai' },
  kodaikanal: { country: 'India', state: 'Tamil Nadu', district: 'Dindigul (Kodaikanal)' },
  kodai: { country: 'India', state: 'Tamil Nadu', district: 'Dindigul (Kodaikanal)' },
  dindigul: { country: 'India', state: 'Tamil Nadu', district: 'Dindigul (Kodaikanal)' },
  thanjavur: { country: 'India', state: 'Tamil Nadu', district: 'Thanjavur' },
  kanyakumari: { country: 'India', state: 'Tamil Nadu', district: 'Kanyakumari' },
  tiruchirappalli: { country: 'India', state: 'Tamil Nadu', district: 'Tiruchirappalli' },
  trichy: { country: 'India', state: 'Tamil Nadu', district: 'Tiruchirappalli' },
  salem: { country: 'India', state: 'Tamil Nadu', district: 'Salem' },
  chengalpattu: { country: 'India', state: 'Tamil Nadu', district: 'Chengalpattu' },
  tirunelveli: { country: 'India', state: 'Tamil Nadu', district: 'Tirunelveli' },
  bengaluru: { country: 'India', state: 'Karnataka', district: 'Bengaluru Urban' },
  bangalore: { country: 'India', state: 'Karnataka', district: 'Bengaluru Urban' },
  blr: { country: 'India', state: 'Karnataka', district: 'Bengaluru Urban' },
  mysuru: { country: 'India', state: 'Karnataka', district: 'Mysuru' },
  mysore: { country: 'India', state: 'Karnataka', district: 'Mysuru' },
  coorg: { country: 'India', state: 'Karnataka', district: 'Kodagu (Coorg)' },
  kodagu: { country: 'India', state: 'Karnataka', district: 'Kodagu (Coorg)' },
  kochi: { country: 'India', state: 'Kerala', district: 'Ernakulam (Kochi)' },
  ernakulam: { country: 'India', state: 'Kerala', district: 'Ernakulam (Kochi)' },
  wayanad: { country: 'India', state: 'Kerala', district: 'Wayanad' },
  alappuzha: { country: 'India', state: 'Kerala', district: 'Alappuzha' },
  alleppey: { country: 'India', state: 'Kerala', district: 'Alappuzha' },
  thiruvananthapuram: { country: 'India', state: 'Kerala', district: 'Thiruvananthapuram' },
  trivandrum: { country: 'India', state: 'Kerala', district: 'Thiruvananthapuram' },
  mumbai: { country: 'India', state: 'Maharashtra', district: 'Mumbai' },
  bombay: { country: 'India', state: 'Maharashtra', district: 'Mumbai' },
  pune: { country: 'India', state: 'Maharashtra', district: 'Pune' },
  lonavala: { country: 'India', state: 'Maharashtra', district: 'Raigad (Lonavala)' },
  nashik: { country: 'India', state: 'Maharashtra', district: 'Nashik' },
  delhi: { country: 'India', state: 'Delhi', district: 'New Delhi' },
  'new delhi': { country: 'India', state: 'Delhi', district: 'New Delhi' },
  jaipur: { country: 'India', state: 'Rajasthan', district: 'Jaipur' },
  udaipur: { country: 'India', state: 'Rajasthan', district: 'Udaipur' },
  agra: { country: 'India', state: 'Uttar Pradesh', district: 'Agra' },
  varanasi: { country: 'India', state: 'Uttar Pradesh', district: 'Varanasi' },
  kolkata: { country: 'India', state: 'West Bengal', district: 'Kolkata' },
  darjeeling: { country: 'India', state: 'West Bengal', district: 'Darjeeling' },
  hyderabad: { country: 'India', state: 'Telangana', district: 'Hyderabad' },
  visakhapatnam: { country: 'India', state: 'Andhra Pradesh', district: 'Visakhapatnam' },
  tirupati: { country: 'India', state: 'Andhra Pradesh', district: 'Tirupati' },
  shimla: { country: 'India', state: 'Himachal Pradesh', district: 'Shimla' },
  manali: { country: 'India', state: 'Himachal Pradesh', district: 'Kullu (Manali)' },
  rishikesh: { country: 'India', state: 'Uttarakhand', district: 'Haridwar (Rishikesh)' },
  nainital: { country: 'India', state: 'Uttarakhand', district: 'Nainital' },
  dubai: { country: 'United Arab Emirates', state: 'Dubai', district: 'Dubai Downtown & Marina' },
  'abu dhabi': { country: 'United Arab Emirates', state: 'Abu Dhabi', district: 'Abu Dhabi City' },
  singapore: { country: 'Singapore', state: 'Central Region', district: 'Marina Bay & Civic District' },
  bangkok: { country: 'Thailand', state: 'Bangkok', district: 'Sukhumvit & Siam' },
  phuket: { country: 'Thailand', state: 'Phuket', district: 'Patong & Kata' },
  'kuala lumpur': { country: 'Malaysia', state: 'Kuala Lumpur', district: 'KLCC & Bukit Bintang' },
  penang: { country: 'Malaysia', state: 'Penang', district: 'George Town' },
  london: { country: 'United Kingdom', state: 'Greater London', district: 'Central London' },
  'new york': { country: 'United States', state: 'New York', district: 'Manhattan (NYC)' },
  'los angeles': { country: 'United States', state: 'California', district: 'Los Angeles' },
  'las vegas': { country: 'United States', state: 'Nevada', district: 'Las Vegas' },
};

const METRO_KEYWORDS = [
  'chennai',
  'mumbai',
  'bengaluru',
  'new delhi',
  'central delhi',
  'south delhi',
  'hyderabad',
  'kolkata',
  'pune',
  'ernakulam',
  'ahmedabad',
];

const TOURIST_HUB_KEYWORDS = [
  'goa',
  'puducherry',
  'ooty',
  'kodaikanal',
  'munnar',
  'wayanad',
  'alappuzha',
  'coorg',
  'chikkamagaluru',
  'hampi',
  'lonavala',
  'mahabaleshwar',
  'jaipur',
  'udaipur',
  'jaisalmer',
  'agra',
  'varanasi',
  'darjeeling',
  'shimla',
  'manali',
  'dharamshala',
  'mussoorie',
  'nainital',
  'rishikesh',
  'kanyakumari',
];

export function resolveRegionalTier(country, state, district) {
  const c = (country || '').trim().toLowerCase();
  const d = (district || '').trim().toLowerCase();
  const template = findDistrictTemplate(district);
  if (template?.regionalTier && REGIONAL_TIER_CONFIG[template.regionalTier]) {
    return REGIONAL_TIER_CONFIG[template.regionalTier];
  }
  if (c && c !== 'india') {
    return REGIONAL_TIER_CONFIG.international;
  }
  if (METRO_KEYWORDS.some((kw) => d.includes(kw))) {
    return REGIONAL_TIER_CONFIG.metro;
  }
  if (TOURIST_HUB_KEYWORDS.some((kw) => d.includes(kw))) {
    return REGIONAL_TIER_CONFIG.tourist_hub;
  }
  return REGIONAL_TIER_CONFIG.tier2;
}

export function resolveDestinationHierarchy(destinationText, fallbackCountry = 'India') {
  const raw = String(destinationText || '').trim();
  const lower = raw.toLowerCase();

  if (LOCATION_ALIAS_TO_HIERARCHY[lower]) {
    return { ...LOCATION_ALIAS_TO_HIERARCHY[lower] };
  }

  for (const [alias, hierarchy] of Object.entries(LOCATION_ALIAS_TO_HIERARCHY)) {
    if (lower.includes(alias)) {
      return { ...hierarchy };
    }
  }

  // Search all states/districts in catalog for exact/partial match
  for (const [country, states] of Object.entries(STATES_BY_COUNTRY)) {
    for (const state of states) {
      const districts = DISTRICTS_BY_STATE[state] || [];
      for (const dist of districts) {
        if (dist.toLowerCase() === lower || dist.toLowerCase().includes(lower)) {
          return { country, state, district: dist };
        }
      }
      if (state.toLowerCase() === lower) {
        return { country, state, district: districts[0] || state };
      }
    }
  }

  const defaultState = (STATES_BY_COUNTRY[fallbackCountry] || [])[0] || 'Tamil Nadu';
  return {
    country: fallbackCountry || 'India',
    state: defaultState,
    district: raw || 'Puducherry',
  };
}

function findDistrictTemplate(district) {
  const lower = (district || '').trim().toLowerCase();
  if (!lower) return null;
  if (DISTRICT_TEMPLATES[lower]) return DISTRICT_TEMPLATES[lower];
  const matchedKey = Object.keys(DISTRICT_TEMPLATES).find(
    (k) => lower === k || lower.includes(k) || k.includes(lower)
  );
  return matchedKey ? DISTRICT_TEMPLATES[matchedKey] : null;
}

// State-aware regional dishes for custom/secondary districts without dedicated templates
const STATE_REGIONAL_FOOD_HINTS = {
  'tamil nadu': [
    { spot: 'Traditional Tiffin & Mess', dish: 'Ghee Pongal, Medu Vada & Filter Coffee' },
    { spot: 'Regional Banana Leaf Mess', dish: 'Seeraga Samba Biryani / Tamil Virundhu Meals' },
    { spot: 'Town Street Stall', dish: 'Hot Masala Sundal, Bajji & Jigarthanda' },
    { spot: 'Heritage Courtyard Kitchen', dish: 'Kothu Parotta, Chettinad Roast & Payasam' },
  ],
  kerala: [
    { spot: 'Malabar Tea & Tiffin House', dish: 'Appam, Vegetable Stew & Cardamom Tea' },
    { spot: 'Local Sadya Bhavan', dish: 'Kerala Banana Leaf Sadya / Malabar Biryani' },
    { spot: 'Backwater Snack Stall', dish: 'Pazham Pori, Banana Chips & Sulaimani Tea' },
    { spot: 'Spice Coast Kitchen', dish: 'Puttu, Kadala Curry & Kerala Fish/Paneer Roast' },
  ],
  karnataka: [
    { spot: 'Darshini Tiffin Room', dish: 'Benne Masala Dosa, Khara Bath & Filter Kaapi' },
    { spot: 'Regional Bhojana Hall', dish: 'Bisi Bele Bath / Karnataka Jolada Roti Meals' },
    { spot: 'Old Town Bakery & Cart', dish: 'Maddur Vada, Nippat Masala & Mysore Pak' },
    { spot: 'Heritage Family Diner', dish: 'Ragi Mudde, Saaru & Sweet Holige' },
  ],
  maharashtra: [
    { spot: 'Irani & Poha Corner', dish: 'Kanda Poha, Misal Pav & Irani Chai' },
    { spot: 'Marathi Thali Dining', dish: 'Puran Poli, Bharli Vangi & Bhakri Thali' },
    { spot: 'Station Chowpatty Stall', dish: 'Crispy Vada Pav, Kothimbir Vadi & Solkadhi' },
    { spot: 'Evening Courtyard Kitchen', dish: 'Butter Pav Bhaji & Tawa Pulao' },
  ],
};

function buildDistrictAwareFallbackDay(country, state, district, dayNum, regionalTier) {
  const cleanDistrict = (district || 'Destination').trim();
  const cleanState = (state || '').trim();
  const cleanCountry = (country || 'India').trim();
  const isIntl = regionalTier.id === 'international';
  const stateLower = cleanState.toLowerCase();
  const regionalFoods = STATE_REGIONAL_FOOD_HINTS[stateLower];

  const foodScale = isIntl ? 2.4 : regionalTier.id === 'metro' ? 1.25 : 1.0;
  const fCost = (base) => Math.round(base * foodScale);

  const zones = [
    {
      area: `${cleanDistrict} Old Heritage Quarter, Landmark Temple / Monument & Town Core`,
      places: [
        { name: `${cleanDistrict} Heritage Landmark & Historic Core`, timing: '8:30 AM - 10:45 AM', cost: isIntl ? 450 : 40 },
        { name: `${cleanDistrict} District Museum & Cultural Gallery`, timing: '11:15 AM - 1:15 PM', cost: isIntl ? 550 : 50 },
        { name: `${cleanDistrict} Evening Promenade & Local Bazaar`, timing: '4:30 PM - 7:00 PM', cost: 0 },
      ],
      food: regionalFoods
        ? [
            { meal: 'Breakfast', spot: `${cleanDistrict} ${regionalFoods[0].spot}`, dish: regionalFoods[0].dish, cost: fCost(160) },
            { meal: 'Lunch', spot: `${cleanDistrict} ${regionalFoods[1].spot}`, dish: regionalFoods[1].dish, cost: fCost(280) },
            { meal: 'Snacks', spot: `${cleanDistrict} ${regionalFoods[2].spot}`, dish: regionalFoods[2].dish, cost: fCost(110) },
            { meal: 'Dinner', spot: `${cleanDistrict} ${regionalFoods[3].spot}`, dish: regionalFoods[3].dish, cost: fCost(310) },
          ]
        : [
            { meal: 'Breakfast', spot: `${cleanDistrict} Morning Tiffin & Cafe`, dish: `Signature ${cleanState || cleanCountry} Breakfast & Brew`, cost: fCost(190) },
            { meal: 'Lunch', spot: `Central ${cleanDistrict} Kitchen`, dish: `Authentic ${cleanState || cleanCountry} Thali / Platter`, cost: fCost(320) },
            { meal: 'Snacks', spot: `${cleanDistrict} Old Market Stall`, dish: `Local Savory Snacks & Refreshments`, cost: fCost(130) },
            { meal: 'Dinner', spot: `${cleanDistrict} Heritage Bistro`, dish: `Regional Specialty Dinner & Dessert`, cost: fCost(360) },
          ],
    },
    {
      area: `${cleanDistrict} Scenic Waterfront, Hills / Botanical Reserve & Sunset Lookout`,
      places: [
        { name: `${cleanDistrict} Sunrise Hill / Waterfront Park`, timing: '6:30 AM - 8:45 AM', cost: isIntl ? 300 : 30 },
        { name: `${cleanDistrict} Botanical Reserve / Scenic Lake`, timing: '10:30 AM - 1:30 PM', cost: isIntl ? 500 : 120 },
        { name: `${cleanDistrict} Sunset Viewpoint & Leisure Boating`, timing: '4:15 PM - 6:30 PM', cost: isIntl ? 650 : 180 },
      ],
      food: [
        { meal: 'Breakfast', spot: `${cleanDistrict} Lakeside Cafe & Bakery`, dish: 'Fresh Bakes, Local Breakfast & Hot Tea/Coffee', cost: fCost(210) },
        { meal: 'Lunch', spot: `${cleanDistrict} Garden Dining`, dish: `Homestyle ${cleanDistrict} Regional Meal`, cost: fCost(310) },
        { meal: 'Snacks', spot: 'Viewpoint Tea & Snack Corner', dish: 'Hot Masala Chai & Crispy Local Bites', cost: fCost(120) },
        { meal: 'Dinner', spot: `${cleanDistrict} Riverside Grill`, dish: 'Charcoal Grill / Curry Bowl & Breads', cost: fCost(380) },
      ],
    },
    {
      area: `${cleanDistrict} Artisan Craft Villages & ${cleanState || cleanCountry} Outskirts Excursion`,
      places: [
        { name: `${cleanDistrict} Handloom & Artisan Studios`, timing: '9:00 AM - 11:30 AM', cost: isIntl ? 250 : 60 },
        { name: `${cleanDistrict} Outskirts Nature & Falls / Fort Trail`, timing: '12:30 PM - 3:30 PM', cost: isIntl ? 400 : 80 },
        { name: `${cleanDistrict} Night Food & Souvenir Square`, timing: '5:30 PM - 8:00 PM', cost: 0 },
      ],
      food: [
        { meal: 'Breakfast', spot: `${cleanDistrict} Town Square Diner`, dish: 'Traditional Morning Combo & Beverage', cost: fCost(170) },
        { meal: 'Lunch', spot: `${cleanState || cleanDistrict} Highway Spice Kitchen`, dish: 'Regional Curries, Rice & Lassi/Buttermilk', cost: fCost(290) },
        { meal: 'Snacks', spot: 'Night Square Street Carts', dish: 'Regional Street Chaat & Traditional Sweets', cost: fCost(130) },
        { meal: 'Dinner', spot: `${cleanDistrict} Rooftop Dining`, dish: 'Chef Signature Dinner & Regional Sweet', cost: fCost(390) },
      ],
    },
  ];
  return zones[(dayNum - 1) % zones.length];
}

export function generateItineraryForLocation({
  country = 'India',
  state = 'Puducherry',
  district = 'Puducherry',
  daysCount = 2,
}) {
  const safeCountry = String(country || 'India').trim() || 'India';
  const safeState = String(state || '').trim() || 'Puducherry';
  const safeDistrict = String(district || '').trim() || safeState || 'Puducherry';
  const safeDays = Math.min(14, Math.max(1, Number(daysCount) || 2));

  const template = findDistrictTemplate(safeDistrict);
  const regionalTier = resolveRegionalTier(safeCountry, safeState, safeDistrict);
  const baseRates = template?.basePerPerson || regionalTier.basePerPerson;
  const displayDistrict = template?.district || safeDistrict;

  const days = [];
  for (let i = 1; i <= safeDays; i += 1) {
    const sourceDay = template
      ? template.days[(i - 1) % template.days.length]
      : buildDistrictAwareFallbackDay(safeCountry, safeState, displayDistrict, i, regionalTier);

    const cycleSuffix =
      template && i > template.days.length
        ? ` (Extended Exploration — Day ${i})`
        : '';

    const sightseeingCost = sourceDay.places.reduce(
      (sum, p) => sum + (Number(p.cost) || 0),
      0
    );
    const foodCostFromSpots = sourceDay.food.reduce(
      (sum, f) => sum + (Number(f.cost) || 0),
      0
    );

    days.push({
      dayNumber: i,
      area: `${sourceDay.area}${cycleSuffix}`,
      places: sourceDay.places.map((p) => ({ ...p })),
      food: sourceDay.food.map((f) => ({ ...f })),
      baseCostsPerPerson: {
        stay: baseRates.stay,
        food: Math.max(baseRates.food, foodCostFromSpots),
        travel: baseRates.travel,
        sightseeing: Math.max(regionalTier.id === 'international' ? 400 : 100, sightseeingCost),
      },
      customDayNote: '',
    });
  }

  return {
    displayCountry: safeCountry,
    displayState: template?.state || safeState,
    displayDistrict,
    regionalTier,
    days,
  };
}
