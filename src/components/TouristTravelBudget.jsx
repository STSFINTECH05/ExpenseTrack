import React, { useState, useEffect, useMemo, useRef } from 'react';
import { jsPDF } from 'jspdf';
import {
  Plane,
  MapPin,
  Users,
  Calendar,
  IndianRupee,
  Utensils,
  Camera,
  Sparkles,
  FileText,
  Download,
  Printer,
  Bold,
  Italic,
  List,
  Heading,
  ClipboardList,
  Plus,
  Minus,
  RotateCcw,
  Check,
  Clock,
  Wallet,
  Compass,
  Pencil,
  ArrowLeft,
  X,
  Layers,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import apiClient from '../apiClient';
import {
  TRAVEL_SESSIONS_STORAGE_KEY,
  LEGACY_TRAVEL_STORAGE_KEY,
  REOPEN_SPLIT_GROUP_KEY,
  readSplitSessionSummaries,
  syncSplitGroupsToTravelSessions,
  consumeActiveTravelSessionTarget,
} from '../utils/travelBudgetSessions';

const STORAGE_KEY = 'sts_tourist_travel_budget_v1';

const POPULAR_DESTINATIONS = [
  'Puducherry',
  'Goa',
  'Ooty',
  'Munnar',
  'Chennai',
  'Bengaluru',
  'Kodaikanal',
  'Madurai',
];

const BUDGET_TIERS = [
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

// Curated area-by-area day templates for popular destinations
const DESTINATION_TEMPLATES = {
  puducherry: {
    displayName: 'Puducherry',
    basePerPerson: { stay: 1400, food: 850, travel: 500 },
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
      {
        area: 'Arikamedu, Botanical Garden & Heritage Town',
        places: [
          { name: 'Botanical Garden Heritage Walk', timing: '8:00 AM - 10:00 AM', cost: 30 },
          { name: 'Arikamedu Roman Archaeological Site', timing: '10:30 AM - 12:30 PM', cost: 0 },
          { name: 'Goubert Market & Mission Street Shopping', timing: '4:00 PM - 6:30 PM', cost: 100 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Hotel Surguru (Mission St)', dish: 'Ghee Pongal, Medu Vada & Filter Coffee', cost: 160 },
          { meal: 'Lunch', spot: 'Appachi Chettinad Mess', dish: 'Chettinad Banana Leaf Meals', cost: 280 },
          { meal: 'Snacks', spot: 'GMT Ice Cream (Goubert Ave)', dish: 'Belgian Chocolate & Mango Gelato', cost: 160 },
          { meal: 'Dinner', spot: 'Carte Blanche', dish: 'Creole Curry & Herb-Roasted Chicken', cost: 400 },
        ],
      },
    ],
  },
  goa: {
    displayName: 'Goa',
    basePerPerson: { stay: 1800, food: 1100, travel: 650 },
    days: [
      {
        area: 'North Goa, Baga & Calangute Belt',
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
      {
        area: 'South Goa, Palolem & Cabo de Rama',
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
    ],
  },
  ooty: {
    displayName: 'Ooty',
    basePerPerson: { stay: 1500, food: 780, travel: 550 },
    days: [
      {
        area: 'Ooty Lake, Botanical Garden & Charring Cross',
        places: [
          { name: 'Government Botanical Garden', timing: '8:30 AM - 11:00 AM', cost: 50 },
          { name: 'Ooty Lake Boating & Cycle Track', timing: '11:30 AM - 1:30 PM', cost: 280 },
          { name: 'Rose Garden & Commercial Road Walk', timing: '4:00 PM - 6:00 PM', cost: 40 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'A2B / Nahar Sidewalk Cafe', dish: 'Hot Idli-Vada, Dosa & Nilgiri Tea', cost: 180 },
          { meal: 'Lunch', spot: 'Hyderabad Biryani House / Shinkows', dish: 'Steaming Biryani / Mountain Hakka', cost: 320 },
          { meal: 'Snacks', spot: 'Moddy’s Chocolates & King Star', dish: 'Homemade Fudge & Hot Chocolate', cost: 170 },
          { meal: 'Dinner', spot: 'Earl’s Secret (Kings Cliff)', dish: 'Herb Soup, Roast & Warm Brownie', cost: 420 },
        ],
      },
      {
        area: 'Doddabetta Peak, Tea Factory & Coonoor',
        places: [
          { name: 'Doddabetta Peak Observatory', timing: '8:00 AM - 10:30 AM', cost: 20 },
          { name: 'Tea Museum & Chocolate Factory', timing: '11:00 AM - 1:00 PM', cost: 50 },
          { name: 'Nilgiri Mountain Toy Train to Coonoor', timing: '2:30 PM - 5:30 PM', cost: 300 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Junior Kuppanna / Sri Ambika', dish: 'Appam, Stew & Filter Coffee', cost: 170 },
          { meal: 'Lunch', spot: 'Culinarium (Coonoor)', dish: 'Mountain Pot Pie & Wood-Fired Pasta', cost: 390 },
          { meal: 'Snacks', spot: 'Highfield Tea Estate', dish: 'Fresh Masala Chai & Varkey Biscuits', cost: 110 },
          { meal: 'Dinner', spot: 'Place To Bee', dish: 'Organic Millets & Wood-Fired Pizza', cost: 360 },
        ],
      },
      {
        area: 'Pykara Falls, Pine Forest & Avalanche',
        places: [
          { name: 'Shooting Point (Wenlock Downs)', timing: '8:30 AM - 10:00 AM', cost: 30 },
          { name: 'Pykara Lake Speedboat & Waterfalls', timing: '10:30 AM - 1:00 PM', cost: 250 },
          { name: 'Pine Forest & Emerald Lake Sunset', timing: '3:30 PM - 6:00 PM', cost: 40 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Willy’s Coffee Pub', dish: 'Toast, Scrambled Eggs & French Press', cost: 220 },
          { meal: 'Lunch', spot: 'Pykara View Mess', dish: 'Hot Kongu Meals & Pepper Rasam', cost: 240 },
          { meal: 'Snacks', spot: 'Pine Forest Stalls', dish: 'Steamed Masala Corn & Hot Tea', cost: 100 },
          { meal: 'Dinner', spot: 'Ascot Multi-Cuisine', dish: 'Tandoori Platter & Butter Naan', cost: 380 },
        ],
      },
    ],
  },
  munnar: {
    displayName: 'Munnar',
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
          { meal: 'Dinner', spot: 'SN Sujatha Mess / Copper Castle', dish: 'Malabar Biryani & Grilled Fish/Veg', cost: 360 },
        ],
      },
    ],
  },
  chennai: {
    displayName: 'Chennai',
    basePerPerson: { stay: 1650, food: 850, travel: 500 },
    days: [
      {
        area: 'Marina Beach, Mylapore & Santhome',
        places: [
          { name: 'Marina Beach & Lighthouse Tower', timing: '6:30 AM - 8:30 AM', cost: 20 },
          { name: 'Kapaleeshwarar Temple & Mylapore Tank', timing: '9:00 AM - 11:00 AM', cost: 0 },
          { name: 'Santhome Cathedral & Besant Nagar Beach', timing: '4:30 PM - 7:00 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Ratna Cafe (Triplicane)', dish: 'Idli Drenched in Sambar & Filter Kaapi', cost: 160 },
          { meal: 'Lunch', spot: 'Karpagambal Mess (Mylapore)', dish: 'Traditional Tamil Meals & Keerai Vadai', cost: 260 },
          { meal: 'Snacks', spot: 'Elliot’s Beach / Marina Stalls', dish: 'Molaga Bajji, Sundal & Murukku Sandwich', cost: 140 },
          { meal: 'Dinner', spot: 'Sangeetha / Murugan Idli Shop', dish: 'Podi Idli, Jigarthanda & Kal Dosa', cost: 290 },
        ],
      },
      {
        area: 'ECR, DakshinaChitra & Mahabalipuram Trail',
        places: [
          { name: 'DakshinaChitra Heritage Village', timing: '9:30 AM - 12:00 PM', cost: 150 },
          { name: 'Shore Temple & Pancha Rathas (ECR)', timing: '2:30 PM - 5:30 PM', cost: 40 },
          { name: 'Covelong Beach Sunset Walk', timing: '5:45 PM - 6:45 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Amethyst Cafe (Royapettah)', dish: 'Eggs, Pancakes & Cold Coffee', cost: 340 },
          { meal: 'Lunch', spot: 'Moonrakers (Mahabalipuram)', dish: 'Grilled Seafood / Garlic Butter Paneer', cost: 390 },
          { meal: 'Snacks', spot: 'Writer’s Cafe', dish: 'Swiss Roll & Iced Filter Coffee', cost: 180 },
          { meal: 'Dinner', spot: 'Buhari / Junior Kuppanna', dish: 'Chicken 65 & Seeraga Samba Biryani', cost: 360 },
        ],
      },
    ],
  },
  bengaluru: {
    displayName: 'Bengaluru',
    basePerPerson: { stay: 1750, food: 950, travel: 550 },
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
          { meal: 'Lunch', spot: 'Koshy’s / Vidyarthi Bhavan', dish: 'Benne Masala Dosa / Roast Platter', cost: 290 },
          { meal: 'Snacks', spot: 'Third Wave Coffee (Church St)', dish: 'Cold Brew & Croissant', cost: 220 },
          { meal: 'Dinner', spot: 'VV Puram Food Street / Empire', dish: 'Holige, Paddu & Ghee Rice Kebabs', cost: 350 },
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
  kodaikanal: {
    displayName: 'Kodaikanal',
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
          { meal: 'Lunch', spot: 'Royal Tibet', dish: 'Steaming Chicken/Veg Momos & Thukpa', cost: 270 },
          { meal: 'Snacks', spot: 'Altaf’s Cafe (Vattakanal)', dish: 'Falafel Wrap & Mint Lemon Tea', cost: 200 },
          { meal: 'Dinner', spot: 'Hilltop Inn Restaurant', dish: 'Pepper Chicken / Paneer Butter Masala', cost: 350 },
        ],
      },
    ],
  },
  madurai: {
    displayName: 'Madurai',
    basePerPerson: { stay: 1200, food: 680, travel: 420 },
    days: [
      {
        area: 'Meenakshi Temple, Thirumalai Palace & Town Hall',
        places: [
          { name: 'Meenakshi Amman Temple Darshan', timing: '7:00 AM - 10:00 AM', cost: 50 },
          { name: 'Thirumalai Nayakkar Mahal', timing: '10:30 AM - 12:30 PM', cost: 30 },
          { name: 'Gandhi Memorial Museum & Vandiyur Tank', timing: '4:00 PM - 6:30 PM', cost: 20 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Murugan Idli Shop (West Masi)', dish: 'Mallige Idli, 4 Chutneys & Jigarthanda', cost: 160 },
          { meal: 'Lunch', spot: 'Sree Sabarees / Kumar Mess', dish: 'Madurai Virundhu / Mutton & Veg Meals', cost: 290 },
          { meal: 'Snacks', spot: 'Famous Jigarthanda (Vilakkuthoon)', dish: 'Signature Madurai Jigarthanda', cost: 90 },
          { meal: 'Dinner', spot: 'Konar Mess (Simmakkal)', dish: 'Kari Dosa / Parotta & Salna', cost: 280 },
        ],
      },
      {
        area: 'Alagar Kovil, Samanar Hills & Banana Market',
        places: [
          { name: 'Alagar Kovil & Pazhamudhir Solai', timing: '8:00 AM - 11:30 AM', cost: 20 },
          { name: 'Samanar Malai Ancient Caves', timing: '3:30 PM - 5:30 PM', cost: 0 },
          { name: 'Puthu Mandapam Handicraft Walk', timing: '6:00 PM - 7:30 PM', cost: 0 },
        ],
        food: [
          { meal: 'Breakfast', spot: 'Modern Restaurant (Netaji Rd)', dish: 'Kaima Idli, Pongal & Coffee', cost: 140 },
          { meal: 'Lunch', spot: 'Amma Mess (Alagar Kovil Rd)', dish: 'Traditional Madurai Banana Leaf Lunch', cost: 260 },
          { meal: 'Snacks', spot: 'Simmakkal Paruthi Paal Stall', dish: 'Warm Cottonseed Milk & Crisp Vada', cost: 80 },
          { meal: 'Dinner', spot: 'Temple City Restaurant', dish: 'Bun Parotta, Kothu & Filter Coffee', cost: 240 },
        ],
      },
    ],
  },
};

function buildCustomDestinationDay(destinationName, dayNum) {
  const cleanName = destinationName.trim() || 'Destination';
  const zones = [
    {
      area: `${cleanName} Central Heritage & Old Quarter`,
      places: [
        { name: `${cleanName} Landmark Heritage Monument`, timing: '8:30 AM - 10:30 AM', cost: 50 },
        { name: `${cleanName} City Museum & Cultural Walk`, timing: '11:00 AM - 1:00 PM', cost: 60 },
        { name: `${cleanName} Evening Bazaar & Promenade`, timing: '4:30 PM - 7:00 PM', cost: 0 },
      ],
      food: [
        { meal: 'Breakfast', spot: `${cleanName} Heritage Tiffin House`, dish: 'Local Morning Breakfast & Filter Coffee/Tea', cost: 180 },
        { meal: 'Lunch', spot: `Central Kitchen ${cleanName}`, dish: 'Regional Thali & Signature Specialties', cost: 300 },
        { meal: 'Snacks', spot: 'Old Town Street Corner', dish: 'Hot Local Fritters & Fresh Juice', cost: 130 },
        { meal: 'Dinner', spot: `${cleanName} Courtyard Bistro`, dish: 'Chef Special Dinner Platter', cost: 380 },
      ],
    },
    {
      area: `${cleanName} Scenic Waterfront & Nature Trails`,
      places: [
        { name: `${cleanName} Sunrise Viewpoint / Park`, timing: '6:30 AM - 8:30 AM', cost: 30 },
        { name: `${cleanName} Lakeside / Botanical Reserve`, timing: '10:30 AM - 1:30 PM', cost: 120 },
        { name: `${cleanName} Sunset Lookout & Boat Ride`, timing: '4:30 PM - 6:30 PM', cost: 200 },
      ],
      food: [
        { meal: 'Breakfast', spot: 'Lakeside Bakery & Cafe', dish: 'Fresh Bakes, Eggs & Artisanal Tea/Coffee', cost: 220 },
        { meal: 'Lunch', spot: `${cleanName} Garden Restaurant`, dish: 'Fresh Farm-to-Table Regional Meal', cost: 320 },
        { meal: 'Snacks', spot: 'Viewpoint Tea Stall', dish: 'Masala Chai & Roasted Snacks', cost: 110 },
        { meal: 'Dinner', spot: 'Riverside Grill & Kitchen', dish: 'Local Tandoor / Curry Bowl', cost: 390 },
      ],
    },
    {
      area: `${cleanName} Artisan Markets & Nearby Excursions`,
      places: [
        { name: `${cleanName} Craft Village & Local Studios`, timing: '9:00 AM - 11:30 AM', cost: 80 },
        { name: `${cleanName} Outskirts Scenic Point`, timing: '12:30 PM - 3:00 PM', cost: 100 },
        { name: `${cleanName} Night Food & Souvenir Square`, timing: '5:30 PM - 8:00 PM', cost: 0 },
      ],
      food: [
        { meal: 'Breakfast', spot: 'Town Square Darshini', dish: 'Traditional Breakfast Combo & Beverage', cost: 170 },
        { meal: 'Lunch', spot: 'Highway Spice Dhaba', dish: 'Homestyle Curries, Breads & Lassi', cost: 290 },
        { meal: 'Snacks', spot: 'Night Square Chaat Cart', dish: 'Crispy Regional Street Snacks & Sweets', cost: 140 },
        { meal: 'Dinner', spot: `${cleanName} Rooftop Dining`, dish: 'Signature Dinner & Dessert', cost: 400 },
      ],
    },
  ];
  return zones[(dayNum - 1) % zones.length];
}

function generateItineraryDays(destination, daysCount) {
  const normalized = (destination || '').trim().toLowerCase();
  const matchedKey = Object.keys(DESTINATION_TEMPLATES).find(
    (k) => normalized === k || normalized.includes(k) || k.includes(normalized)
  );
  const template = matchedKey ? DESTINATION_TEMPLATES[matchedKey] : null;
  const displayDestination =
    (destination || '').trim() || template?.displayName || 'Puducherry';
  const baseRates = template?.basePerPerson || { stay: 1450, food: 820, travel: 520 };

  const days = [];
  for (let i = 1; i <= daysCount; i += 1) {
    const sourceDay = template
      ? template.days[(i - 1) % template.days.length]
      : buildCustomDestinationDay(displayDestination, i);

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
        sightseeing: Math.max(100, sightseeingCost),
      },
      customDayNote: '',
    });
  }
  return { displayDestination, days };
}

function formatINR(value) {
  const num = Math.round(Number(value) || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

function formatPdfCurrency(value) {
  const num = Math.round(Number(value) || 0);
  return `Rs. ${num.toLocaleString('en-IN')}`;
}

function getTravellerLabel(count) {
  if (count <= 1) return 'Individual (1)';
  return `${count} Members`;
}

function buildInitialCustomEditorText(destination, memberCount, daysWithBudget, totals) {
  const groupLabel = getTravellerLabel(memberCount);
  const lines = [
    `### ${destination} Trip Notes & Custom Checklist (${groupLabel})`,
    `- **Total Estimated Budget:** ${formatINR(totals.totalBudget)} (${formatINR(totals.perPersonBudget)} per person)`,
    `- Carry valid Government Photo ID, UPI/Cash backup, power bank & comfortable walking shoes.`,
    '',
  ];
  daysWithBudget.forEach((d) => {
    lines.push(
      `- **Day ${d.dayNumber} (${d.area}):** ${d.places.map((p) => p.name).slice(0, 2).join(', ')} | Must-try: ${d.food[0]?.spot || 'Local Breakfast'}`
    );
  });
  return lines.join('\n');
}

function renderFormattedLine(line, idx) {
  const trimmed = line.trim();
  if (!trimmed) {
    return <div key={idx} className="h-2" />;
  }

  const renderInline = (text) => {
    const parts = [];
    let remaining = text;
    let keyIndex = 0;
    const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(remaining)) !== null) {
      if (match.index > lastIndex) {
        parts.push(remaining.slice(lastIndex, match.index));
      }
      const token = match[0];
      if (token.startsWith('**') && token.endsWith('**')) {
        parts.push(
          <strong key={`b-${idx}-${keyIndex++}`} className="font-bold text-slate-900">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        parts.push(
          <em key={`i-${idx}-${keyIndex++}`} className="italic text-slate-700">
            {token.slice(1, -1)}
          </em>
        );
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < remaining.length) {
      parts.push(remaining.slice(lastIndex));
    }
    return parts;
  };

  if (trimmed.startsWith('### ')) {
    return (
      <h4
        key={idx}
        className="text-xs font-extrabold text-emerald-900 uppercase tracking-wide pt-1.5 pb-0.5 border-b border-emerald-100"
      >
        {renderInline(trimmed.slice(4))}
      </h4>
    );
  }

  if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
    return (
      <div key={idx} className="flex items-start gap-2 text-[11px] text-slate-700 leading-relaxed pl-1">
        <span className="text-emerald-600 font-bold mt-0.5">•</span>
        <span>{renderInline(trimmed.slice(2))}</span>
      </div>
    );
  }

  return (
    <p key={idx} className="text-[11px] text-slate-700 leading-relaxed">
      {renderInline(trimmed)}
    </p>
  );
}

function createSessionRecord({
  id,
  source = 'custom',
  splitGroupId = null,
  groupTitle = 'Custom Trip',
  destination = 'Puducherry',
  memberCount = 2,
  daysCount = 2,
  budgetTier = 'standard',
  participants = [],
}) {
  const safeMembers = Math.max(1, Number(memberCount) || 1);
  const safeDays = Math.min(14, Math.max(1, Number(daysCount) || 2));
  const { displayDestination, days } = generateItineraryDays(destination, safeDays);
  const tierMult =
    (BUDGET_TIERS.find((t) => t.id === budgetTier) || BUDGET_TIERS[1]).multiplier;

  const previewDays = days.map((d) => {
    const stay = Math.round(d.baseCostsPerPerson.stay * tierMult);
    const food = Math.round(d.baseCostsPerPerson.food * tierMult);
    const travel = Math.round(d.baseCostsPerPerson.travel * tierMult);
    const sightseeing = Math.round(d.baseCostsPerPerson.sightseeing * tierMult);
    return {
      ...d,
      scaledPerPerson: {
        stay,
        food,
        travel,
        sightseeing,
        total: stay + food + travel + sightseeing,
      },
    };
  });
  const perPersonBudget = previewDays.reduce((s, d) => s + d.scaledPerPerson.total, 0);

  return {
    id,
    source,
    splitGroupId,
    groupTitle: groupTitle || (source === 'split' ? 'Group Trip' : 'Custom Trip'),
    destinationInput: displayDestination,
    activeDestination: displayDestination,
    syncedDestination: displayDestination,
    memberCount: safeMembers,
    syncedMemberCount: safeMembers,
    daysCount: safeDays,
    budgetTier,
    participants: Array.isArray(participants) ? participants : [],
    itineraryDays: days,
    customEditorText: buildInitialCustomEditorText(
      displayDestination,
      safeMembers,
      previewDays,
      {
        perPersonBudget,
        totalBudget: perPersonBudget * safeMembers,
      }
    ),
    updatedAt: Date.now(),
  };
}

function mergeSplitSummariesIntoStore(prevStore, splitSummaries = [], requestedTarget = null) {
  const sessions = { ...(prevStore?.sessions || {}) };
  const validSplitIds = new Set();

  (Array.isArray(splitSummaries) ? splitSummaries : []).forEach((summary) => {
    if (!summary || !summary.id) return;
    validSplitIds.add(summary.id);
    const existing = sessions[summary.id];
    if (!existing) {
      sessions[summary.id] = createSessionRecord({
        id: summary.id,
        source: 'split',
        splitGroupId: summary.splitGroupId,
        groupTitle: summary.groupTitle,
        destination: summary.destination,
        memberCount: summary.memberCount,
        participants: summary.participants,
      });
    } else {
      const nextGroupTitle = summary.groupTitle || existing.groupTitle;
      const nextParticipants = Array.isArray(summary.participants)
        ? summary.participants
        : existing.participants;
      const destChanged =
        summary.destination &&
        existing.syncedDestination &&
        summary.destination.toLowerCase() !== existing.syncedDestination.toLowerCase();
      const memberCountChanged =
        typeof summary.memberCount === 'number' &&
        summary.memberCount !== existing.syncedMemberCount;

      if (destChanged) {
        const regenerated = createSessionRecord({
          id: summary.id,
          source: 'split',
          splitGroupId: summary.splitGroupId,
          groupTitle: nextGroupTitle,
          destination: summary.destination,
          memberCount: summary.memberCount || existing.memberCount,
          daysCount: existing.daysCount || 2,
          budgetTier: existing.budgetTier || 'standard',
          participants: nextParticipants,
        });
        sessions[summary.id] = regenerated;
      } else {
        sessions[summary.id] = {
          ...existing,
          source: 'split',
          splitGroupId: summary.splitGroupId,
          groupTitle: nextGroupTitle,
          participants: nextParticipants,
          memberCount: memberCountChanged ? summary.memberCount : existing.memberCount,
          syncedMemberCount: summary.memberCount ?? existing.syncedMemberCount,
          syncedDestination: summary.destination || existing.syncedDestination,
        };
      }
    }
  });

  // Remove stale split-* sessions that no longer exist in Split & Collect (unless currently requested)
  Object.keys(sessions).forEach((key) => {
    if (
      key.startsWith('split-') &&
      validSplitIds.size > 0 &&
      !validSplitIds.has(key) &&
      requestedTarget?.sessionId !== key
    ) {
      delete sessions[key];
    }
  });

  // If a specific session was requested (e.g., launched from Split & Collect), ensure it exists & focus it
  if (requestedTarget?.sessionId) {
    if (!sessions[requestedTarget.sessionId] && requestedTarget.summary) {
      const s = requestedTarget.summary;
      sessions[requestedTarget.sessionId] = createSessionRecord({
        id: requestedTarget.sessionId,
        source: s.source || 'split',
        splitGroupId: s.splitGroupId,
        groupTitle: s.groupTitle,
        destination: s.destination,
        memberCount: s.memberCount,
        participants: s.participants,
      });
    }
  }

  // Guarantee at least one custom session if no sessions exist
  if (Object.keys(sessions).length === 0) {
    sessions['custom-default'] = createSessionRecord({
      id: 'custom-default',
      source: 'custom',
      groupTitle: 'Custom Trip',
      destination: 'Puducherry',
      memberCount: 2,
      daysCount: 2,
      budgetTier: 'standard',
    });
  }

  let nextActiveId = prevStore?.activeSessionId;
  if (requestedTarget?.sessionId && sessions[requestedTarget.sessionId]) {
    nextActiveId = requestedTarget.sessionId;
  } else if (!nextActiveId || !sessions[nextActiveId]) {
    const firstSplit = Object.keys(sessions).find((id) => id.startsWith('split-'));
    nextActiveId = firstSplit || Object.keys(sessions)[0];
  }

  return {
    activeSessionId: nextActiveId,
    sessions,
  };
}

function loadInitialSessionStore() {
  let baseStore = { activeSessionId: null, sessions: {} };

  try {
    const rawMulti = localStorage.getItem(TRAVEL_SESSIONS_STORAGE_KEY);
    if (rawMulti) {
      const parsed = JSON.parse(rawMulti);
      if (parsed && typeof parsed === 'object' && parsed.sessions && typeof parsed.sessions === 'object') {
        baseStore = parsed;
      }
    } else {
      // Migrate legacy single-session draft if present
      const rawLegacy =
        localStorage.getItem(LEGACY_TRAVEL_STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
      if (rawLegacy) {
        const legacy = JSON.parse(rawLegacy);
        if (legacy && typeof legacy === 'object') {
          const fallbackDays = generateItineraryDays(
            legacy.activeDestination || legacy.destinationInput || 'Puducherry',
            Math.min(14, Math.max(1, Number(legacy.daysCount) || 2))
          ).days;
          baseStore = {
            activeSessionId: 'custom-default',
            sessions: {
              'custom-default': {
                id: 'custom-default',
                source: 'custom',
                splitGroupId: null,
                groupTitle: 'Custom Trip',
                destinationInput: legacy.destinationInput || 'Puducherry',
                activeDestination: legacy.activeDestination || 'Puducherry',
                syncedDestination: legacy.activeDestination || 'Puducherry',
                memberCount: Math.max(1, Number(legacy.memberCount) || 2),
                syncedMemberCount: Math.max(1, Number(legacy.memberCount) || 2),
                daysCount: Math.min(14, Math.max(1, Number(legacy.daysCount) || 2)),
                budgetTier: legacy.budgetTier || 'standard',
                participants: [],
                itineraryDays:
                  Array.isArray(legacy.itineraryDays) && legacy.itineraryDays.length > 0
                    ? legacy.itineraryDays
                    : fallbackDays,
                customEditorText:
                  typeof legacy.customEditorText === 'string' ? legacy.customEditorText : '',
                updatedAt: Date.now(),
              },
            },
          };
        }
      }
    }
  } catch (err) {
    console.warn('Unable to read saved Tourist & Travel Budget sessions:', err);
  }

  const splitSummaries = readSplitSessionSummaries();
  const requestedTarget = consumeActiveTravelSessionTarget();
  return mergeSplitSummariesIntoStore(baseStore, splitSummaries, requestedTarget);
}

export default function TouristTravelBudget({ onBackToSplitCollect }) {
  const { t } = useLanguage();
  const editorRef = useRef(null);

  const [sessionStore, setSessionStore] = useState(loadInitialSessionStore);
  const [editingDayNumber, setEditingDayNumber] = useState(null);
  const [pdfFeedback, setPdfFeedback] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const activeSession = useMemo(() => {
    const map = sessionStore?.sessions || {};
    const current = map[sessionStore?.activeSessionId];
    if (current) return current;
    const firstKey = Object.keys(map)[0];
    if (firstKey) return map[firstKey];
    return createSessionRecord({
      id: 'custom-default',
      source: 'custom',
      groupTitle: 'Custom Trip',
      destination: 'Puducherry',
      memberCount: 2,
    });
  }, [sessionStore]);

  const allSessionsList = useMemo(() => {
    const all = Object.values(sessionStore?.sessions || {});
    return all.sort((a, b) => {
      if (a.source === 'split' && b.source !== 'split') return -1;
      if (a.source !== 'split' && b.source === 'split') return 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }, [sessionStore]);

  const destinationInput = activeSession.destinationInput || 'Puducherry';
  const activeDestination = activeSession.activeDestination || 'Puducherry';
  const memberCount = Math.max(1, Number(activeSession.memberCount) || 1);
  const daysCount = Math.min(14, Math.max(1, Number(activeSession.daysCount) || 2));
  const budgetTier = activeSession.budgetTier || 'standard';
  const itineraryDays = useMemo(() => {
    if (Array.isArray(activeSession.itineraryDays) && activeSession.itineraryDays.length > 0) {
      return activeSession.itineraryDays;
    }
    return generateItineraryDays(activeDestination, daysCount).days;
  }, [activeSession.itineraryDays, activeDestination, daysCount]);
  const customEditorText = activeSession.customEditorText || '';

  const updateActiveSession = (updater) => {
    setSessionStore((prev) => {
      const targetId = prev.activeSessionId || activeSession.id;
      const current = prev.sessions?.[targetId] || activeSession;
      const patch = typeof updater === 'function' ? updater(current) : updater;
      return {
        ...prev,
        activeSessionId: targetId,
        sessions: {
          ...(prev.sessions || {}),
          [targetId]: {
            ...current,
            ...patch,
            updatedAt: Date.now(),
          },
        },
      };
    });
  };

  const setDestinationInput = (valOrFn) => {
    updateActiveSession((cur) => ({
      destinationInput: typeof valOrFn === 'function' ? valOrFn(cur.destinationInput) : valOrFn,
    }));
  };

  const setMemberCount = (valOrFn) => {
    updateActiveSession((cur) => {
      const next = typeof valOrFn === 'function' ? valOrFn(cur.memberCount) : valOrFn;
      return { memberCount: Math.max(1, Number(next) || 1) };
    });
  };

  const setBudgetTier = (valOrFn) => {
    updateActiveSession((cur) => ({
      budgetTier: typeof valOrFn === 'function' ? valOrFn(cur.budgetTier) : valOrFn,
    }));
  };

  const setCustomEditorText = (valOrFn) => {
    updateActiveSession((cur) => ({
      customEditorText: typeof valOrFn === 'function' ? valOrFn(cur.customEditorText) : valOrFn,
    }));
  };

  // Persist multi-session state to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TRAVEL_SESSIONS_STORAGE_KEY, JSON.stringify(sessionStore));
    } catch (err) {
      console.warn('Unable to persist Tourist & Travel Budget sessions:', err);
    }
  }, [sessionStore]);

  // Listen for session updates and direct launches from Split & Collect
  useEffect(() => {
    const handleSessionsUpdated = () => {
      const summaries = readSplitSessionSummaries();
      if (summaries.length === 0) return;
      setSessionStore((prev) => mergeSplitSummariesIntoStore(prev, summaries));
    };

    const handleOpenSessionEvent = (event) => {
      const detail = event?.detail || consumeActiveTravelSessionTarget();
      if (!detail?.sessionId) return;
      const summaries = readSplitSessionSummaries();
      setSessionStore((prev) => mergeSplitSummariesIntoStore(prev, summaries, detail));
      setEditingDayNumber(null);
      if (detail.summary?.destination) {
        const count = detail.summary.memberCount || 1;
        setPdfFeedback(
          `Loaded ${detail.summary.groupTitle || 'Trip'} session: ${detail.summary.destination} (${count} ${count === 1 ? 'Member' : 'Members'})`
        );
        setTimeout(() => setPdfFeedback(''), 3500);
      }
    };

    window.addEventListener('sts_travel_sessions_updated', handleSessionsUpdated);
    window.addEventListener('sts_open_tourist_budget_session', handleOpenSessionEvent);
    return () => {
      window.removeEventListener('sts_travel_sessions_updated', handleSessionsUpdated);
      window.removeEventListener('sts_open_tourist_budget_session', handleOpenSessionEvent);
    };
  }, []);

  // Silently discover all Split & Collect groups from existing backend endpoint on mount
  useEffect(() => {
    let cancelled = false;
    const syncGroupsFromApi = async () => {
      try {
        const res = await apiClient.get('/api/splits/groups');
        if (!res.ok || cancelled) return;
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && !cancelled) {
          const summaries = syncSplitGroupsToTravelSessions(json.data);
          const pendingTarget = consumeActiveTravelSessionTarget();
          setSessionStore((prev) =>
            mergeSplitSummariesIntoStore(prev, summaries, pendingTarget)
          );
        }
      } catch (err) {
        // Offline or unauthenticated fallback gracefully uses cached localStorage sessions
      }
    };
    syncGroupsFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectSession = (sessionId) => {
    setSessionStore((prev) => ({
      ...prev,
      activeSessionId: sessionId,
    }));
    setEditingDayNumber(null);
  };

  const handleCreateCustomTrip = () => {
    const existingDestinations = new Set(
      allSessionsList.map((s) => (s.activeDestination || '').toLowerCase())
    );
    const nextSuggested =
      POPULAR_DESTINATIONS.find((c) => !existingDestinations.has(c.toLowerCase())) ||
      'Puducherry';
    const newId = `custom-${Date.now()}`;
    const newRecord = createSessionRecord({
      id: newId,
      source: 'custom',
      groupTitle: 'Custom Trip',
      destination: nextSuggested,
      memberCount: 2,
      daysCount: 2,
      budgetTier: 'standard',
    });

    setSessionStore((prev) => ({
      activeSessionId: newId,
      sessions: {
        ...(prev.sessions || {}),
        [newId]: newRecord,
      },
    }));
    setEditingDayNumber(null);
    setPdfFeedback(`Created new custom trip session for ${nextSuggested}!`);
    setTimeout(() => setPdfFeedback(''), 3000);
  };

  const handleDeleteCustomSession = (e, sessionId) => {
    e.stopPropagation();
    if (allSessionsList.length <= 1) return;
    setSessionStore((prev) => {
      const nextSessions = { ...(prev.sessions || {}) };
      delete nextSessions[sessionId];
      const remainingIds = Object.keys(nextSessions);
      const nextActive =
        prev.activeSessionId === sessionId ? remainingIds[0] : prev.activeSessionId;
      return {
        activeSessionId: nextActive,
        sessions: nextSessions,
      };
    });
  };

  const handleReturnToSplitGroup = () => {
    if (activeSession?.source === 'split' && activeSession?.splitGroupId != null) {
      try {
        localStorage.setItem(REOPEN_SPLIT_GROUP_KEY, String(activeSession.splitGroupId));
      } catch (e) {
        console.warn(e);
      }
    }
    if (typeof onBackToSplitCollect === 'function') {
      onBackToSplitCollect();
    }
  };

  const tierObj = useMemo(
    () => BUDGET_TIERS.find((tier) => tier.id === budgetTier) || BUDGET_TIERS[1],
    [budgetTier]
  );

  // Compute scaled Day-wise and Overall budgets reactively whenever memberCount or budgetTier changes
  const { daysWithBudget, budgetTotals } = useMemo(() => {
    const mult = tierObj.multiplier;
    let stayPP = 0;
    let foodPP = 0;
    let travelPP = 0;
    let sightseeingPP = 0;

    const computedDays = itineraryDays.map((day) => {
      const stay = Math.round((day.baseCostsPerPerson?.stay || 1400) * mult);
      const food = Math.round((day.baseCostsPerPerson?.food || 800) * mult);
      const travel = Math.round((day.baseCostsPerPerson?.travel || 500) * mult);
      const sightseeing = Math.round((day.baseCostsPerPerson?.sightseeing || 150) * mult);
      const perPersonDayTotal = stay + food + travel + sightseeing;
      const groupDayTotal = perPersonDayTotal * memberCount;

      stayPP += stay;
      foodPP += food;
      travelPP += travel;
      sightseeingPP += sightseeing;

      return {
        ...day,
        scaledPerPerson: {
          stay,
          food,
          travel,
          sightseeing,
          total: perPersonDayTotal,
        },
        scaledGroup: {
          stay: stay * memberCount,
          food: food * memberCount,
          travel: travel * memberCount,
          sightseeing: sightseeing * memberCount,
          total: groupDayTotal,
        },
      };
    });

    const perPersonBudget = stayPP + foodPP + travelPP + sightseeingPP;
    const totalBudget = perPersonBudget * memberCount;

    return {
      daysWithBudget: computedDays,
      budgetTotals: {
        stayPP,
        foodPP,
        travelPP,
        sightseeingPP,
        perPersonBudget,
        stayGroup: stayPP * memberCount,
        foodGroup: foodPP * memberCount,
        travelGroup: travelPP * memberCount,
        sightseeingGroup: sightseeingPP * memberCount,
        totalBudget,
      },
    };
  }, [itineraryDays, memberCount, tierObj]);

  const handleGeneratePlan = (overrideDest = null, overrideDays = null) => {
    const targetDest = (overrideDest ?? destinationInput).trim() || 'Puducherry';
    const targetDays = Math.min(14, Math.max(1, Number(overrideDays ?? daysCount) || 2));

    const { displayDestination, days } = generateItineraryDays(targetDest, targetDays);
    setEditingDayNumber(null);

    const mult = tierObj.multiplier;
    const previewDays = days.map((d) => {
      const stay = Math.round(d.baseCostsPerPerson.stay * mult);
      const food = Math.round(d.baseCostsPerPerson.food * mult);
      const travel = Math.round(d.baseCostsPerPerson.travel * mult);
      const sightseeing = Math.round(d.baseCostsPerPerson.sightseeing * mult);
      return {
        ...d,
        scaledPerPerson: {
          stay,
          food,
          travel,
          sightseeing,
          total: stay + food + travel + sightseeing,
        },
      };
    });
    const perPersonBudget = previewDays.reduce((s, d) => s + d.scaledPerPerson.total, 0);
    const nextCustomText = buildInitialCustomEditorText(
      displayDestination,
      memberCount,
      previewDays,
      {
        perPersonBudget,
        totalBudget: perPersonBudget * memberCount,
      }
    );

    updateActiveSession({
      destinationInput: displayDestination,
      activeDestination: displayDestination,
      daysCount: targetDays,
      itineraryDays: days,
      customEditorText: nextCustomText,
    });

    setPdfFeedback(`Generated ${targetDays}-day itinerary & budget for ${displayDestination}!`);
    setTimeout(() => setPdfFeedback(''), 3500);
  };

  const handleDaysCountChange = (nextDays) => {
    const clamped = Math.min(14, Math.max(1, nextDays));
    const { days } = generateItineraryDays(activeDestination, clamped);
    updateActiveSession((cur) => {
      const prevDays = Array.isArray(cur.itineraryDays) ? cur.itineraryDays : [];
      return {
        daysCount: clamped,
        itineraryDays: days.map((freshDay, idx) =>
          prevDays[idx] && prevDays[idx].dayNumber === freshDay.dayNumber
            ? {
                ...freshDay,
                area: prevDays[idx].area || freshDay.area,
                customDayNote: prevDays[idx].customDayNote || '',
              }
            : freshDay
        ),
      };
    });
  };

  const handleUpdateDayField = (dayNumber, field, value) => {
    updateActiveSession((cur) => {
      const prevDays = Array.isArray(cur.itineraryDays) ? cur.itineraryDays : [];
      return {
        itineraryDays: prevDays.map((d) =>
          d.dayNumber === dayNumber ? { ...d, [field]: value } : d
        ),
      };
    });
  };

  // Rich Custom Text Editor toolbar helpers
  const applyEditorFormatting = (type) => {
    const el = editorRef.current;
    const currentText = customEditorText || '';
    const start = el ? el.selectionStart : currentText.length;
    const end = el ? el.selectionEnd : currentText.length;
    const selected = currentText.slice(start, end);

    let replacement = '';
    let cursorOffset = 0;

    if (type === 'bold') {
      const inner = selected || 'Important Note';
      replacement = `**${inner}**`;
      cursorOffset = replacement.length;
    } else if (type === 'italic') {
      const inner = selected || 'Highlight';
      replacement = `*${inner}*`;
      cursorOffset = replacement.length;
    } else if (type === 'bullet') {
      if (selected) {
        replacement = selected
          .split('\n')
          .map((l) => (l.trim().startsWith('- ') ? l : `- ${l}`))
          .join('\n');
      } else {
        const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n' : '';
        replacement = `${prefix}- `;
      }
      cursorOffset = replacement.length;
    } else if (type === 'heading') {
      const nextDayNum = daysWithBudget.length + 1;
      const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n\n' : '';
      replacement = `${prefix}### Day ${nextDayNum} — Custom Stop & Dining Plan\n- Morning Spot & Breakfast: `;
      cursorOffset = replacement.length;
    } else if (type === 'budget') {
      const prefix = start > 0 && currentText[start - 1] !== '\n' ? '\n\n' : '';
      replacement = `${prefix}### Budget Summary (${getTravellerLabel(memberCount)})\n- **Total Trip Budget:** ${formatINR(budgetTotals.totalBudget)}\n- **Per-Person Share:** ${formatINR(budgetTotals.perPersonBudget)}\n- Stay: ${formatINR(budgetTotals.stayGroup)} | Food: ${formatINR(budgetTotals.foodGroup)} | Local Travel: ${formatINR(budgetTotals.travelGroup)} | Entry Fees: ${formatINR(budgetTotals.sightseeingGroup)}`;
      cursorOffset = replacement.length;
    }

    const updated =
      currentText.slice(0, start) + replacement + currentText.slice(end);
    setCustomEditorText(updated);

    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const nextPos = start + cursorOffset;
        el.setSelectionRange(nextPos, nextPos);
      }
    });
  };

  const handleResetEditorToPlan = () => {
    setCustomEditorText(
      buildInitialCustomEditorText(
        activeDestination,
        memberCount,
        daysWithBudget,
        budgetTotals
      )
    );
  };

  // Multi-page jsPDF generator with automatic page-break management
  const handleDownloadPdf = () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 14;
      const maxTextWidth = pageWidth - margin * 2;
      let y = 14;

      const ensureSpace = (neededMm = 12) => {
        if (y + neededMm > pageHeight - 16) {
          doc.addPage();
          y = 16;
        }
      };

      const addWrappedText = (text, x, lineHeight = 5, fontSize = 9.5, style = 'normal', color = [30, 41, 59]) => {
        doc.setFont('helvetica', style);
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        const clean = String(text || '').replace(/₹/g, 'Rs. ');
        const lines = doc.splitTextToSize(clean, maxTextWidth - (x - margin));
        lines.forEach((line) => {
          ensureSpace(lineHeight + 2);
          doc.text(line, x, y);
          y += lineHeight;
        });
      };

      // Top Branded Emerald Banner
      doc.setFillColor(13, 82, 54);
      doc.roundedRect(margin, y, maxTextWidth, 24, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(255, 255, 255);
      doc.text('STS FINTECH - Tourist & Travel Budget Plan', margin + 5, y + 9);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(209, 250, 229);
      doc.text(
        `Destination: ${activeDestination}  |  Duration: ${daysWithBudget.length} Day(s)  |  Group: ${getTravellerLabel(memberCount)}  |  Tier: ${tierObj.label}`,
        margin + 5,
        y + 17
      );
      y += 30;

      // Budget Summary Box
      doc.setFillColor(242, 251, 247);
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(margin, y, maxTextWidth, 26, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(6, 95, 70);
      doc.text(
        `Total Trip Budget (${getTravellerLabel(memberCount)}): ${formatPdfCurrency(budgetTotals.totalBudget)}`,
        margin + 5,
        y + 8
      );
      doc.text(
        `Per-Person Share: ${formatPdfCurrency(budgetTotals.perPersonBudget)}`,
        pageWidth - margin - 5,
        y + 8,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(51, 65, 85);
      doc.text(
        `Stay: ${formatPdfCurrency(budgetTotals.stayGroup)}   |   Food: ${formatPdfCurrency(budgetTotals.foodGroup)}   |   Local Travel: ${formatPdfCurrency(budgetTotals.travelGroup)}   |   Sightseeing/Entry: ${formatPdfCurrency(budgetTotals.sightseeingGroup)}`,
        margin + 5,
        y + 16
      );
      doc.text(
        `Per Person Breakdown -> Stay: ${formatPdfCurrency(budgetTotals.stayPP)} | Food: ${formatPdfCurrency(budgetTotals.foodPP)} | Travel: ${formatPdfCurrency(budgetTotals.travelPP)} | Entry: ${formatPdfCurrency(budgetTotals.sightseeingPP)}`,
        margin + 5,
        y + 22
      );
      y += 33;

      // Day-by-Day Itinerary Sections
      daysWithBudget.forEach((day) => {
        ensureSpace(34);

        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(110, 231, 183);
        doc.roundedRect(margin, y, maxTextWidth, 10, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.setTextColor(6, 78, 59);
        doc.text(`DAY ${day.dayNumber}: ${day.area}`, margin + 4, y + 6.7);

        doc.setFontSize(9);
        doc.text(
          `Group: ${formatPdfCurrency(day.scaledGroup.total)} (${formatPdfCurrency(day.scaledPerPerson.total)}/person)`,
          pageWidth - margin - 4,
          y + 6.7,
          { align: 'right' }
        );
        y += 14;

        // Famous Places
        addWrappedText('Famous Places to Visit:', margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.places.forEach((p) => {
          const feeLabel = p.cost > 0 ? formatPdfCurrency(p.cost) : 'Free Entry';
          addWrappedText(
            `- ${p.name} (${p.timing}) - ${feeLabel}`,
            margin + 5,
            4.6,
            8.8,
            'normal',
            [51, 65, 85]
          );
        });
        y += 2;

        // Famous Local Food
        addWrappedText('Famous Local Food & Must-Try Spots:', margin + 2, 5, 9.5, 'bold', [15, 23, 42]);
        day.food.forEach((f) => {
          addWrappedText(
            `- ${f.meal}: ${f.spot} - ${f.dish} (~${formatPdfCurrency(f.cost)}/person)`,
            margin + 5,
            4.6,
            8.8,
            'normal',
            [51, 65, 85]
          );
        });
        y += 2;

        // Day-wise Budget Breakdown
        addWrappedText(
          `Day ${day.dayNumber} Budget (${getTravellerLabel(memberCount)}): Stay ${formatPdfCurrency(day.scaledGroup.stay)} | Food ${formatPdfCurrency(day.scaledGroup.food)} | Travel ${formatPdfCurrency(day.scaledGroup.travel)} | Entry Fees ${formatPdfCurrency(day.scaledGroup.sightseeing)}`,
          margin + 2,
          4.8,
          8.5,
          'bold',
          [6, 95, 70]
        );

        if (day.customDayNote && day.customDayNote.trim()) {
          addWrappedText(
            `Day ${day.dayNumber} Custom Note: ${day.customDayNote.trim()}`,
            margin + 2,
            4.8,
            8.6,
            'italic',
            [71, 85, 105]
          );
        }
        y += 5;
      });

      // Custom Itinerary & Notes Text Editor Content
      if (customEditorText && customEditorText.trim()) {
        ensureSpace(20);
        doc.setDrawColor(203, 213, 225);
        doc.line(margin, y, pageWidth - margin, y);
        y += 6;

        addWrappedText(
          'Custom Itinerary & Travel Notes',
          margin,
          6,
          11,
          'bold',
          [13, 82, 54]
        );
        y += 1;

        customEditorText.split('\n').forEach((rawLine) => {
          const trimmed = rawLine.trim();
          if (!trimmed) {
            y += 2.5;
            return;
          }
          const cleanMarkdown = trimmed.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
          if (cleanMarkdown.startsWith('### ')) {
            addWrappedText(cleanMarkdown.slice(4), margin, 5.2, 10, 'bold', [15, 23, 42]);
          } else {
            addWrappedText(cleanMarkdown, margin + 2, 4.8, 9, 'normal', [51, 65, 85]);
          }
        });
      }

      // Page Footers
      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p += 1) {
        doc.setPage(p);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          `Generated by STS FINTECH ExpenseTrack  •  ${activeDestination} Travel Budget Plan`,
          margin,
          pageHeight - 8
        );
        doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, {
          align: 'right',
        });
      }

      const fileSlug = activeDestination
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'Trip';
      doc.save(`${fileSlug}-Travel-Budget-Plan.pdf`);

      setPdfFeedback(`Downloaded ${fileSlug}-Travel-Budget-Plan.pdf!`);
      setTimeout(() => setPdfFeedback(''), 4000);
    } catch (err) {
      console.error('PDF generation fallback to print:', err);
      setPdfFeedback('Opening print-to-PDF dialog...');
      window.print();
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Feedback Toast */}
      {pdfFeedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center justify-between shadow-sm animate-fadeIn">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{pdfFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setPdfFeedback('')}
            className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Your Trip Sessions Switcher Bar (Auto-synced from Split & Collect + Custom Trips) */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="p-2 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                  Your Trip Sessions
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {allSessionsList.length} {allSessionsList.length === 1 ? 'Session' : 'Sessions'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Auto-synced with Split &amp; Collect groups and your custom trip plans — click any session to open immediately.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeSession?.source === 'split' && typeof onBackToSplitCollect === 'function' && (
              <button
                type="button"
                onClick={handleReturnToSplitGroup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Split &amp; Collect</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateCustomTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Custom Trip</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allSessionsList.map((sess) => {
            const isActive = sess.id === activeSession.id;
            const mCount = Math.max(1, Number(sess.memberCount) || 1);
            const mLabel = `${mCount} ${mCount === 1 ? 'Member' : 'Members'}`;
            const labelText =
              sess.source === 'split'
                ? `${sess.groupTitle} — ${sess.activeDestination} (${mLabel})`
                : `${sess.activeDestination} (${mLabel})`;

            return (
              <div
                key={sess.id}
                onClick={() => handleSelectSession(sess.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectSession(sess.id);
                  }
                }}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0d5236] dark:bg-emerald-600 text-white border-[#0d5236] dark:border-emerald-500 shadow-sm'
                    : 'bg-[#F2FBF7] dark:bg-zinc-950 hover:bg-emerald-100/70 dark:hover:bg-zinc-800 text-slate-800 dark:text-slate-200 border-emerald-200/80 dark:border-zinc-800'
                }`}
              >
                <span
                  className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-extrabold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : sess.source === 'split'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-200/80 dark:bg-zinc-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sess.source === 'split' ? 'Split Group' : 'Custom'}
                </span>
                <span className="truncate max-w-[260px] sm:max-w-none">{labelText}</span>
                {sess.source !== 'split' && allSessionsList.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => handleDeleteCustomSession(e, sess.id)}
                    title="Remove custom trip session"
                    className={`p-0.5 rounded-full transition cursor-pointer ${
                      isActive
                        ? 'hover:bg-white/20 text-white/80 hover:text-white'
                        : 'hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Page Header & Trip Configuration Control Card */}
      <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="p-3 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-400 shrink-0">
              <Plane className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {t('tourist_travel_budget', 'Tourist & Travel Budget')}
                </h1>
                <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 tracking-wider">
                  TRIP PLANNER &amp; PDF STUDIO
                </span>
                {activeSession?.source === 'split' && activeSession?.groupTitle && (
                  <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white tracking-wider">
                    Synced: {activeSession.groupTitle}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t(
                  'tourist_travel_budget_subtitle',
                  'Plan group trip budgets, Day 1 to Day N famous places & local food, customize your notes, preview live, and download a PDF.'
                )}
              </p>
            </div>
          </div>

          {/* Primary PDF Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Sheet</span>
            </button>
            <button
              type="button"
              disabled={isExportingPdf}
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer active:scale-[0.99] disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{isExportingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>

        {/* Trip Configuration Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Destination & Quick-Pick Chips + Days + Tier */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                Destination Place
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={destinationInput}
                    onChange={(e) => setDestinationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleGeneratePlan();
                      }
                    }}
                    placeholder="Enter city or destination (e.g. Puducherry, Goa, Jaipur)..."
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleGeneratePlan()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer active:scale-[0.99] shrink-0"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Day-Wise Plan &amp; Budget</span>
                </button>
              </div>

              {/* Quick-Pick Destination Chips */}
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {POPULAR_DESTINATIONS.map((city) => {
                  const isSelected =
                    activeDestination.toLowerCase() === city.toLowerCase();
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setDestinationInput(city);
                        handleGeneratePlan(city, daysCount);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-[#F2FBF7] dark:bg-zinc-950 text-emerald-900 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-800 hover:border-emerald-400'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration & Budget Tier Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Number of Days Stepper */}
              <div className="rounded-xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Trip Duration (1–14 Days)</span>
                </label>
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount - 1)}
                    disabled={daysCount <= 1}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease days"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="text-center">
                    <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                      {daysCount}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 ml-1">
                      {daysCount === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDaysCountChange(daysCount + 1)}
                    disabled={daysCount >= 14}
                    className="w-9 h-9 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-zinc-800 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Increase days"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Budget Tier Selector */}
              <div className="rounded-xl bg-slate-50/80 dark:bg-zinc-950/60 border border-slate-200/80 dark:border-zinc-800 p-3.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <Wallet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Budget Tier</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUDGET_TIERS.map((tier) => {
                    const active = budgetTier === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setBudgetTier(tier.id)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-zinc-700 hover:border-emerald-400'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Traveller / Group Size Selector + Total & Per-Person KPI */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#F2FBF7]/80 dark:bg-zinc-950/70 border border-emerald-200/80 dark:border-zinc-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Travellers / Group Size</span>
                </label>
                <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 rounded-full">
                  {getTravellerLabel(memberCount)}
                </span>
              </div>

              {/* Quick-select pills: Individual (1), 2 Members, 3 Members, 4+ Members */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { label: 'Individual (1)', count: 1 },
                  { label: '2 Members', count: 2 },
                  { label: '3 Members', count: 3 },
                ].map((opt) => {
                  const active = memberCount === opt.count;
                  return (
                    <button
                      key={opt.count}
                      type="button"
                      onClick={() => setMemberCount(opt.count)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-700 hover:border-emerald-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMemberCount((prev) => (prev >= 4 ? prev : 4))}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    memberCount >= 4
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-white dark:bg-zinc-900 text-slate-700 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-700 hover:border-emerald-400'
                  }`}
                >
                  4+ Members
                </button>
              </div>

              {/* Interactive +/- Stepper for Custom Group Size */}
              <div className="flex items-center justify-between gap-3 pt-1 px-3 py-2 rounded-xl bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-zinc-800">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Custom Member Count:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.max(1, prev - 1))}
                    disabled={memberCount <= 1}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer transition"
                    aria-label="Decrease member count"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center text-sm font-black text-slate-900 dark:text-white tabular-nums">
                    {memberCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setMemberCount((prev) => Math.min(50, prev + 1))}
                    className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer transition"
                    aria-label="Increase member count"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Dual Total & Per-Person Budget Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#0d5236] text-white p-4 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                  Total Trip Budget
                </span>
                <div className="text-xl sm:text-2xl font-black mt-1 tabular-nums">
                  {formatINR(budgetTotals.totalBudget)}
                </div>
                <p className="text-[11px] text-emerald-200/90 mt-1">
                  For {getTravellerLabel(memberCount)} • {daysWithBudget.length}D
                </p>
              </div>

              <div className="rounded-2xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200 dark:border-zinc-800 p-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Per-Person Share
                </span>
                <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400 mt-1 tabular-nums">
                  {formatINR(budgetTotals.perPersonBudget)}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {tierObj.label} Tier • All-Inclusive
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Left = Day-by-Day Planner + Custom Text Editor | Right = Live A4 Preview Sheet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols): Day-by-Day Area, Famous Places & Food + Custom Text Editor */}
        <div className="xl:col-span-7 space-y-6">
          {/* Day-by-Day Itinerary Cards */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    Day-by-Day Area, Famous Places &amp; Local Food Plan
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {activeDestination} • Scaled dynamically for {getTravellerLabel(memberCount)} ({tierObj.label} Tier)
                  </p>
                </div>
              </div>
            </div>

            {daysWithBudget.map((day) => {
              const isEditingThisDay = editingDayNumber === day.dayNumber;
              return (
                <div
                  key={day.dayNumber}
                  className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-4"
                >
                  {/* Day Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white text-xs font-black tracking-wide shrink-0">
                        DAY {day.dayNumber}
                      </span>
                      {isEditingThisDay ? (
                        <input
                          type="text"
                          value={day.area}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'area', e.target.value)
                          }
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-400 text-sm font-bold text-slate-900 dark:text-white focus:outline-none"
                        />
                      ) : (
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                          {day.area}
                        </h3>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 tabular-nums">
                        {formatINR(day.scaledGroup.total)} total
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingDayNumber(isEditingThisDay ? null : day.dayNumber)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-emerald-100 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>{isEditingThisDay ? 'Done' : 'Edit Day'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Famous Places & Famous Food Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Famous Places */}
                    <div className="rounded-xl bg-slate-50/70 dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                        <Camera className="w-3.5 h-3.5" />
                        <span>Famous Places to Visit</span>
                      </div>
                      <div className="space-y-2">
                        {day.places.map((place, pIdx) => (
                          <div
                            key={pIdx}
                            className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                                {place.name}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{place.timing}</span>
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 tabular-nums">
                              {place.cost > 0 ? formatINR(place.cost) : 'Free'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Famous Local Food */}
                    <div className="rounded-xl bg-[#F2FBF7]/60 dark:bg-zinc-950/60 border border-emerald-200/70 dark:border-zinc-800 p-3.5 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                        <Utensils className="w-3.5 h-3.5" />
                        <span>Famous Local Food &amp; Spots</span>
                      </div>
                      <div className="space-y-2">
                        {day.food.map((item, fIdx) => (
                          <div
                            key={fIdx}
                            className="p-2.5 rounded-lg bg-white dark:bg-zinc-900 border border-emerald-100 dark:border-zinc-800 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                                  {item.meal}
                                </span>
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {item.spot}
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                                {item.dish}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                              ~{formatINR(item.cost)}/pp
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Inline Day Custom Note Editor (when Edit Day is active or note exists) */}
                  {(isEditingThisDay || (day.customDayNote && day.customDayNote.trim())) && (
                    <div className="rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-800 p-3">
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400 mb-1">
                        Day {day.dayNumber} Custom Note (Included in Live Preview &amp; PDF)
                      </label>
                      {isEditingThisDay ? (
                        <textarea
                          rows={2}
                          value={day.customDayNote || ''}
                          onChange={(e) =>
                            handleUpdateDayField(day.dayNumber, 'customDayNote', e.target.value)
                          }
                          placeholder={`Add custom timings, hotel booking name, or reminders for Day ${day.dayNumber}...`}
                          className="w-full rounded-lg bg-white dark:bg-zinc-900 border border-emerald-300 dark:border-zinc-700 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none resize-none"
                        />
                      ) : (
                        <p className="text-xs italic text-slate-700 dark:text-slate-300">
                          {day.customDayNote}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Day-Wise Budget Breakdown Bar */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[
                      { label: 'Stay', groupVal: day.scaledGroup.stay, ppVal: day.scaledPerPerson.stay },
                      { label: 'Food', groupVal: day.scaledGroup.food, ppVal: day.scaledPerPerson.food },
                      { label: 'Local Travel', groupVal: day.scaledGroup.travel, ppVal: day.scaledPerPerson.travel },
                      { label: 'Entry / Activities', groupVal: day.scaledGroup.sightseeing, ppVal: day.scaledPerPerson.sightseeing },
                    ].map((cat) => (
                      <div
                        key={cat.label}
                        className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950/70 border border-slate-200/70 dark:border-zinc-800"
                      >
                        <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {cat.label}
                        </p>
                        <p className="text-xs font-black text-slate-900 dark:text-white tabular-nums mt-0.5">
                          {formatINR(cat.groupVal)}
                        </p>
                        <p className="text-[10px] text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatINR(cat.ppVal)} / person
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </section>

          {/* Built-In Custom Itinerary & Notes Text Editor */}
          <section className="bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-sm space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                  <ClipboardList className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Custom Itinerary &amp; Notes Text Editor
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Freely edit your trip notes, packing checklist, or Day-by-Day changes before downloading PDF
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetEditorToPlan}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition self-start sm:self-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Sync Current Plan</span>
              </button>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl bg-[#F2FBF7] dark:bg-zinc-950 border border-emerald-200/80 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => applyEditorFormatting('bold')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
                <span>Bold</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('italic')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
                <span>Italic</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('bullet')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Bullet List"
              >
                <List className="w-3.5 h-3.5" />
                <span>Bullet List</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('heading')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 hover:bg-emerald-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition"
                title="Add Day Heading"
              >
                <Heading className="w-3.5 h-3.5" />
                <span>Add Day Heading</span>
              </button>
              <button
                type="button"
                onClick={() => applyEditorFormatting('budget')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition ml-auto"
                title="Insert live budget summary"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Insert Budget Summary</span>
              </button>
            </div>

            <textarea
              ref={editorRef}
              rows={9}
              value={customEditorText}
              onChange={(e) => setCustomEditorText(e.target.value)}
              placeholder="Write custom trip timings, hotel confirmations, packing checklist, or Day 1/Day 2 edits here..."
              className="w-full rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 text-xs sm:text-sm font-mono text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Live On-Screen A4 PDF Preview Sheet */}
        <div className="xl:col-span-5 xl:sticky xl:top-4 space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-sm font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Live PDF Document Preview
              </h2>
            </div>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>

          {/* Crisp A4-Styled White Preview Sheet */}
          <div className="bg-white text-slate-900 border border-slate-200 dark:border-zinc-700 rounded-2xl shadow-lg overflow-hidden">
            {/* Document Emerald Header */}
            <div className="bg-[#0d5236] text-white px-5 py-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">
                    STS FINTECH PRIVATE LIMITED
                  </p>
                  <h3 className="text-base font-black tracking-tight mt-0.5">
                    Tourist &amp; Travel Budget Plan
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white/15 text-[10px] font-bold uppercase tracking-wider">
                  {tierObj.label} Tier
                </span>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/15 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-emerald-200 block text-[9px] uppercase">Destination</span>
                  <span className="font-bold">{activeDestination}</span>
                </div>
                <div>
                  <span className="text-emerald-200 block text-[9px] uppercase">Group Size</span>
                  <span className="font-bold">{getTravellerLabel(memberCount)}</span>
                </div>
                <div>
                  <span className="text-emerald-200 block text-[9px] uppercase">Duration</span>
                  <span className="font-bold">{daysWithBudget.length} Days</span>
                </div>
              </div>
            </div>

            {/* Document Body */}
            <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
              {/* Total & Per-Person Budget Table */}
              <div className="rounded-xl bg-[#F2FBF7] border border-emerald-200 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/80">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                      Total Trip Budget ({getTravellerLabel(memberCount)})
                    </span>
                    <span className="text-lg font-black text-slate-900 tabular-nums">
                      {formatINR(budgetTotals.totalBudget)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-emerald-800 block">
                      Per-Person Share
                    </span>
                    <span className="text-base font-black text-emerald-800 tabular-nums">
                      {formatINR(budgetTotals.perPersonBudget)}
                    </span>
                  </div>
                </div>

                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-emerald-200/60">
                      <th className="py-1 font-semibold">Category</th>
                      <th className="py-1 font-semibold text-right">Per Person</th>
                      <th className="py-1 font-semibold text-right">Group Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-100">
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Stay / Accommodation</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.stayPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.stayGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Food &amp; Local Dining</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.foodPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.foodGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Local Transport</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.travelPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.travelGroup)}</td>
                    </tr>
                    <tr>
                      <td className="py-1 font-medium text-slate-700">Sightseeing &amp; Entry</td>
                      <td className="py-1 text-right tabular-nums">{formatINR(budgetTotals.sightseeingPP)}</td>
                      <td className="py-1 text-right font-bold tabular-nums">{formatINR(budgetTotals.sightseeingGroup)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Day 1..N Area, Places & Food Preview */}
              <div className="space-y-3">
                {daysWithBudget.map((day) => (
                  <div
                    key={day.dayNumber}
                    className="rounded-xl border border-slate-200 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                      <h4 className="text-xs font-black text-emerald-900">
                        Day {day.dayNumber} — {day.area}
                      </h4>
                      <span className="text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                        {formatINR(day.scaledGroup.total)}
                      </span>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Famous Places
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.places.map((p, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="truncate">• {p.name}</span>
                            <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                              {p.cost > 0 ? formatINR(p.cost) : 'Free'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Famous Local Food
                      </p>
                      <ul className="mt-0.5 space-y-0.5 text-[11px] text-slate-700">
                        {day.food.map((f, idx) => (
                          <li key={idx} className="truncate">
                            • <strong className="font-semibold">{f.meal}:</strong> {f.spot} ({f.dish})
                          </li>
                        ))}
                      </ul>
                    </div>

                    {day.customDayNote && day.customDayNote.trim() && (
                      <p className="text-[11px] italic text-emerald-800 bg-[#F2FBF7] rounded-lg px-2.5 py-1.5">
                        Note: {day.customDayNote.trim()}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Live Rendered Custom Editor Notes */}
              {customEditorText && customEditorText.trim() && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Custom Edited Notes &amp; Checklist
                  </p>
                  {customEditorText.split('\n').map((line, i) => renderFormattedLine(line, i))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span>STS FINTECH • Travel Budget Studio</span>
                <span>{new Date().toLocaleDateString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
