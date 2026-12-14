import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Package,
  Plus,
  Search,
  ShoppingCart,
  Star,
  UserCheck,
  Trash2,
  Pencil,
  X,
  Upload,
  Image as ImageIcon,
  Receipt,
  Printer,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  IndianRupee,
  Wallet,
  Minus,
  Phone,
  User,
  Sparkles,
  FileText,
  Clock,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import stsCircularLogo from '../assets/Gemini_Generated_Image_uvgvrruvgvrruvgv.png';

const PRODUCTS_STORAGE_KEY = 'sts_business_products_v1';
const BILLS_STORAGE_KEY = 'sts_business_bills_v1';
const FAV_CUSTOMERS_STORAGE_KEY = 'sts_favourite_customers_v1';
const PAYMENT_DETAILS_STORAGE_KEY = 'sts_business_payment_details_v1';

const STS_COMPANY_INFO = {
  legalName: 'STS FINTECH PRIVATE LIMITED',
  addressLine1: 'DNo 158, TSNo 43, MGR Salai, Arignar Anna Salai',
  addressLine2: 'Arcot, Vellore, Tamil Nadu - 632503',
  footerAddress: 'Arcot, Vellore, Tamil Nadu 632503',
  cin: 'U58202TN2026PTC198099',
  phone: '+91 72007 33060',
  email: 'stsfintech05@gmail.com',
};

const DEFAULT_CATEGORIES = [
  'Electronics',
  'Groceries',
  'Apparel',
  'Stationery',
  'Beverages',
  'General',
];

const buildProductPlaceholderImage = (title = 'Product', category = 'General') => {
  const safeTitle = String(title).replace(/[<>&"']/g, '').slice(0, 26);
  const safeCategory = String(category).replace(/[<>&"']/g, '').toUpperCase().slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 280" width="480" height="280">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#171717"/>
        <stop offset="55%" stop-color="#1f1f1f"/>
        <stop offset="100%" stop-color="#242424"/>
      </linearGradient>
    </defs>
    <rect width="480" height="280" fill="url(#bg)"/>
    <circle cx="420" cy="40" r="85" fill="#FEF08A" fill-opacity="0.14"/>
    <circle cx="60" cy="240" r="70" fill="#a66bff" fill-opacity="0.16"/>
    <text x="28" y="96" fill="#FEF08A" font-family="Inter, sans-serif" font-size="14" font-weight="700" letter-spacing="2">${safeCategory}</text>
    <text x="28" y="144" fill="#ffffff" font-family="Inter, sans-serif" font-size="26" font-weight="800">${safeTitle}</text>
    <text x="28" y="180" fill="#A3A3A3" font-family="Inter, sans-serif" font-size="13" font-weight="500">STS Business Inventory</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const STARTER_PRODUCTS = [
  {
    id: 'prod-101',
    title: 'Wireless Optical Mouse',
    category: 'Electronics',
    stock: 18,
    buyingRate: 380,
    sellingRate: 599,
    favouriteRate: 520,
    image: buildProductPlaceholderImage('Wireless Optical Mouse', 'Electronics'),
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'prod-102',
    title: 'Organic Arabica Coffee (250g)',
    category: 'Beverages',
    stock: 24,
    buyingRate: 210,
    sellingRate: 340,
    favouriteRate: 295,
    image: buildProductPlaceholderImage('Organic Arabica Coffee', 'Beverages'),
    createdAt: '2026-12-01T09:10:00.000Z',
  },
  {
    id: 'prod-103',
    title: 'Executive A5 Hardbound Notebook',
    category: 'Stationery',
    stock: 4,
    buyingRate: 95,
    sellingRate: 180,
    favouriteRate: 150,
    image: buildProductPlaceholderImage('A5 Hardbound Notebook', 'Stationery'),
    createdAt: '2026-12-01T09:20:00.000Z',
  },
  {
    id: 'prod-104',
    title: 'Cold-Pressed Groundnut Oil (1L)',
    category: 'Groceries',
    stock: 14,
    buyingRate: 185,
    sellingRate: 265,
    favouriteRate: 240,
    image: buildProductPlaceholderImage('Cold-Pressed Oil 1L', 'Groceries'),
    createdAt: '2026-12-01T09:30:00.000Z',
  },
];

const STARTER_FAV_CUSTOMERS = [];
const LEGACY_DEMO_FAV_IDS = new Set(['fav-1', 'fav-2', 'fav-3']);

const formatINR = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

const formatDateTime = (isoStr) => {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return isoStr;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
};

const isToday = (isoStr) => {
  if (!isoStr) return false;
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatInvoiceCurrency = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

const numberToIndianRupeesWords = (amount) => {
  const num = Math.max(0, Number(amount) || 0);
  const whole = Math.floor(num);
  const paise = Math.round((num - whole) * 100);

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  const twoDigits = (n) => {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const o = n % 10;
    return `${tens[t]}${o ? ` ${ones[o]}` : ''}`;
  };

  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    if (!h) return twoDigits(rem);
    return `${ones[h]} Hundred${rem ? ` ${twoDigits(rem)}` : ''}`;
  };

  const intToWords = (n) => {
    if (n === 0) return 'Zero';
    const parts = [];
    const crore = Math.floor(n / 10000000);
    const lakh = Math.floor((n % 10000000) / 100000);
    const thousand = Math.floor((n % 100000) / 1000);
    const rest = n % 1000;

    if (crore > 0) parts.push(`${intToWords(crore)} Crore`);
    if (lakh > 0) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand > 0) parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest > 0) parts.push(threeDigits(rest));
    return parts.join(' ').trim();
  };

  const rupeeWords = `${intToWords(whole)} ${whole === 1 ? 'Rupee' : 'Rupees'}`;
  if (paise > 0) {
    return `${rupeeWords} and ${twoDigits(paise)} Paise only`;
  }
  return `${rupeeWords} only`;
};

const loadDefaultPaymentDetails = () => {
  const defaults = {
    accountName: STS_COMPANY_INFO.legalName,
    bankBranch: '',
    accountNumber: '',
    ifsc: '',
    upiId: '',
  };

  try {
    const savedRaw = localStorage.getItem(PAYMENT_DETAILS_STORAGE_KEY);
    if (savedRaw) {
      const saved = JSON.parse(savedRaw);
      if (saved && typeof saved === 'object') {
        return {
          accountName: saved.accountName || defaults.accountName,
          bankBranch: saved.bankBranch || '',
          accountNumber: saved.accountNumber || '',
          ifsc: saved.ifsc || '',
          upiId: saved.upiId || '',
        };
      }
    }
  } catch {}

  try {
    const banksRaw = localStorage.getItem('sts_bank_accounts');
    if (banksRaw) {
      const banks = JSON.parse(banksRaw);
      if (Array.isArray(banks) && banks.length > 0) {
        const primary = banks.find((b) => b?.isPrimary) || banks[0];
        if (primary) {
          defaults.bankBranch = [primary.bankName, primary.branchName]
            .filter(Boolean)
            .join(' — ');
          defaults.accountNumber = primary.accountNumber || '';
          defaults.ifsc = primary.ifsc || '';
        }
      }
    }
  } catch {}

  try {
    const upiDirect =
      localStorage.getItem('sts_saved_upi_id') ||
      localStorage.getItem('sts_user_upi_id') ||
      '';
    if (upiDirect) {
      defaults.upiId = upiDirect;
    } else {
      const userRaw = localStorage.getItem('sts_user');
      if (userRaw) {
        const userObj = JSON.parse(userRaw);
        defaults.upiId = userObj?.upi_id || userObj?.upiId || userObj?.upi || '';
      }
    }
  } catch {}

  return defaults;
};

const compressImageFile = (file, maxWidth = 480, maxHeight = 360, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }
      const img = new window.Image();
      img.onerror = () => resolve(result);
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });

const loadFromStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export default function BusinessPlan() {
  let t = (key, fallback) => fallback || key;
  try {
    const lang = useLanguage();
    if (lang && typeof lang.t === 'function') {
      t = lang.t;
    }
  } catch {}

  const [products, setProducts] = useState(() =>
    loadFromStorage(PRODUCTS_STORAGE_KEY, STARTER_PRODUCTS)
  );
  const [bills, setBills] = useState(() => loadFromStorage(BILLS_STORAGE_KEY, []));
  const [favouriteCustomers, setFavouriteCustomers] = useState(() => {
    const loaded = loadFromStorage(FAV_CUSTOMERS_STORAGE_KEY, STARTER_FAV_CUSTOMERS);
    return loaded.filter((c) => !LEGACY_DEMO_FAV_IDS.has(c?.id));
  });
  const [productPendingDelete, setProductPendingDelete] = useState(null);

  // Catalog Search & Category Filter
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Add/Edit Product Modal State
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('General');
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formStock, setFormStock] = useState('10');
  const [formBuyingRate, setFormBuyingRate] = useState('');
  const [formSellingRate, setFormSellingRate] = useState('');
  const [formFavouriteRate, setFormFavouriteRate] = useState('');
  const [formImage, setFormImage] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  // POS Billing Cart State
  const [customerType, setCustomerType] = useState('regular'); // 'regular' | 'favourite'
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [cart, setCart] = useState([]); // [{ productId, qty } | { id, productId, title, appliedUnitPrice, qty, quantity, isCustom: true }]
  const [billingFeedback, setBillingFeedback] = useState(null);

  // Quick Custom Item Entry State (Live POS Billing)
  const [quickItemTitle, setQuickItemTitle] = useState('');
  const [quickItemRate, setQuickItemRate] = useState('');
  const [quickItemQty, setQuickItemQty] = useState('1');
  const [quickItemError, setQuickItemError] = useState('');

  // Optional Photo Attachment & Invoice Payment Details State
  const [billAttachmentPhoto, setBillAttachmentPhoto] = useState('');
  const [isProcessingBillPhoto, setIsProcessingBillPhoto] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState(() => loadDefaultPaymentDetails());
  const [showPaymentEditor, setShowPaymentEditor] = useState(false);

  // Two-step entry gate state (resets to launcher card on sidebar navigation)
  const [isBillSystemOpen, setIsBillSystemOpen] = useState(false);

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState(null);

  useEffect(() => {
    const handleResetGate = () => {
      setIsBillSystemOpen(false);
      setShowProductModal(false);
      setActiveReceipt(null);
    };
    window.addEventListener('sts_business_plan_reset', handleResetGate);
    return () => {
      window.removeEventListener('sts_business_plan_reset', handleResetGate);
      setIsBillSystemOpen(false);
    };
  }, []);

  // Persist changes to localStorage safely
  useEffect(() => {
    try {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    } catch (err) {
      console.warn('Unable to persist products:', err);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(BILLS_STORAGE_KEY, JSON.stringify(bills));
    } catch (err) {
      console.warn('Unable to persist bills:', err);
    }
  }, [bills]);

  useEffect(() => {
    try {
      localStorage.setItem(PAYMENT_DETAILS_STORAGE_KEY, JSON.stringify(paymentDetails));
    } catch (err) {
      console.warn('Unable to persist payment details:', err);
    }
  }, [paymentDetails]);

  useEffect(() => {
    document.body.classList.toggle('sts-invoice-modal-open', Boolean(activeReceipt));
    return () => {
      document.body.classList.remove('sts-invoice-modal-open');
    };
  }, [activeReceipt]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_CUSTOMERS_STORAGE_KEY, JSON.stringify(favouriteCustomers));
    } catch (err) {
      console.warn('Unable to persist favourite customers:', err);
    }
  }, [favouriteCustomers]);

  // Derived Categories List (only categories with active products)
  const availableCategories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p?.category && String(p.category).trim()) {
        set.add(String(p.category).trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [products]);

  useEffect(() => {
    if (categoryFilter !== 'All' && !availableCategories.includes(categoryFilter)) {
      setCategoryFilter('All');
    }
  }, [availableCategories, categoryFilter]);

  // Filtered Products Grid
  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const matchesSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, productSearch, categoryFilter]);

  // KPI Summary Calculations
  const kpiStats = useMemo(() => {
    const totalProducts = products.length;
    const lowStockCount = products.filter((p) => (Number(p.stock) || 0) <= 5).length;
    const outOfStockCount = products.filter((p) => (Number(p.stock) || 0) === 0).length;

    const inventoryBuyCost = products.reduce(
      (sum, p) => sum + (Number(p.buyingRate) || 0) * Math.max(0, Number(p.stock) || 0),
      0
    );

    const todaysBills = bills.filter((b) => isToday(b.createdAt));
    const todaysRevenue = todaysBills.reduce((sum, b) => sum + (Number(b.grandTotal) || 0), 0);
    const totalNetProfit = bills.reduce((sum, b) => sum + (Number(b.profitEarned) || 0), 0);

    return {
      totalProducts,
      lowStockCount,
      outOfStockCount,
      inventoryBuyCost,
      todaysRevenue,
      todaysBillsCount: todaysBills.length,
      totalNetProfit,
      totalBillsCount: bills.length,
    };
  }, [products, bills]);

  // Live POS Cart Computed Line Items & Totals
  const computeCartSummary = (cartEntries, productList, activeCustomerType) => {
    const items = [];
    let regularSubtotal = 0;
    let appliedSubtotal = 0;
    let totalCost = 0;

    cartEntries.forEach((entry) => {
      if (entry?.isCustom) {
        const qty = Math.max(1, Math.floor(Number(entry.qty ?? entry.quantity) || 1));
        const unitPrice = Math.max(0, Number(entry.appliedUnitPrice) || 0);
        const lineTotal = unitPrice * qty;

        regularSubtotal += lineTotal;
        appliedSubtotal += lineTotal;

        items.push({
          id: entry.id || entry.productId,
          productId: entry.productId || entry.id,
          title: entry.title,
          category: 'Quick Entry',
          stock: Infinity,
          qty,
          buyingRate: 0,
          sellingRate: unitPrice,
          favouriteRate: unitPrice,
          appliedUnitPrice: unitPrice,
          lineTotal,
          lineProfit: lineTotal,
          isCustom: true,
        });
        return;
      }

      const product = productList.find((p) => p.id === entry.productId);
      if (!product || (Number(product.stock) || 0) <= 0) return;

      const maxStock = Math.max(0, Math.floor(Number(product.stock) || 0));
      const qty = Math.min(Math.max(1, Math.floor(Number(entry.qty) || 1)), maxStock);
      const buyingRate = Math.max(0, Number(product.buyingRate) || 0);
      const sellingRate = Math.max(0, Number(product.sellingRate) || 0);
      const favRateRaw = Number(product.favouriteRate);
      const favouriteRate =
        Number.isFinite(favRateRaw) && favRateRaw >= 0 ? favRateRaw : sellingRate;

      const appliedUnitPrice = activeCustomerType === 'favourite' ? favouriteRate : sellingRate;
      const lineRegularTotal = sellingRate * qty;
      const lineTotal = appliedUnitPrice * qty;
      const lineProfit = (appliedUnitPrice - buyingRate) * qty;

      regularSubtotal += lineRegularTotal;
      appliedSubtotal += lineTotal;
      totalCost += buyingRate * qty;

      items.push({
        productId: product.id,
        title: product.title,
        category: product.category,
        stock: maxStock,
        qty,
        buyingRate,
        sellingRate,
        favouriteRate,
        appliedUnitPrice,
        lineTotal,
        lineProfit,
        isCustom: false,
      });
    });

    const discountSaved =
      activeCustomerType === 'favourite' ? Math.max(0, regularSubtotal - appliedSubtotal) : 0;
    const estimatedProfit = appliedSubtotal - totalCost;

    return {
      items,
      regularSubtotal,
      subtotal: regularSubtotal,
      discountSaved,
      grandTotal: appliedSubtotal,
      estimatedProfit,
    };
  };

  const cartSummary = useMemo(
    () => computeCartSummary(cart, products, customerType),
    [cart, products, customerType]
  );

  // Open Add Product Modal
  const openAddProductModal = () => {
    setEditingProductId(null);
    setFormTitle('');
    setFormCategory('General');
    setFormCustomCategory('');
    setFormStock('10');
    setFormBuyingRate('');
    setFormSellingRate('');
    setFormFavouriteRate('');
    setFormImage('');
    setFormImageUrl('');
    setFormError('');
    setShowProductModal(true);
  };

  // Open Edit Product Modal
  const openEditProductModal = (product) => {
    setEditingProductId(product.id);
    setFormTitle(product.title || '');
    const isStandardCat = DEFAULT_CATEGORIES.includes(product.category);
    if (isStandardCat) {
      setFormCategory(product.category);
      setFormCustomCategory('');
    } else {
      setFormCategory('__custom__');
      setFormCustomCategory(product.category || '');
    }
    setFormStock(String(Math.max(0, Number(product.stock) || 0)));
    setFormBuyingRate(String(product.buyingRate ?? ''));
    setFormSellingRate(String(product.sellingRate ?? ''));
    setFormFavouriteRate(String(product.favouriteRate ?? ''));
    const img = product.image || '';
    if (img.startsWith('http://') || img.startsWith('https://')) {
      setFormImageUrl(img);
      setFormImage(img);
    } else {
      setFormImageUrl('');
      setFormImage(img);
    }
    setFormError('');
    setShowProductModal(true);
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setIsProcessingImage(true);
    try {
      const compressed = await compressImageFile(file);
      setFormImage(compressed);
      setFormImageUrl('');
    } catch (err) {
      setFormError(err.message || 'Unable to process image.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    setFormError('');

    const cleanTitle = formTitle.trim();
    if (!cleanTitle) {
      setFormError('Product title is required.');
      return;
    }

    const resolvedCategory =
      formCategory === '__custom__'
        ? formCustomCategory.trim() || 'General'
        : formCategory.trim() || 'General';

    const parsedStock = parseInt(formStock, 10);
    if (isNaN(parsedStock) || parsedStock < 0) {
      setFormError('Stock quantity must be a whole number (0 or greater).');
      return;
    }

    const parsedBuy = parseFloat(formBuyingRate);
    if (isNaN(parsedBuy) || parsedBuy < 0) {
      setFormError('Buying rate must be ₹0 or greater.');
      return;
    }

    const parsedSell = parseFloat(formSellingRate);
    if (isNaN(parsedSell) || parsedSell < 0) {
      setFormError('Selling rate must be ₹0 or greater.');
      return;
    }

    const parsedFav =
      formFavouriteRate.trim() === '' ? parsedSell : parseFloat(formFavouriteRate);
    if (isNaN(parsedFav) || parsedFav < 0) {
      setFormError('Favourite customer rate must be ₹0 or greater.');
      return;
    }

    const chosenImage =
      formImage.trim() ||
      formImageUrl.trim() ||
      buildProductPlaceholderImage(cleanTitle, resolvedCategory);

    if (editingProductId) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === editingProductId
            ? {
                ...p,
                title: cleanTitle,
                category: resolvedCategory,
                stock: parsedStock,
                buyingRate: parsedBuy,
                sellingRate: parsedSell,
                favouriteRate: parsedFav,
                image: chosenImage,
              }
            : p
        )
      );
      // Clamp cart qty if stock was reduced
      setCart((prev) =>
        prev
          .map((c) =>
            c.productId === editingProductId
              ? { ...c, qty: Math.min(c.qty, parsedStock) }
              : c
          )
          .filter((c) => c.qty > 0)
      );
    } else {
      const newProduct = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        category: resolvedCategory,
        stock: parsedStock,
        buyingRate: parsedBuy,
        sellingRate: parsedSell,
        favouriteRate: parsedFav,
        image: chosenImage,
        createdAt: new Date().toISOString(),
      };
      setProducts((prev) => [newProduct, ...prev]);
    }

    setShowProductModal(false);
  };

  const handleDeleteProduct = (productId) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  // Cart Actions
  const handleAddToBill = (product) => {
    const maxStock = Math.max(0, Math.floor(Number(product.stock) || 0));
    if (maxStock <= 0) return;

    setBillingFeedback(null);
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.qty >= maxStock) return prev;
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, qty: Math.min(maxStock, item.qty + 1) }
            : item
        );
      }
      return [...prev, { productId: product.id, qty: 1 }];
    });
  };

  const handleUpdateCartQty = (productId, delta) => {
    const product = products.find((p) => p.id === productId);
    const maxStock = Math.max(0, Math.floor(Number(product?.stock) || 0));
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId && item.id !== productId) return item;
          if (item.isCustom) {
            const nextQty = (Number(item.qty ?? item.quantity) || 1) + delta;
            return { ...item, qty: nextQty, quantity: nextQty };
          }
          const nextQty = Math.min(maxStock, item.qty + delta);
          return { ...item, qty: nextQty };
        })
        .filter((item) => (item.qty ?? item.quantity ?? 0) > 0)
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) =>
      prev.filter((item) => item.productId !== productId && item.id !== productId)
    );
  };

  const handleSelectFavouriteCustomer = (favCustomer) => {
    setCustomerType('favourite');
    setCustomerName(favCustomer.name || '');
    setCustomerPhone(favCustomer.phone || '');
  };

  const handleSaveCurrentAsFavouriteCustomer = () => {
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.trim();
    if (!cleanName) return;

    setFavouriteCustomers((prev) => {
      const existsIdx = prev.findIndex(
        (c) => c.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (existsIdx >= 0) {
        const updated = [...prev];
        updated[existsIdx] = {
          ...updated[existsIdx],
          name: cleanName,
          phone: cleanPhone || updated[existsIdx].phone,
        };
        return updated;
      }
      return [
        {
          id: `fav-${Date.now()}`,
          name: cleanName,
          phone: cleanPhone,
        },
        ...prev,
      ];
    });
    setCustomerType('favourite');
    setBillingFeedback(`Saved "${cleanName}" to Favourite Customers!`);
  };

  // Build validated custom quick-entry cart item
  const buildValidatedQuickItem = () => {
    const cleanTitle = quickItemTitle.trim();
    const parsedRate = parseFloat(quickItemRate);
    const parsedQty = parseInt(quickItemQty, 10);

    if (!cleanTitle) {
      return { error: 'Please enter an item title (e.g., Chicken Rice).' };
    }
    if (isNaN(parsedRate) || parsedRate < 0) {
      return { error: 'Please enter a valid rate (₹0 or greater).' };
    }
    if (isNaN(parsedQty) || parsedQty < 1) {
      return { error: 'Please enter a quantity of 1 or more.' };
    }

    const customId = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    return {
      item: {
        id: customId,
        productId: customId,
        title: cleanTitle,
        appliedUnitPrice: parsedRate,
        qty: parsedQty,
        quantity: parsedQty,
        isCustom: true,
      },
    };
  };

  const resetQuickItemInputs = () => {
    setQuickItemTitle('');
    setQuickItemRate('');
    setQuickItemQty('1');
    setQuickItemError('');
  };

  const handleQuickAddItem = (e) => {
    if (e) e.preventDefault();
    setQuickItemError('');
    setBillingFeedback(null);

    const result = buildValidatedQuickItem();
    if (result.error) {
      setQuickItemError(result.error);
      return;
    }

    setCart((prev) => [...prev, result.item]);
    resetQuickItemInputs();
  };

  // Shared Checkout Flow
  const completeSaleWithSummary = (summaryToBill) => {
    if (!summaryToBill || summaryToBill.items.length === 0) return;

    // 1. Deduct billed quantities from catalog product stock immediately
    const qtyByProductId = {};
    summaryToBill.items.forEach((item) => {
      if (!item.isCustom) {
        qtyByProductId[item.productId] = (qtyByProductId[item.productId] || 0) + item.qty;
      }
    });

    setProducts((prev) =>
      prev.map((p) => {
        const deducted = qtyByProductId[p.id] || 0;
        if (!deducted) return p;
        return {
          ...p,
          stock: Math.max(0, (Number(p.stock) || 0) - deducted),
        };
      })
    );

    // 2. Generate sequential Invoice ID (INV-1001+)
    const nextInvoiceNumber =
      bills.reduce((maxNum, b) => {
        const match = String(b.invoiceId || '').match(/(\d+)$/);
        const num = match ? parseInt(match[1], 10) : 1000;
        return Math.max(maxNum, isNaN(num) ? 1000 : num);
      }, 1000) + 1;

    const cleanCustomerName =
      customerName.trim() ||
      (customerType === 'favourite' ? 'VIP Favourite Customer' : 'Walk-in Customer');
    const cleanCustomerPhone = customerPhone.trim();

    // Auto-save named favourite customer if not already saved
    if (customerType === 'favourite' && customerName.trim()) {
      setFavouriteCustomers((prev) => {
        const exists = prev.some(
          (c) => c.name.toLowerCase() === customerName.trim().toLowerCase()
        );
        if (exists) return prev;
        return [
          {
            id: `fav-${Date.now()}`,
            name: customerName.trim(),
            phone: cleanCustomerPhone,
          },
          ...prev,
        ];
      });
    }

    const newBill = {
      id: `bill-${Date.now()}`,
      invoiceId: `INV-${nextInvoiceNumber}`,
      createdAt: new Date().toISOString(),
      customerType,
      customerName: cleanCustomerName,
      customerPhone: cleanCustomerPhone,
      items: summaryToBill.items.map((item) => ({
        productId: item.productId,
        title: item.title,
        category: item.category,
        qty: item.qty,
        buyingRate: item.buyingRate,
        sellingRate: item.sellingRate,
        favouriteRate: item.favouriteRate,
        appliedUnitPrice: item.appliedUnitPrice,
        lineTotal: item.lineTotal,
        lineProfit: item.lineProfit,
        isCustom: Boolean(item.isCustom),
      })),
      subtotal: summaryToBill.subtotal,
      discountSaved: summaryToBill.discountSaved,
      grandTotal: summaryToBill.grandTotal,
      profitEarned: summaryToBill.estimatedProfit,
      attachedPhoto: billAttachmentPhoto || '',
    };

    setBills((prev) => [newBill, ...prev]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setBillAttachmentPhoto('');
    setActiveReceipt(newBill);
    setBillingFeedback(
      `Bill ${newBill.invoiceId} completed for ${formatINR(newBill.grandTotal)}!`
    );
  };

  // Optional Photo Attachment Upload / Remove (Draft POS or Open Invoice Modal)
  const handleBillPhotoUpload = async (e, target = 'draft') => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsProcessingBillPhoto(true);
    try {
      const compressed = await compressImageFile(file, 960, 720, 0.84);
      if (target === 'receipt' && activeReceipt) {
        setActiveReceipt((prev) => (prev ? { ...prev, attachedPhoto: compressed } : prev));
        setBills((prev) =>
          prev.map((b) =>
            b.id === activeReceipt.id ? { ...b, attachedPhoto: compressed } : b
          )
        );
      } else {
        setBillAttachmentPhoto(compressed);
      }
    } catch (err) {
      console.warn('Unable to attach bill photo:', err);
    } finally {
      setIsProcessingBillPhoto(false);
    }
  };

  const handleRemoveBillPhoto = (target = 'draft') => {
    if (target === 'receipt' && activeReceipt) {
      setActiveReceipt((prev) => (prev ? { ...prev, attachedPhoto: '' } : prev));
      setBills((prev) =>
        prev.map((b) => (b.id === activeReceipt.id ? { ...b, attachedPhoto: '' } : b))
      );
    } else {
      setBillAttachmentPhoto('');
    }
  };

  // Complete & Generate Bill
  const handleCompleteSale = () => {
    completeSaleWithSummary(cartSummary);
  };

  // Quick Entry: Add typed item (if filled) + immediately generate bill
  const handleQuickSubmitAndGenerateBill = () => {
    setQuickItemError('');
    const hasTitle = quickItemTitle.trim().length > 0;
    const hasRate = quickItemRate.trim().length > 0;

    if (hasTitle || hasRate) {
      const result = buildValidatedQuickItem();
      if (result.error) {
        setQuickItemError(result.error);
        return;
      }
      const nextCart = [...cart, result.item];
      const nextSummary = computeCartSummary(nextCart, products, customerType);
      resetQuickItemInputs();
      completeSaleWithSummary(nextSummary);
      return;
    }

    if (cartSummary.items.length > 0) {
      completeSaleWithSummary(cartSummary);
      return;
    }

    setQuickItemError('Please enter an item title and rate to generate a bill.');
  };

  const handlePrintReceipt = () => {
    if (!activeReceipt) return;
    const printWin = window.open('', '_blank', 'width=920,height=980');
    if (!printWin) {
      window.print();
      return;
    }

    const resolvedLogoUrl = new URL(stsCircularLogo, window.location.origin).href;
    const receiptItems = Array.isArray(activeReceipt.items) ? activeReceipt.items : [];
    const emptyRowCount = Math.max(0, 7 - receiptItems.length);

    const populatedRowsHtml = receiptItems
      .map(
        (item, idx) => `
        <tr>
          <td class="c-center">${idx + 1}</td>
          <td class="c-desc">${escapeHtml(item.title)}</td>
          <td class="c-center">${escapeHtml(item.qty)}</td>
          <td class="c-right">${escapeHtml(formatInvoiceCurrency(item.appliedUnitPrice))}</td>
          <td class="c-right c-bold">${escapeHtml(formatInvoiceCurrency(item.lineTotal))}</td>
        </tr>`
      )
      .join('');

    const paddedRowsHtml = Array.from({ length: emptyRowCount })
      .map(
        () => `
        <tr class="empty-row">
          <td>&nbsp;</td>
          <td>&nbsp;</td>
          <td>&nbsp;</td>
          <td>&nbsp;</td>
          <td>&nbsp;</td>
        </tr>`
      )
      .join('');

    const customerDisplay = `${activeReceipt.customerName || 'Walk-in Customer'} (${
      activeReceipt.customerType === 'favourite' ? 'Favourite VIP' : 'Regular'
    })`;

    const amountInWords = numberToIndianRupeesWords(activeReceipt.grandTotal);
    const discountText =
      Number(activeReceipt.discountSaved) > 0
        ? `-${formatInvoiceCurrency(activeReceipt.discountSaved)}`
        : '₹0';

    const photoSectionHtml = activeReceipt.attachedPhoto
      ? `
        <div class="photo-frame">
          <div class="section-label">ATTACHED PHOTO / PROOF</div>
          <div class="photo-box">
            <img src="${escapeHtml(activeReceipt.attachedPhoto)}" alt="Attached Bill Proof" />
          </div>
        </div>`
      : '';

    const bankBranchText = paymentDetails.bankBranch || '____________________';
    const accNoText = paymentDetails.accountNumber || '____________________';
    const ifscText = paymentDetails.ifsc || '____________________';
    const upiText = paymentDetails.upiId || '____________________';

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(activeReceipt.invoiceId)} - ${escapeHtml(STS_COMPANY_INFO.legalName)}</title>
          <style>
            @page { size: A4 portrait; margin: 8mm; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              color: #0f172a;
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
              font-size: 11.5px;
              line-height: 1.4;
            }
            .sheet {
              width: 100%;
              max-width: 794px;
              margin: 0 auto;
              border: 1.5px solid #000000;
              background: #ffffff;
              display: flex;
              flex-direction: column;
            }
            .sheet-body {
              padding: 18px 22px 14px;
            }
            .header {
              display: flex;
              align-items: flex-start;
              justify-content: space-between;
              gap: 18px;
              margin-bottom: 12px;
            }
            .logo-wrap {
              width: 82px;
              height: 82px;
              border-radius: 9999px;
              overflow: hidden;
              border: 2px solid #b48b2e;
              flex-shrink: 0;
              background: #ffffff;
            }
            .logo-wrap img {
              width: 100%;
              height: 100%;
              object-fit: cover;
              display: block;
            }
            .header-right {
              flex: 1;
              text-align: right;
            }
            .bill-title {
              font-size: 28px;
              font-weight: 900;
              letter-spacing: 0.14em;
              color: #000000;
              line-height: 1;
              padding-bottom: 6px;
              border-bottom: 2.5px solid #000000;
              margin-bottom: 8px;
            }
            .company-name {
              font-size: 14px;
              font-weight: 800;
              color: #000000;
              letter-spacing: 0.03em;
            }
            .company-meta {
              font-size: 10.5px;
              color: #334155;
              margin-top: 2px;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: 1fr 1fr 1.3fr;
              gap: 10px;
              background: #f4f8f6;
              border: 1px solid #cbd5e1;
              border-left: 4px solid #000000;
              padding: 8px 12px;
              margin-bottom: 12px;
            }
            .meta-label {
              font-size: 9px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              color: #000000;
            }
            .meta-value {
              font-size: 11px;
              font-weight: 700;
              color: #0f172a;
              margin-top: 2px;
            }
            .meta-sub {
              font-size: 10px;
              color: #475569;
            }
            table.items-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 12px;
            }
            table.items-table thead th {
              background: #000000;
              color: #ffffff;
              font-size: 10.5px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.04em;
              padding: 7px 8px;
              border: 1px solid #000000;
            }
            table.items-table tbody td {
              padding: 6.5px 8px;
              border: 1px solid #cbd5e1;
              font-size: 11px;
              color: #0f172a;
              height: 25px;
            }
            table.items-table tbody tr:nth-child(even) td {
              background: #fafdfb;
            }
            .c-center { text-align: center; }
            .c-right { text-align: right; font-variant-numeric: tabular-nums; }
            .c-desc { font-weight: 600; }
            .c-bold { font-weight: 800; }
            .summary-row {
              display: grid;
              grid-template-columns: 1.35fr 1fr;
              gap: 14px;
              align-items: start;
              margin-bottom: 12px;
            }
            .words-box {
              border: 1px solid #cbd5e1;
              background: #f8fafc;
              padding: 8px 10px;
              min-height: 76px;
            }
            .section-label {
              font-size: 9.5px;
              font-weight: 800;
              text-transform: uppercase;
              letter-spacing: 0.06em;
              color: #000000;
              margin-bottom: 4px;
            }
            .words-text {
              font-size: 11.5px;
              font-weight: 700;
              color: #0f172a;
            }
            .totals-box {
              border: 1px solid #cbd5e1;
            }
            .total-line {
              display: flex;
              justify-content: space-between;
              padding: 5px 10px;
              border-bottom: 1px solid #e2e8f0;
              font-size: 11px;
            }
            .total-line span:last-child {
              font-weight: 700;
              font-variant-numeric: tabular-nums;
            }
            .grand-total-bar {
              display: flex;
              justify-content: space-between;
              align-items: center;
              background: #000000;
              color: #ffffff;
              padding: 7px 10px;
              font-size: 13px;
              font-weight: 900;
              font-variant-numeric: tabular-nums;
            }
            .photo-frame {
              border: 1px solid #cbd5e1;
              background: #f8fafc;
              padding: 7px 10px;
              margin-bottom: 12px;
            }
            .photo-box {
              text-align: center;
              padding-top: 2px;
            }
            .photo-box img {
              max-height: 110px;
              max-width: 100%;
              object-fit: contain;
              border: 1px solid #cbd5e1;
              border-radius: 4px;
            }
            .bottom-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 14px;
              margin-bottom: 14px;
            }
            .info-card {
              border: 1px solid #cbd5e1;
              padding: 8px 10px;
              font-size: 10.5px;
            }
            .info-card p {
              margin: 2px 0;
              color: #334155;
            }
            .info-card strong {
              color: #0f172a;
            }
            .signatory-row {
              display: flex;
              justify-content: flex-end;
              margin-top: 6px;
            }
            .signatory-box {
              text-align: right;
              min-width: 220px;
            }
            .signatory-for {
              font-size: 11px;
              font-weight: 800;
              color: #000000;
            }
            .signatory-space {
              height: 36px;
              border-bottom: 1px dashed #94a3b8;
              margin: 4px 0;
            }
            .signatory-label {
              font-size: 10px;
              font-weight: 700;
              color: #334155;
            }
            .footer-strip {
              background: #000000;
              color: #ffffff;
              text-align: center;
              font-size: 10px;
              font-weight: 600;
              letter-spacing: 0.03em;
              padding: 7px 12px;
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="sheet-body">
              <div class="header">
                <div class="logo-wrap">
                  <img src="${escapeHtml(resolvedLogoUrl)}" alt="STS FINTECH Logo" />
                </div>
                <div class="header-right">
                  <div class="bill-title">BILL</div>
                  <div class="company-name">${escapeHtml(STS_COMPANY_INFO.legalName)}</div>
                  <div class="company-meta">${escapeHtml(STS_COMPANY_INFO.addressLine1)}</div>
                  <div class="company-meta">${escapeHtml(STS_COMPANY_INFO.addressLine2)}</div>
                  <div class="company-meta"><strong>CIN:</strong> ${escapeHtml(STS_COMPANY_INFO.cin)}</div>
                  <div class="company-meta">Phone: ${escapeHtml(STS_COMPANY_INFO.phone)} | Email: ${escapeHtml(STS_COMPANY_INFO.email)}</div>
                </div>
              </div>

              <div class="meta-grid">
                <div>
                  <div class="meta-label">Invoice No.</div>
                  <div class="meta-value">${escapeHtml(activeReceipt.invoiceId)}</div>
                </div>
                <div>
                  <div class="meta-label">Date &amp; Time</div>
                  <div class="meta-value">${escapeHtml(formatDateTime(activeReceipt.createdAt))}</div>
                </div>
                <div>
                  <div class="meta-label">Customer Name / Phone</div>
                  <div class="meta-value">${escapeHtml(customerDisplay)}</div>
                  ${activeReceipt.customerPhone ? `<div class="meta-sub">${escapeHtml(activeReceipt.customerPhone)}</div>` : ''}
                </div>
              </div>

              <table class="items-table">
                <thead>
                  <tr>
                    <th style="width:7%;">S.No</th>
                    <th style="width:45%;text-align:left;">Description</th>
                    <th style="width:11%;">Qty</th>
                    <th style="width:17%;text-align:right;">Rate (₹)</th>
                    <th style="width:20%;text-align:right;">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  ${populatedRowsHtml}
                  ${paddedRowsHtml}
                </tbody>
              </table>

              <div class="summary-row">
                <div class="words-box">
                  <div class="section-label">Amount in words</div>
                  <div class="words-text">${escapeHtml(amountInWords)}</div>
                </div>
                <div class="totals-box">
                  <div class="total-line">
                    <span>Sub-total</span>
                    <span>${escapeHtml(formatInvoiceCurrency(activeReceipt.subtotal))}</span>
                  </div>
                  <div class="total-line">
                    <span>Discount</span>
                    <span>${escapeHtml(discountText)}</span>
                  </div>
                  <div class="total-line">
                    <span>Tax (if applicable)</span>
                    <span>NIL</span>
                  </div>
                  <div class="grand-total-bar">
                    <span>TOTAL (₹)</span>
                    <span>${escapeHtml(formatInvoiceCurrency(activeReceipt.grandTotal))}</span>
                  </div>
                </div>
              </div>

              ${photoSectionHtml}

              <div class="bottom-grid">
                <div class="info-card">
                  <div class="section-label">PAYMENT DETAILS</div>
                  <p><strong>Account name:</strong> ${escapeHtml(paymentDetails.accountName || STS_COMPANY_INFO.legalName)}</p>
                  <p><strong>Bank / Branch:</strong> ${escapeHtml(bankBranchText)}</p>
                  <p><strong>Account no.:</strong> ${escapeHtml(accNoText)}</p>
                  <p><strong>IFSC:</strong> ${escapeHtml(ifscText)}</p>
                  <p><strong>UPI ID:</strong> ${escapeHtml(upiText)}</p>
                </div>
                <div class="info-card">
                  <div class="section-label">TERMS &amp; NOTES</div>
                  <p>1. All amounts are in INR unless stated otherwise.</p>
                  <p>2. Goods once sold are subject to standard store verification &amp; billing terms.</p>
                  <p>3. Thank you for doing business with STS FINTECH PRIVATE LIMITED.</p>
                </div>
              </div>

              <div class="signatory-row">
                <div class="signatory-box">
                  <div class="signatory-for">For ${escapeHtml(STS_COMPANY_INFO.legalName)}</div>
                  <div class="signatory-space"></div>
                  <div class="signatory-label">Authorised Signatory</div>
                </div>
              </div>
            </div>
            <div class="footer-strip">
              ${escapeHtml(STS_COMPANY_INFO.legalName)} | CIN: ${escapeHtml(STS_COMPANY_INFO.cin)} | ${escapeHtml(STS_COMPANY_INFO.footerAddress)}
            </div>
          </div>
          <script>
            (function() {
              function triggerPrint() {
                setTimeout(function() {
                  window.focus();
                  window.print();
                }, 150);
              }
              var imgs = Array.prototype.slice.call(document.images || []);
              if (imgs.length === 0) {
                window.onload = triggerPrint;
                return;
              }
              var remaining = imgs.length;
              function done() {
                remaining -= 1;
                if (remaining <= 0) triggerPrint();
              }
              imgs.forEach(function(img) {
                if (img.complete) {
                  done();
                } else {
                  img.addEventListener('load', done);
                  img.addEventListener('error', done);
                }
              });
            })();
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  if (!isBillSystemOpen) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center py-10 px-4 animate-fadeIn">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setIsBillSystemOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setIsBillSystemOpen(true);
            }
          }}
          className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1f1f1f] p-7 sm:p-9 shadow-sm hover:shadow-md hover:border-[#FDE047] dark:hover:border-[#FDE047]/60 transition-all cursor-pointer text-center space-y-5"
        >
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] flex items-center justify-center shadow-xs">
            <Receipt className="w-7 h-7 stroke-[2.2]" />
          </div>

          <div className="space-y-2">
            <div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                BILLING &amp; POS SYSTEM
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Bill System Management
            </h1>
            <p className="text-sm text-slate-600 dark:text-[#A3A3A3] max-w-md mx-auto leading-relaxed">
              Manage live POS billing, instant customer rates, printable GST/retail invoices, and product inventory.
            </p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsBillSystemOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-sm font-bold shadow-xs transition active:scale-95 cursor-pointer"
            >
              <span>Open Bill System Management →</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Page Header */}
      <div className="rounded-3xl bg-[#1f1f1f] border border-white/10 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#a66bff]/15 border border-[#a66bff]/30 text-[#a66bff] flex items-center justify-center shrink-0 shadow-xs">
            <Receipt className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                {t('bill_system_management', 'Bill System Management')}
              </h1>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                BILLING &amp; POS SYSTEM
              </span>
            </div>
            <p className="text-xs text-[#A3A3A3] mt-1">
              {t(
                'business_plan_subtitle',
                'Manage live POS billing, quick item entry, customer pricing, invoices & product inventory'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsBillSystemOpen(false)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#242424] hover:bg-white/10 text-[#A3A3A3] hover:text-white border border-white/10 text-xs font-bold transition cursor-pointer"
          >
            <span>← Back</span>
          </button>

          <button
            type="button"
            onClick={openAddProductModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t('bp_add_product', 'Add Product')}</span>
          </button>
        </div>
      </div>

      {/* Top KPI Summary Row (4 Equal-Height Cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {/* KPI 1: TOTAL PRODUCTS */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
              {t('bp_total_products', 'TOTAL PRODUCTS')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#242424] text-[#FEF08A] flex items-center justify-center border border-white/10">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-white tabular-nums">
              {kpiStats.totalProducts}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
            {kpiStats.lowStockCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                <AlertTriangle className="w-3 h-3" />
                {kpiStats.lowStockCount} Low Stock (≤5)
              </span>
            ) : (
              <span className="font-semibold text-[#FEF08A]">
                ✓ All stock healthy
              </span>
            )}
            <span className="text-[#737373] font-medium">
              {kpiStats.outOfStockCount} out
            </span>
          </div>
        </div>

        {/* KPI 2: INVENTORY VALUE (BUY COST) */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
              {t('bp_inventory_value', 'INVENTORY VALUE (BUY COST)')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#242424] text-[#a66bff] flex items-center justify-center border border-white/10">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-white tabular-nums">
              {formatINR(kpiStats.inventoryBuyCost)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
            <span>Buying rate × stock</span>
            <span className="font-semibold text-[#a66bff]">Live Valuation</span>
          </div>
        </div>

        {/* KPI 3: TODAY'S BILLING REVENUE */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
              {t('bp_todays_revenue', "TODAY'S BILLING REVENUE")}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#242424] text-[#FEF08A] flex items-center justify-center border border-white/10">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-white tabular-nums">
              {formatINR(kpiStats.todaysRevenue)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
            <span>{kpiStats.todaysBillsCount} bill(s) today</span>
            <span className="font-semibold text-[#FEF08A]">POS Sales</span>
          </div>
        </div>

        {/* KPI 4: NET PROFIT EARNED */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-[#1f1f1f] border border-white/10 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
              {t('bp_net_profit', 'NET PROFIT EARNED')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#242424] text-[#FEF08A] flex items-center justify-center border border-white/10">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-[#FEF08A] tabular-nums">
              {formatINR(kpiStats.totalNetProfit)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
            <span>Across {kpiStats.totalBillsCount} completed bill(s)</span>
            <span className="font-semibold text-[#a66bff]">Net Margin</span>
          </div>
        </div>
      </section>

      {/* Primary Workspace: Bill System Management (Live POS Billing + Generated Bills / Invoice History) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Interactive POS Billing & Favourite Customer Toggle */}
        <section className="lg:col-span-5 rounded-3xl bg-[#1f1f1f] border border-white/10 p-5 sm:p-6 shadow-xs space-y-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  Live POS Billing
                </h2>
                <p className="text-[11px] text-[#A3A3A3]">
                  Instant rate switching & stock deduction
                </p>
              </div>
            </div>

            {cartSummary.items.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Prominent Customer Type Pill Toggle */}
          <div className="p-1 rounded-2xl bg-[#242424] border border-white/10 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setCustomerType('regular')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                customerType === 'regular'
                  ? 'bg-[#FEF08A] text-[#1E293B] border border-[#FDE047] shadow-sm'
                  : 'text-[#A3A3A3] hover:text-white hover:bg-white/5'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{t('bp_regular_customer', 'Regular Customer')}</span>
            </button>

            <button
              type="button"
              onClick={() => setCustomerType('favourite')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                customerType === 'favourite'
                  ? 'bg-[#a66bff] text-white shadow-sm'
                  : 'text-[#A3A3A3] hover:text-white hover:bg-white/5'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-[#FEF08A] text-[#FEF08A]" />
              <span>⭐ {t('bp_favourite_customer', 'Favourite Customer')}</span>
            </button>
          </div>

          {/* Favourite Customer Applied Banner */}
          {customerType === 'favourite' && (
            <div className="rounded-xl bg-[#a66bff]/15 border border-[#a66bff]/30 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#a66bff] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FEF08A] shrink-0" />
                <span>
                  Favourite Customer Price Applied (Saved{' '}
                  {formatINR(cartSummary.discountSaved)})
                </span>
              </span>
            </div>
          )}

          {billingFeedback && (
            <div className="rounded-xl bg-[#FEF08A]/15 border border-[#FDE047]/30 px-3 py-2 text-xs font-semibold text-[#FEF08A] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{billingFeedback}</span>
              </span>
              <button
                type="button"
                onClick={() => setBillingFeedback(null)}
                className="text-[#FEF08A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Optional Customer Name & Phone + Saved Favourite Quick-Pick */}
          <div className="space-y-2.5 rounded-2xl bg-[#242424] border border-white/10 p-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-[#737373] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name (Optional)"
                  className="w-full bg-[#171717] border border-white/10 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-[#737373] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="w-full bg-[#171717] border border-white/10 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                />
              </div>
            </div>

            {customerName.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveCurrentAsFavouriteCustomer}
                  className="text-[11px] font-bold text-[#FEF08A] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Star className="w-3 h-3 text-[#FEF08A]" />
                  <span>Save to Favourite Customers</span>
                </button>
              </div>
            )}

            {/* Quick-Pick Saved Favourite Customers */}
            {favouriteCustomers.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3]">
                  Quick-Pick Favourite Customers:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {favouriteCustomers.map((fav) => {
                    const isSelected =
                      customerType === 'favourite' &&
                      customerName.trim().toLowerCase() === fav.name.toLowerCase();
                    return (
                      <button
                        key={fav.id}
                        type="button"
                        onClick={() => handleSelectFavouriteCustomer(fav)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border flex items-center gap-1 transition cursor-pointer ${
                          isSelected
                            ? 'bg-[#a66bff] text-white border-[#a66bff]'
                            : 'bg-[#171717] text-[#A3A3A3] border-white/10 hover:border-[#a66bff]/50 hover:text-white'
                        }`}
                      >
                        <Star className="w-2.5 h-2.5 fill-[#FEF08A] text-[#FEF08A]" />
                        <span>{fav.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Quick Custom Item Entry Box */}
          <form
            onSubmit={handleQuickAddItem}
            className="bg-[#242424] border border-white/10 rounded-xl p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FEF08A]">
                Quick Item Entry
              </span>
              <span className="text-[10px] font-semibold text-[#A3A3A3]">
                Direct POS Item
              </span>
            </div>

            {quickItemError && (
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300">
                {quickItemError}
              </div>
            )}

            {/* Input 1: Title */}
            <div>
              <label className="block text-[10px] font-bold text-[#A3A3A3] mb-1">
                Title
              </label>
              <input
                type="text"
                required
                value={quickItemTitle}
                onChange={(e) => {
                  setQuickItemTitle(e.target.value);
                  if (quickItemError) setQuickItemError('');
                }}
                placeholder="Enter item title (e.g., Chicken Rice)"
                className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
              />
            </div>

            {/* Inputs 2 & 3: Rate & Qty / Stock */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-[#A3A3A3] mb-1">
                  Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  required
                  value={quickItemRate}
                  onChange={(e) => {
                    setQuickItemRate(e.target.value);
                    if (quickItemError) setQuickItemError('');
                  }}
                  placeholder="Rate ₹"
                  className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff] tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#A3A3A3] mb-1">
                  Qty / Stock
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={quickItemQty}
                  onChange={(e) => {
                    setQuickItemQty(e.target.value);
                    if (quickItemError) setQuickItemError('');
                  }}
                  placeholder="Qty"
                  className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff] tabular-nums"
                />
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="submit"
                className="py-2 px-3 rounded-xl bg-[#171717] hover:bg-white/10 text-[#a66bff] border border-[#a66bff]/40 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>+ Add Item</span>
              </button>

              <button
                type="button"
                disabled={
                  cartSummary.items.length === 0 &&
                  (!quickItemTitle.trim() || quickItemRate.trim() === '')
                }
                onClick={handleQuickSubmitAndGenerateBill}
                className="py-2 px-3 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Submit &amp; Generate Bill</span>
              </button>
            </div>
          </form>

          {/* Live Bill Line Items Table */}
          <div className="rounded-2xl border border-white/10 overflow-hidden">
            {cartSummary.items.length === 0 ? (
              <div className="p-6 text-center bg-[#242424] space-y-1.5">
                <ShoppingCart className="w-6 h-6 text-[#737373] mx-auto" />
                <p className="text-xs font-bold text-white">
                  Your bill cart is empty
                </p>
                <p className="text-[11px] text-[#A3A3A3]">
                  Use Quick Item Entry above or click &quot;+ Add to Bill&quot; on any product card below to start billing.
                </p>
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-white/10">
                <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-[#242424] text-[10px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
                  <div className="col-span-5">Item</div>
                  <div className="col-span-2 text-right">Rate</div>
                  <div className="col-span-3 text-center">Qty</div>
                  <div className="col-span-2 text-right">Total</div>
                </div>
                {cartSummary.items.map((item) => {
                  const hasFavDiscount =
                    !item.isCustom &&
                    customerType === 'favourite' &&
                    item.favouriteRate < item.sellingRate;
                  return (
                    <div
                      key={item.productId}
                      className="grid grid-cols-12 gap-2 px-3 py-2.5 items-center text-xs bg-[#1f1f1f]"
                    >
                      <div className="col-span-5 min-w-0">
                        <p className="font-bold text-white truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRemoveFromCart(item.productId)}
                            className="text-[10px] text-rose-400 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                          {item.isCustom && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#a66bff]/20 text-[#a66bff]">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-2 text-right tabular-nums">
                        <span
                          className={`font-bold block ${
                            !item.isCustom && customerType === 'favourite'
                              ? 'text-[#a66bff]'
                              : 'text-white'
                          }`}
                        >
                          ₹{item.appliedUnitPrice}
                        </span>
                        {hasFavDiscount && (
                          <span className="text-[10px] line-through text-[#737373]">
                            ₹{item.sellingRate}
                          </span>
                        )}
                      </div>

                      <div className="col-span-3 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.productId, -1)}
                          className="w-6 h-6 rounded-lg bg-[#242424] hover:bg-white/10 text-white border border-white/10 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-bold text-white tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={!item.isCustom && item.qty >= item.stock}
                          onClick={() => handleUpdateCartQty(item.productId, 1)}
                          className="w-6 h-6 rounded-lg bg-[#242424] hover:bg-white/10 text-white border border-white/10 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="col-span-2 text-right font-extrabold text-white tabular-nums">
                        ₹{item.lineTotal.toLocaleString('en-IN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bill Summary & Complete Sale */}
          <div className="rounded-2xl bg-[#242424] border border-white/10 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#A3A3A3]">
              <span>Subtotal</span>
              <span className="font-bold tabular-nums text-white">{formatINR(cartSummary.subtotal)}</span>
            </div>

            {customerType === 'favourite' && (
              <div className="flex items-center justify-between text-xs text-[#a66bff] font-semibold">
                <span>Favourite Discount Saved</span>
                <span className="tabular-nums">-{formatINR(cartSummary.discountSaved)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-white/10 flex items-center justify-between">
              <span className="text-sm font-extrabold text-white">
                Grand Total (₹)
              </span>
              <span className="text-xl font-black text-[#FEF08A] tabular-nums">
                {formatINR(cartSummary.grandTotal)}
              </span>
            </div>

            {/* Optional Photo Attachment Before Billing */}
            <div className="rounded-xl bg-[#1f1f1f] border border-white/10 p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#242424] hover:bg-white/10 border border-white/10 text-[11px] font-bold text-[#a66bff] cursor-pointer transition">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isProcessingBillPhoto
                      ? 'Attaching...'
                      : billAttachmentPhoto
                        ? 'Change Attached Photo'
                        : 'Attach Photo to Bill (Optional)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleBillPhotoUpload(e, 'draft')}
                    className="hidden"
                  />
                </label>
                {billAttachmentPhoto && (
                  <button
                    type="button"
                    onClick={() => handleRemoveBillPhoto('draft')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {billAttachmentPhoto && (
                <div className="flex items-center gap-2.5 pt-0.5">
                  <img
                    src={billAttachmentPhoto}
                    alt="Draft bill attachment"
                    className="w-12 h-12 rounded-lg object-cover border border-white/15 bg-white shrink-0"
                  />
                  <span className="text-[11px] text-[#A3A3A3]">
                    Photo attached — will appear inside the printed STS invoice.
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={cartSummary.items.length === 0}
              onClick={handleCompleteSale}
              className="w-full mt-1 py-3 px-4 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs sm:text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('bp_complete_bill', 'Complete & Generate Bill')}</span>
            </button>
          </div>
        </section>

        {/* RIGHT PANEL: Recent Bills / Sales History */}
        <section className="lg:col-span-7 rounded-3xl bg-[#1f1f1f] border border-white/10 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">
                  {t('bp_recent_bills', 'Recent Bills & Sales History')}
                </h2>
                <p className="text-xs text-[#A3A3A3]">
                  Completed POS invoices with customer rate type, profit, and printable receipts
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-[#FEF08A]">
              {bills.length} Invoice(s)
            </span>
          </div>

          {bills.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#242424] border border-dashed border-white/15 text-center text-xs text-[#A3A3A3]">
              No bills generated yet. Add items to the Live POS Billing cart and click &quot;Complete &amp; Generate Bill&quot;.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[#A3A3A3]">
                    <th className="py-2.5 px-3">Invoice</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Items</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                    <th className="py-2.5 px-3 text-right">Profit</th>
                    <th className="py-2.5 px-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {bills.map((bill) => (
                    <tr
                      key={bill.id}
                      className="hover:bg-[#242424] transition"
                    >
                      <td className="py-3 px-3">
                        <span className="font-extrabold text-white">
                          {bill.invoiceId}
                        </span>
                        <span className="block text-[10px] text-[#737373]">
                          {formatDateTime(bill.createdAt)}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-white">
                          {bill.customerName}
                        </span>
                        {bill.customerPhone && (
                          <span className="block text-[10px] text-[#737373]">
                            {bill.customerPhone}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {bill.customerType === 'favourite' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                            ⭐ Favourite
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#242424] text-[#A3A3A3] border border-white/10">
                            Regular
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#A3A3A3]">
                        {Array.isArray(bill.items)
                          ? bill.items.reduce((s, i) => s + (i.qty || 0), 0)
                          : 0}{' '}
                        unit(s)
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-white tabular-nums">
                        {formatINR(bill.grandTotal)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[#FEF08A] tabular-nums">
                        +{formatINR(bill.profitEarned)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(bill)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#242424] hover:bg-white/10 text-[#FEF08A] font-bold border border-white/10 cursor-pointer transition"
                        >
                          <Receipt className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Secondary Section Below: Product Creation & Inventory Management */}
      <section className="rounded-3xl bg-[#1f1f1f] border border-white/10 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-base font-extrabold text-white">
              Product Inventory Catalog
            </h2>
            <p className="text-xs text-[#A3A3A3]">
              Add items, manage stock, and tap + Add to Bill for instant checkout
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-[#242424] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40"
            />
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {availableCategories.map((cat) => {
            const isActive = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                  isActive
                    ? 'bg-[#FEF08A] text-[#1E293B] border-[#FDE047] font-bold shadow-xs'
                    : 'bg-[#242424] hover:bg-white/10 text-[#A3A3A3] hover:text-white border-white/10'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Product Cards Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-2xl bg-[#242424] border border-dashed border-white/15 p-8 text-center space-y-3">
            <Package className="w-8 h-8 text-[#FEF08A] mx-auto" />
            <div>
              <p className="text-sm font-bold text-white">
                No products found
              </p>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                Try clearing your filters or add a new product to inventory.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProducts.map((product) => {
              const stockCount = Math.max(0, Math.floor(Number(product.stock) || 0));
              const isOutOfStock = stockCount === 0;
              const isLowStock = stockCount > 0 && stockCount <= 5;
              const inCartItem = cart.find((c) => c.productId === product.id);
              const qtyInCart = inCartItem ? inCartItem.qty : 0;
              const reachedMaxStock = qtyInCart >= stockCount;
              const fallbackImg = buildProductPlaceholderImage(product.title, product.category);

              return (
                <div
                  key={product.id}
                  className="rounded-2xl bg-[#242424] border border-white/10 overflow-hidden flex flex-col justify-between hover:border-[#a66bff]/50 transition shadow-xs"
                >
                  <div>
                    {/* Product Photo (clean, unobstructed) */}
                    <div className="h-32 w-full bg-[#171717] overflow-hidden">
                      <img
                        src={product.image || fallbackImg}
                        alt={product.title}
                        onError={(e) => {
                          if (e.currentTarget.dataset.fallbackApplied) return;
                          e.currentTarget.dataset.fallbackApplied = 'true';
                          e.currentTarget.src = fallbackImg;
                        }}
                        className="h-32 w-full object-cover"
                      />
                    </div>

                    {/* Product Details */}
                    <div className="p-3.5 space-y-2.5">
                      {/* Non-overlapping Category Pill & Edit/Delete Actions Row */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#171717] text-[#a66bff] border border-[#a66bff]/30 truncate">
                          {product.category || 'General'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(product)}
                            title="Edit Product"
                            className="p-1.5 rounded-lg bg-[#171717] text-[#A3A3A3] hover:text-[#FEF08A] border border-white/10 cursor-pointer transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProductPendingDelete(product)}
                            title="Delete Product"
                            className="p-1.5 rounded-lg bg-[#171717] text-[#A3A3A3] hover:text-rose-400 border border-white/10 cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-white leading-snug line-clamp-2">
                          {product.title}
                        </h3>
                        {isOutOfStock ? (
                          <span className="shrink-0 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            Out of Stock
                          </span>
                        ) : (
                          <span
                            className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              isLowStock
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-[#FEF08A]/15 text-[#FEF08A] border-[#FDE047]/30'
                            }`}
                          >
                            Available Stock: {stockCount}
                          </span>
                        )}
                      </div>

                      {/* Rate Breakdown */}
                      <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-1">
                        <div className="rounded-lg bg-[#171717] border border-white/10 px-2 py-1.5">
                          <span className="block text-[9px] uppercase font-bold text-[#737373]">
                            Buy
                          </span>
                          <span className="font-bold text-[#A3A3A3] tabular-nums">
                            ₹{Number(product.buyingRate || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="rounded-lg bg-[#171717] border border-white/10 px-2 py-1.5">
                          <span className="block text-[9px] uppercase font-bold text-[#737373]">
                            Sell
                          </span>
                          <span className="font-bold text-white tabular-nums">
                            ₹{Number(product.sellingRate || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="rounded-lg bg-[#a66bff]/15 border border-[#a66bff]/30 px-2 py-1.5">
                          <span className="block text-[9px] uppercase font-extrabold text-[#FEF08A]">
                            Fav Price
                          </span>
                          <span className="font-extrabold text-[#a66bff] tabular-nums">
                            ₹
                            {Number(
                              product.favouriteRate ?? product.sellingRate ?? 0
                            ).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Add to Bill Action */}
                  <div className="px-3.5 pb-3.5">
                    <button
                      type="button"
                      disabled={isOutOfStock || reachedMaxStock}
                      onClick={() => handleAddToBill(product)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        isOutOfStock
                          ? 'bg-[#171717] text-[#737373] border border-white/10 cursor-not-allowed'
                          : reachedMaxStock
                          ? 'bg-[#FEF08A]/15 text-[#FEF08A] cursor-not-allowed border border-[#FDE047]/30'
                          : 'bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] shadow-xs cursor-pointer active:scale-98'
                      }`}
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>
                        {isOutOfStock
                          ? 'Out of Stock'
                          : reachedMaxStock
                          ? `In Bill (${qtyInCart} Max)`
                          : qtyInCart > 0
                          ? `+ Add to Bill (${qtyInCart} in cart)`
                          : '+ Add to Bill'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal: Add / Edit Product */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn">
          <div className="bg-[#1f1f1f] border border-white/10 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h3 className="text-lg font-black text-white">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h3>
                <p className="text-xs text-[#A3A3A3]">
                  Configure product photo, stock, buying rate, selling rate &amp; VIP rate
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-xl text-[#A3A3A3] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              {/* Product Photo Upload + URL Fallback */}
              <div className="rounded-2xl bg-[#242424] border border-white/10 p-3.5 space-y-2.5">
                <label className="block text-xs font-bold text-[#A3A3A3]">
                  Product Photo
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#171717] border border-white/10 flex items-center justify-center shrink-0">
                    {formImage || formImageUrl ? (
                      <img
                        src={formImage || formImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-[#737373]" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171717] hover:bg-white/10 border border-white/10 text-xs font-bold text-[#a66bff] cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isProcessingImage ? 'Compressing...' : 'Upload Photo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileChange}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="url"
                      value={formImageUrl}
                      onChange={(e) => {
                        setFormImageUrl(e.target.value);
                        setFormImage(e.target.value);
                      }}
                      placeholder="Or paste optional image URL..."
                      className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                    />
                  </div>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-[#A3A3A3] mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Wireless Optical Mouse"
                  className="w-full bg-[#171717] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                />
              </div>

              {/* Category & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__custom__">+ Custom Category</option>
                  </select>
                  {formCategory === '__custom__' && (
                    <input
                      type="text"
                      value={formCustomCategory}
                      onChange={(e) => setFormCustomCategory(e.target.value)}
                      placeholder="Enter category name"
                      className="mt-1.5 w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full bg-[#171717] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                  />
                </div>
              </div>

              {/* Rates Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] mb-1">
                    Buying Rate (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formBuyingRate}
                    onChange={(e) => setFormBuyingRate(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#A3A3A3] mb-1">
                    Selling Rate (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formSellingRate}
                    onChange={(e) => setFormSellingRate(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-[#171717] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#a66bff] mb-1">
                    Favourite Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formFavouriteRate}
                    onChange={(e) => setFormFavouriteRate(e.target.value)}
                    placeholder="Defaults to Sell"
                    className="w-full bg-[#a66bff]/10 border border-[#a66bff]/35 rounded-xl px-3 py-2 text-xs text-white placeholder-[#A3A3A3] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/50"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-white/10 text-white text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs font-bold shadow-sm cursor-pointer"
                >
                  {editingProductId ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Official STS FINTECH PRIVATE LIMITED A4 Invoice Preview & Print */}
      {activeReceipt &&
        createPortal(
          <div className="sts-invoice-modal-backdrop fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-xs animate-fadeIn overflow-y-auto">
            <div className="sts-invoice-modal-shell bg-[#1f1f1f] border border-white/10 rounded-3xl shadow-2xl w-full max-w-[850px] max-h-[94vh] overflow-y-auto p-3 sm:p-5 space-y-4 my-auto">
              {/* Top Action Toolbar (Hidden in Print) */}
              <div className="sts-invoice-no-print space-y-3 pb-3 border-b border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#14452F] text-[#FEF08A] border border-[#b48b2e]/40 flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-black text-white">
                        Official Invoice {activeReceipt.invoiceId}
                      </h3>
                      <p className="text-[11px] text-[#A3A3A3] flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{formatDateTime(activeReceipt.createdAt)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 border border-white/10 text-xs font-bold text-[#a66bff] cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {isProcessingBillPhoto
                          ? 'Uploading...'
                          : activeReceipt.attachedPhoto
                            ? 'Change Photo'
                            : 'Attach Photo to Bill (Optional)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleBillPhotoUpload(e, 'receipt')}
                        className="hidden"
                      />
                    </label>

                    {activeReceipt.attachedPhoto && (
                      <button
                        type="button"
                        onClick={() => handleRemoveBillPhoto('receipt')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove Photo</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowPaymentEditor((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#242424] hover:bg-white/10 border border-white/10 text-white text-xs font-bold cursor-pointer transition"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#FEF08A]" />
                      <span>{showPaymentEditor ? 'Hide Bank / UPI' : 'Edit Bank / UPI'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintReceipt}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] text-[#1E293B] border border-[#FDE047] text-xs font-bold shadow-xs cursor-pointer transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print / Save PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowPaymentEditor(false);
                        setActiveReceipt(null);
                      }}
                      className="p-1.5 rounded-xl bg-[#242424] hover:bg-white/10 text-[#A3A3A3] hover:text-white border border-white/10 cursor-pointer transition"
                      title="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Inline Bank / UPI Details Editor (Hidden in Print) */}
                {showPaymentEditor && (
                  <div className="rounded-2xl bg-[#242424] border border-white/10 p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                        Bank / Branch
                      </label>
                      <input
                        type="text"
                        value={paymentDetails.bankBranch}
                        onChange={(e) =>
                          setPaymentDetails((prev) => ({
                            ...prev,
                            bankBranch: e.target.value,
                          }))
                        }
                        placeholder="e.g., HDFC Bank, Arcot"
                        className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                        Account no.
                      </label>
                      <input
                        type="text"
                        value={paymentDetails.accountNumber}
                        onChange={(e) =>
                          setPaymentDetails((prev) => ({
                            ...prev,
                            accountNumber: e.target.value,
                          }))
                        }
                        placeholder="Enter account number"
                        className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                        IFSC Code
                      </label>
                      <input
                        type="text"
                        value={paymentDetails.ifsc}
                        onChange={(e) =>
                          setPaymentDetails((prev) => ({
                            ...prev,
                            ifsc: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="e.g., HDFC0001234"
                        className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1">
                        UPI ID
                      </label>
                      <input
                        type="text"
                        value={paymentDetails.upiId}
                        onChange={(e) =>
                          setPaymentDetails((prev) => ({
                            ...prev,
                            upiId: e.target.value,
                          }))
                        }
                        placeholder="e.g., stsfintech@okicici"
                        className="w-full bg-[#171717] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-[#737373] focus:outline-none focus:ring-1 focus:ring-[#a66bff]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* A4 Printable Corporate Invoice Sheet */}
              <div className="sts-invoice-sheet bg-white text-[#0f172a] w-full max-w-[794px] mx-auto border-[1.5px] border-[#000000] shadow-xl overflow-hidden">
                <div className="p-4 sm:p-6 space-y-3.5">
                  {/* Top Corporate Header */}
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#b48b2e] bg-white shrink-0 shadow-xs">
                      <img
                        src={stsCircularLogo}
                        alt="STS FINTECH PVT LTD Logo"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 w-full sm:text-right">
                      <div className="text-2xl sm:text-3xl font-black tracking-[0.14em] text-[#000000] pb-1.5 border-b-[2.5px] border-[#000000]">
                        BILL
                      </div>
                      <div className="mt-2 space-y-0.5">
                        <p className="text-sm font-extrabold text-[#000000] tracking-wide">
                          {STS_COMPANY_INFO.legalName}
                        </p>
                        <p className="text-[11px] text-[#334155]">
                          {STS_COMPANY_INFO.addressLine1}
                        </p>
                        <p className="text-[11px] text-[#334155]">
                          {STS_COMPANY_INFO.addressLine2}
                        </p>
                        <p className="text-[11px] text-[#334155]">
                          <span className="font-bold text-[#0f172a]">CIN:</span>{' '}
                          {STS_COMPANY_INFO.cin}
                        </p>
                        <p className="text-[11px] text-[#334155]">
                          Phone: {STS_COMPANY_INFO.phone} | Email: {STS_COMPANY_INFO.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Invoice & Customer Metadata Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f4f8f6] border border-[#cbd5e1] border-l-4 border-l-[#000000] px-3 py-2">
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#000000]">
                        Invoice No.
                      </p>
                      <p className="text-xs font-extrabold text-[#0f172a] mt-0.5">
                        {activeReceipt.invoiceId}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#000000]">
                        Date &amp; Time
                      </p>
                      <p className="text-xs font-bold text-[#0f172a] mt-0.5">
                        {formatDateTime(activeReceipt.createdAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-[#000000]">
                        Customer Name / Phone
                      </p>
                      <p className="text-xs font-bold text-[#0f172a] mt-0.5">
                        {activeReceipt.customerName || 'Walk-in Customer'} (
                        {activeReceipt.customerType === 'favourite'
                          ? 'Favourite VIP'
                          : 'Regular'}
                        )
                      </p>
                      {activeReceipt.customerPhone && (
                        <p className="text-[10px] text-[#475569]">
                          {activeReceipt.customerPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Itemized Billing Table (Padded to minimum 7 rows) */}
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#000000] text-white text-[10.5px] font-extrabold uppercase tracking-wider">
                          <th className="py-2 px-2 border border-[#000000] text-center w-[7%]">
                            S.No
                          </th>
                          <th className="py-2 px-2.5 border border-[#000000] text-left w-[45%]">
                            Description
                          </th>
                          <th className="py-2 px-2 border border-[#000000] text-center w-[11%]">
                            Qty
                          </th>
                          <th className="py-2 px-2.5 border border-[#000000] text-right w-[17%]">
                            Rate (₹)
                          </th>
                          <th className="py-2 px-2.5 border border-[#000000] text-right w-[20%]">
                            Amount (₹)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeReceipt.items || []).map((item, idx) => (
                          <tr
                            key={`${item.productId || idx}-${idx}`}
                            className={idx % 2 === 1 ? 'bg-[#fafdfb]' : 'bg-white'}
                          >
                            <td className="py-1.5 px-2 border border-[#cbd5e1] text-center tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="py-1.5 px-2.5 border border-[#cbd5e1] font-semibold text-[#0f172a]">
                              {item.title}
                            </td>
                            <td className="py-1.5 px-2 border border-[#cbd5e1] text-center tabular-nums">
                              {item.qty}
                            </td>
                            <td className="py-1.5 px-2.5 border border-[#cbd5e1] text-right tabular-nums">
                              {formatInvoiceCurrency(item.appliedUnitPrice)}
                            </td>
                            <td className="py-1.5 px-2.5 border border-[#cbd5e1] text-right font-extrabold tabular-nums">
                              {formatInvoiceCurrency(item.lineTotal)}
                            </td>
                          </tr>
                        ))}
                        {Array.from({
                          length: Math.max(0, 7 - (activeReceipt.items || []).length),
                        }).map((_, emptyIdx) => {
                          const rowIdx = (activeReceipt.items || []).length + emptyIdx;
                          return (
                            <tr
                              key={`empty-row-${emptyIdx}`}
                              className={rowIdx % 2 === 1 ? 'bg-[#fafdfb]' : 'bg-white'}
                            >
                              <td className="py-1.5 px-2 border border-[#cbd5e1] h-6">&nbsp;</td>
                              <td className="py-1.5 px-2.5 border border-[#cbd5e1] h-6">&nbsp;</td>
                              <td className="py-1.5 px-2 border border-[#cbd5e1] h-6">&nbsp;</td>
                              <td className="py-1.5 px-2.5 border border-[#cbd5e1] h-6">&nbsp;</td>
                              <td className="py-1.5 px-2.5 border border-[#cbd5e1] h-6">&nbsp;</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Amount in Words + Right-Aligned Totals Stack */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
                    <div className="sm:col-span-7 border border-[#cbd5e1] bg-[#f8fafc] p-2.5 min-h-[80px]">
                      <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#000000] mb-1">
                        Amount in words
                      </p>
                      <p className="text-xs font-bold text-[#0f172a] leading-snug">
                        {numberToIndianRupeesWords(activeReceipt.grandTotal)}
                      </p>
                    </div>

                    <div className="sm:col-span-5 border border-[#cbd5e1]">
                      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#e2e8f0] text-[11px]">
                        <span className="text-[#334155]">Sub-total</span>
                        <span className="font-bold text-[#0f172a] tabular-nums">
                          {formatInvoiceCurrency(activeReceipt.subtotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#e2e8f0] text-[11px]">
                        <span className="text-[#334155]">Discount</span>
                        <span className="font-bold text-[#0f172a] tabular-nums">
                          {Number(activeReceipt.discountSaved) > 0
                            ? `-${formatInvoiceCurrency(activeReceipt.discountSaved)}`
                            : '₹0'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-[#e2e8f0] text-[11px]">
                        <span className="text-[#334155]">Tax (if applicable)</span>
                        <span className="font-bold text-[#0f172a]">NIL</span>
                      </div>
                      <div className="flex items-center justify-between px-2.5 py-2 bg-[#000000] text-white text-xs font-black tabular-nums">
                        <span>TOTAL (₹)</span>
                        <span>{formatInvoiceCurrency(activeReceipt.grandTotal)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Optional Attached Photo / Proof Frame */}
                  {activeReceipt.attachedPhoto && (
                    <div className="border border-[#cbd5e1] bg-[#f8fafc] p-2.5">
                      <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#000000] mb-1.5">
                        ATTACHED PHOTO / PROOF
                      </p>
                      <div className="flex justify-center">
                        <img
                          src={activeReceipt.attachedPhoto}
                          alt="Attached Bill Proof"
                          className="max-h-[115px] w-auto object-contain rounded border border-[#cbd5e1] bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Two-Column Payment Details & Terms/Notes */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="border border-[#cbd5e1] p-2.5 text-[10.5px] space-y-0.5">
                      <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#000000] mb-1">
                        PAYMENT DETAILS
                      </p>
                      <p className="text-[#334155]">
                        <span className="font-bold text-[#0f172a]">Account name:</span>{' '}
                        {paymentDetails.accountName || STS_COMPANY_INFO.legalName}
                      </p>
                      <p className="text-[#334155]">
                        <span className="font-bold text-[#0f172a]">Bank / Branch:</span>{' '}
                        {paymentDetails.bankBranch || '____________________'}
                      </p>
                      <p className="text-[#334155]">
                        <span className="font-bold text-[#0f172a]">Account no.:</span>{' '}
                        {paymentDetails.accountNumber || '____________________'}
                      </p>
                      <p className="text-[#334155]">
                        <span className="font-bold text-[#0f172a]">IFSC:</span>{' '}
                        {paymentDetails.ifsc || '____________________'}
                      </p>
                      <p className="text-[#334155]">
                        <span className="font-bold text-[#0f172a]">UPI ID:</span>{' '}
                        {paymentDetails.upiId || '____________________'}
                      </p>
                    </div>

                    <div className="border border-[#cbd5e1] p-2.5 text-[10.5px] space-y-1">
                      <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#000000] mb-1">
                        TERMS &amp; NOTES
                      </p>
                      <p className="text-[#334155]">
                        1. All amounts are in INR unless stated otherwise.
                      </p>
                      <p className="text-[#334155]">
                        2. Goods once sold are subject to standard store verification &amp; billing terms.
                      </p>
                      <p className="text-[#334155]">
                        3. Thank you for doing business with STS FINTECH PRIVATE LIMITED.
                      </p>
                    </div>
                  </div>

                  {/* Authorised Signatory */}
                  <div className="flex justify-end pt-1">
                    <div className="text-right min-w-[220px]">
                      <p className="text-[11px] font-extrabold text-[#000000]">
                        For {STS_COMPANY_INFO.legalName}
                      </p>
                      <div className="h-9 border-b border-dashed border-[#94a3b8] my-1" />
                      <p className="text-[10px] font-bold text-[#334155]">
                        Authorised Signatory
                      </p>
                    </div>
                  </div>
                </div>

                {/* Full-Width Deep Green Footer Strip */}
                <div className="bg-[#000000] text-white text-center text-[10px] font-semibold tracking-wide px-3 py-2">
                  {STS_COMPANY_INFO.legalName} | CIN: {STS_COMPANY_INFO.cin} |{' '}
                  {STS_COMPANY_INFO.footerAddress}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
      {/* Modal: Confirm Delete Product */}
      {productPendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-fadeIn"
          onClick={() => setProductPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#1f1f1f] border border-white/10 p-6 shadow-2xl space-y-4 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Delete Product?
                </h3>
                <p className="text-xs text-[#A3A3A3] mt-1 leading-relaxed">
                  Are you sure you want to remove <span className="font-bold text-white">{productPendingDelete.title}</span> from your inventory catalog? This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductPendingDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-white/10 text-[#A3A3A3] hover:text-white border border-white/10 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDeleteProduct(productPendingDelete.id);
                  setProductPendingDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
