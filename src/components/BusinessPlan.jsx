import React, { useState, useEffect, useMemo } from 'react';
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

const PRODUCTS_STORAGE_KEY = 'sts_business_products_v1';
const BILLS_STORAGE_KEY = 'sts_business_bills_v1';
const FAV_CUSTOMERS_STORAGE_KEY = 'sts_favourite_customers_v1';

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
        <stop offset="0%" stop-color="#065f46"/>
        <stop offset="55%" stop-color="#0d5236"/>
        <stop offset="100%" stop-color="#0f172a"/>
      </linearGradient>
    </defs>
    <rect width="480" height="280" fill="url(#bg)"/>
    <circle cx="420" cy="40" r="85" fill="#10b981" fill-opacity="0.16"/>
    <circle cx="60" cy="240" r="70" fill="#34d399" fill-opacity="0.12"/>
    <text x="28" y="96" fill="#6ee7b7" font-family="Inter, sans-serif" font-size="14" font-weight="700" letter-spacing="2">${safeCategory}</text>
    <text x="28" y="144" fill="#ffffff" font-family="Inter, sans-serif" font-size="26" font-weight="800">${safeTitle}</text>
    <text x="28" y="180" fill="#cbd5e1" font-family="Inter, sans-serif" font-size="13" font-weight="500">STS Business Inventory</text>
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

const STARTER_FAV_CUSTOMERS = [
  { id: 'fav-1', name: 'Karthik Enterprises', phone: '9840123456' },
  { id: 'fav-2', name: 'Priya Retail Mart', phone: '9876543210' },
  { id: 'fav-3', name: 'Arjun Traders', phone: '9444112233' },
];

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

const compressImageFile = (file) =>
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
        const maxWidth = 480;
        const maxHeight = 360;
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
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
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
  const [favouriteCustomers, setFavouriteCustomers] = useState(() =>
    loadFromStorage(FAV_CUSTOMERS_STORAGE_KEY, STARTER_FAV_CUSTOMERS)
  );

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

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState(null);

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
      localStorage.setItem(FAV_CUSTOMERS_STORAGE_KEY, JSON.stringify(favouriteCustomers));
    } catch (err) {
      console.warn('Unable to persist favourite customers:', err);
    }
  }, [favouriteCustomers]);

  // Derived Categories List
  const availableCategories = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    products.forEach((p) => {
      if (p?.category && String(p.category).trim()) {
        set.add(String(p.category).trim());
      }
    });
    return ['All', ...Array.from(set)];
  }, [products]);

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
    };

    setBills((prev) => [newBill, ...prev]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setActiveReceipt(newBill);
    setBillingFeedback(
      `Bill ${newBill.invoiceId} completed for ${formatINR(newBill.grandTotal)}!`
    );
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
    const printWin = window.open('', '_blank', 'width=480,height=720');
    if (!printWin) {
      window.print();
      return;
    }

    const rowsHtml = activeReceipt.items
      .map(
        (item) => `
        <tr>
          <td style="padding:6px 0;border-bottom:1px dashed #cbd5e1;">
            <div style="font-weight:700;color:#0f172a;">${item.title}</div>
            <div style="font-size:11px;color:#64748b;">${item.qty} × ${formatINR(item.appliedUnitPrice)}</div>
          </td>
          <td style="padding:6px 0;text-align:right;font-weight:700;border-bottom:1px dashed #cbd5e1;">
            ${formatINR(item.lineTotal)}
          </td>
        </tr>`
      )
      .join('');

    printWin.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${activeReceipt.invoiceId} - STS FINTECH Receipt</title>
        </head>
        <body style="font-family:Inter,Arial,sans-serif;padding:24px;color:#0f172a;max-width:420px;margin:0 auto;">
          <div style="text-align:center;border-bottom:2px solid #0d5236;padding-bottom:12px;margin-bottom:16px;">
            <h2 style="margin:0;color:#0d5236;font-size:20px;">STS FINTECH BUSINESS POS</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#475569;">Tax & Retail Billing Invoice</p>
          </div>
          <div style="font-size:12px;line-height:1.6;margin-bottom:14px;">
            <div><strong>Invoice:</strong> ${activeReceipt.invoiceId}</div>
            <div><strong>Date:</strong> ${formatDateTime(activeReceipt.createdAt)}</div>
            <div><strong>Customer:</strong> ${activeReceipt.customerName} (${activeReceipt.customerType === 'favourite' ? 'Favourite VIP' : 'Regular'})</div>
            ${activeReceipt.customerPhone ? `<div><strong>Phone:</strong> ${activeReceipt.customerPhone}</div>` : ''}
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:14px;">
            <thead>
              <tr style="border-bottom:1px solid #0f172a;">
                <th style="text-align:left;padding-bottom:6px;">Item</th>
                <th style="text-align:right;padding-bottom:6px;">Total</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div style="font-size:13px;line-height:1.8;border-top:2px solid #0f172a;padding-top:10px;">
            <div style="display:flex;justify-content:space-between;"><span>Subtotal</span><span>${formatINR(activeReceipt.subtotal)}</span></div>
            ${activeReceipt.discountSaved > 0 ? `<div style="display:flex;justify-content:space-between;color:#059669;font-weight:700;"><span>Favourite Savings</span><span>-${formatINR(activeReceipt.discountSaved)}</span></div>` : ''}
            <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:900;margin-top:6px;"><span>Grand Total</span><span>${formatINR(activeReceipt.grandTotal)}</span></div>
          </div>
          <p style="text-align:center;font-size:11px;color:#64748b;margin-top:24px;">Thank you for your business!</p>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Page Header */}
      <div className="rounded-3xl bg-[#F2FBF7] dark:bg-[#0c1322] border border-emerald-200/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300/80 dark:border-emerald-700/60 text-[#0d5236] dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-xs">
            <Package className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                {t('business_plan', 'Business Plan')}
              </h1>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800">
                Inventory & POS
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {t(
                'business_plan_subtitle',
                'Manage product inventory, buying/selling rates, VIP customer pricing, and live POS billing'
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddProductModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>+ {t('bp_add_product', 'Add Product')}</span>
        </button>
      </div>

      {/* Top KPI Summary Row (4 Equal-Height Cards) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {/* KPI 1: TOTAL PRODUCTS */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('bp_total_products', 'TOTAL PRODUCTS')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {kpiStats.totalProducts}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
            {kpiStats.lowStockCount > 0 ? (
              <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                <AlertTriangle className="w-3 h-3" />
                {kpiStats.lowStockCount} Low Stock (≤5)
              </span>
            ) : (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                ✓ All stock healthy
              </span>
            )}
            <span className="text-slate-400 dark:text-slate-500 font-medium">
              {kpiStats.outOfStockCount} out
            </span>
          </div>
        </div>

        {/* KPI 2: INVENTORY VALUE (BUY COST) */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('bp_inventory_value', 'INVENTORY VALUE (BUY COST)')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {formatINR(kpiStats.inventoryBuyCost)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Buying rate × stock</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">Live Valuation</span>
          </div>
        </div>

        {/* KPI 3: TODAY'S BILLING REVENUE */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('bp_todays_revenue', "TODAY'S BILLING REVENUE")}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
              {formatINR(kpiStats.todaysRevenue)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>{kpiStats.todaysBillsCount} bill(s) today</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">POS Sales</span>
          </div>
        </div>

        {/* KPI 4: NET PROFIT EARNED */}
        <div className="h-full flex flex-col justify-between rounded-2xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('bp_net_profit', 'NET PROFIT EARNED')}
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center border border-emerald-200/80 dark:border-emerald-800/60">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatINR(kpiStats.totalNetProfit)}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Across {kpiStats.totalBillsCount} completed bill(s)</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">Net Margin</span>
          </div>
        </div>
      </section>

      {/* Main Two Integrated Panels: Left (Product Catalog) + Right (POS Billing Cart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANEL: Product Creation & Inventory Management */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-zinc-800">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Product Inventory Catalog
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add items, manage stock, and tap + Add to Bill for instant checkout
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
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
                      ? 'bg-[#0d5236] dark:bg-emerald-600 text-white border-[#0d5236] dark:border-emerald-500 shadow-xs'
                      : 'bg-[#F2FBF7] dark:bg-[#080d19] hover:bg-emerald-100/70 dark:hover:bg-zinc-800 text-emerald-900 dark:text-slate-300 border-emerald-200/80 dark:border-zinc-700'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Product Cards Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-dashed border-emerald-300 dark:border-zinc-700 p-8 text-center space-y-3">
              <Package className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  No products found
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Try clearing your filters or add a new product to inventory.
                </p>
              </div>
              <button
                type="button"
                onClick={openAddProductModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d5236] hover:bg-[#093d28] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Product</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    className="rounded-2xl bg-[#F2FBF7]/65 dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 overflow-hidden flex flex-col justify-between hover:border-emerald-500/50 transition shadow-xs"
                  >
                    <div>
                      {/* Product Photo */}
                      <div className="relative h-32 w-full bg-slate-100 dark:bg-zinc-900 overflow-hidden">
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
                        {/* Category Pill */}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/95 dark:bg-zinc-900/90 text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shadow-xs">
                          {product.category || 'General'}
                        </span>

                        {/* Edit / Delete Icons */}
                        <div className="absolute top-2 right-2 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditProductModal(product)}
                            title="Edit Product"
                            className="p-1.5 rounded-lg bg-white/95 dark:bg-zinc-900/90 text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 border border-slate-200/80 dark:border-zinc-700 shadow-xs cursor-pointer transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product.id)}
                            title="Delete Product"
                            className="p-1.5 rounded-lg bg-white/95 dark:bg-zinc-900/90 text-slate-700 dark:text-slate-200 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200/80 dark:border-zinc-700 shadow-xs cursor-pointer transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Product Details */}
                      <div className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {product.title}
                          </h3>
                          {isOutOfStock ? (
                            <span className="shrink-0 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                              Out of Stock
                            </span>
                          ) : (
                            <span
                              className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                isLowStock
                                  ? 'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                  : 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              }`}
                            >
                              Stock: {stockCount} left
                            </span>
                          )}
                        </div>

                        {/* Rate Breakdown */}
                        <div className="grid grid-cols-3 gap-1.5 text-[11px] pt-1">
                          <div className="rounded-lg bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-zinc-800 px-2 py-1.5">
                            <span className="block text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500">
                              Buy
                            </span>
                            <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                              ₹{Number(product.buyingRate || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="rounded-lg bg-white dark:bg-[#0c1322] border border-slate-200/80 dark:border-zinc-800 px-2 py-1.5">
                            <span className="block text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500">
                              Sell
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                              ₹{Number(product.sellingRate || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300/80 dark:border-emerald-700/70 px-2 py-1.5">
                            <span className="block text-[9px] uppercase font-extrabold text-amber-600 dark:text-amber-400">
                              Fav Price
                            </span>
                            <span className="font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums">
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
                            ? 'bg-slate-200 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 cursor-not-allowed'
                            : reachedMaxStock
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 cursor-not-allowed border border-emerald-300 dark:border-emerald-800'
                            : 'bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white shadow-xs cursor-pointer active:scale-98'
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

        {/* RIGHT PANEL: Interactive POS Billing & Favourite Customer Toggle */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4 lg:sticky lg:top-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/70 text-[#0d5236] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Live POS Billing
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Instant rate switching & stock deduction
                </p>
              </div>
            </div>

            {cartSummary.items.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Prominent Customer Type Pill Toggle */}
          <div className="p-1 rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setCustomerType('regular')}
              className={`py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                customerType === 'regular'
                  ? 'bg-[#0d5236] dark:bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-100/60 dark:hover:bg-zinc-800'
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
                  ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-emerald-100/60 dark:hover:bg-zinc-800'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>⭐ {t('bp_favourite_customer', 'Favourite Customer')}</span>
            </button>
          </div>

          {/* Favourite Customer Applied Banner */}
          {customerType === 'favourite' && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/70 px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Favourite Customer Price Applied (Saved{' '}
                  {formatINR(cartSummary.discountSaved)})
                </span>
              </span>
            </div>
          )}

          {billingFeedback && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{billingFeedback}</span>
              </span>
              <button
                type="button"
                onClick={() => setBillingFeedback(null)}
                className="text-emerald-700 dark:text-emerald-400 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Optional Customer Name & Phone + Saved Favourite Quick-Pick */}
          <div className="space-y-2.5 rounded-2xl bg-[#F2FBF7]/60 dark:bg-[#080d19] border border-emerald-200/70 dark:border-zinc-800 p-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Customer Name (Optional)"
                  className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone / WhatsApp"
                  className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            </div>

            {customerName.trim() && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveCurrentAsFavouriteCustomer}
                  className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Star className="w-3 h-3 text-amber-500" />
                  <span>Save to Favourite Customers</span>
                </button>
              </div>
            )}

            {/* Quick-Pick Saved Favourite Customers */}
            {favouriteCustomers.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-white dark:bg-[#0c1322] text-slate-700 dark:text-slate-300 border-emerald-200 dark:border-zinc-700 hover:border-emerald-400'
                        }`}
                      >
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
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
            className="bg-emerald-50/40 dark:bg-slate-800/60 border border-emerald-200/70 dark:border-slate-700 rounded-xl p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0d5236] dark:text-emerald-400">
                Quick Item Entry
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Direct POS Item
              </span>
            </div>

            {quickItemError && (
              <div className="rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                {quickItemError}
              </div>
            )}

            {/* Input 1: Title */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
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
                className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Inputs 2 & 3: Rate & Qty / Stock */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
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
                  className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-300 mb-1">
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
                  className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 tabular-nums"
                />
              </div>
            </div>

            {/* Action Buttons Row */}
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="submit"
                className="py-2 px-3 rounded-xl bg-white dark:bg-[#0c1322] hover:bg-emerald-50 dark:hover:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>+ Add Item</span>
              </button>

              <button
                type="button"
                onClick={handleQuickSubmitAndGenerateBill}
                className="py-2 px-3 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Submit &amp; Generate Bill</span>
              </button>
            </div>
          </form>

          {/* Live Bill Line Items Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
            {cartSummary.items.length === 0 ? (
              <div className="p-6 text-center bg-slate-50/70 dark:bg-[#080d19] space-y-1.5">
                <ShoppingCart className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Your bill cart is empty
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Click &quot;+ Add to Bill&quot; on any product card to start billing.
                </p>
              </div>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-[#F2FBF7] dark:bg-[#080d19] text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                      className="grid grid-cols-12 gap-2 px-3 py-2.5 items-center text-xs bg-white dark:bg-[#0c1322]"
                    >
                      <div className="col-span-5 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRemoveFromCart(item.productId)}
                            className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                          {item.isCustom && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                              Custom
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="col-span-2 text-right tabular-nums">
                        <span
                          className={`font-bold block ${
                            !item.isCustom && customerType === 'favourite'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          ₹{item.appliedUnitPrice}
                        </span>
                        {hasFavDiscount && (
                          <span className="text-[10px] line-through text-slate-400">
                            ₹{item.sellingRate}
                          </span>
                        )}
                      </div>

                      <div className="col-span-3 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.productId, -1)}
                          className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-bold text-slate-900 dark:text-white tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={!item.isCustom && item.qty >= item.stock}
                          onClick={() => handleUpdateCartQty(item.productId, 1)}
                          className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="col-span-2 text-right font-extrabold text-slate-900 dark:text-white tabular-nums">
                        ₹{item.lineTotal.toLocaleString('en-IN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bill Summary & Complete Sale */}
          <div className="rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Subtotal</span>
              <span className="font-bold tabular-nums">{formatINR(cartSummary.subtotal)}</span>
            </div>

            {customerType === 'favourite' && (
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>Favourite Discount Saved</span>
                <span className="tabular-nums">-{formatINR(cartSummary.discountSaved)}</span>
              </div>
            )}

            <div className="pt-2 border-t border-emerald-200/80 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                Grand Total (₹)
              </span>
              <span className="text-xl font-black text-[#0d5236] dark:text-emerald-400 tabular-nums">
                {formatINR(cartSummary.grandTotal)}
              </span>
            </div>

            <button
              type="button"
              disabled={cartSummary.items.length === 0}
              onClick={handleCompleteSale}
              className="w-full mt-1 py-3 px-4 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t('bp_complete_bill', 'Complete & Generate Bill')}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Recent Bills / Sales History */}
      <section className="rounded-3xl bg-white dark:bg-[#0c1322] border border-emerald-200/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#F2FBF7] dark:bg-emerald-950/60 text-[#0d5236] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                {t('bp_recent_bills', 'Recent Bills & Sales History')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Completed POS invoices with customer rate type, profit, and printable receipts
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {bills.length} Invoice(s)
          </span>
        </div>

        {bills.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#F2FBF7]/60 dark:bg-[#080d19] border border-dashed border-emerald-200 dark:border-zinc-800 text-center text-xs text-slate-500 dark:text-slate-400">
            No bills generated yet. Add items to the POS bill cart on the right and click &quot;Complete &amp; Generate Bill&quot;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 text-[10px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3">Invoice</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Profit</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                {bills.map((bill) => (
                  <tr
                    key={bill.id}
                    className="hover:bg-[#F2FBF7]/60 dark:hover:bg-zinc-900/40 transition"
                  >
                    <td className="py-3 px-3">
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {bill.invoiceId}
                      </span>
                      <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                        {formatDateTime(bill.createdAt)}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {bill.customerName}
                      </span>
                      {bill.customerPhone && (
                        <span className="block text-[10px] text-slate-400">
                          {bill.customerPhone}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {bill.customerType === 'favourite' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          ⭐ Favourite
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-slate-300">
                          Regular
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {Array.isArray(bill.items)
                        ? bill.items.reduce((s, i) => s + (i.qty || 0), 0)
                        : 0}{' '}
                      unit(s)
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {formatINR(bill.grandTotal)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      +{formatINR(bill.profitEarned)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setActiveReceipt(bill)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2FBF7] dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-[#0d5236] dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800 cursor-pointer transition"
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

      {/* Modal: Add / Edit Product */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-[#0c1322] border border-emerald-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {editingProductId ? 'Edit Product' : 'Add New Product'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Configure product photo, stock, buying rate, selling rate &amp; VIP rate
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4">
              {/* Product Photo Upload + URL Fallback */}
              <div className="rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 p-3.5 space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Product Photo
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-16 rounded-xl overflow-hidden bg-white dark:bg-zinc-900 border border-emerald-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                    {formImage || formImageUrl ? (
                      <img
                        src={formImage || formImageUrl}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 space-y-1.5">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-900 hover:bg-emerald-50 dark:hover:bg-zinc-800 border border-emerald-300 dark:border-zinc-700 text-xs font-bold text-emerald-800 dark:text-emerald-300 cursor-pointer transition">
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
                      className="w-full bg-white dark:bg-[#0c1322] border border-slate-200 dark:border-zinc-700 rounded-lg px-2.5 py-1 text-[11px] text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Wireless Optical Mouse"
                  className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              {/* Category & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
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
                      className="mt-1.5 w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              {/* Rates Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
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
                    className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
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
                    className="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-200 dark:border-zinc-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                    Favourite Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formFavouriteRate}
                    onChange={(e) => setFormFavouriteRate(e.target.value)}
                    placeholder="Defaults to Sell"
                    className="w-full bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  {editingProductId ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View / Print Invoice Receipt */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white dark:bg-[#0c1322] border border-emerald-200 dark:border-zinc-800 rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Invoice {activeReceipt.invoiceId}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{formatDateTime(activeReceipt.createdAt)}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F2FBF7] dark:bg-[#080d19] border border-emerald-200/80 dark:border-zinc-800 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Customer</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {activeReceipt.customerName}
                </span>
              </div>
              {activeReceipt.customerPhone && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Phone</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {activeReceipt.customerPhone}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Rate Tier</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {activeReceipt.customerType === 'favourite'
                    ? '⭐ Favourite Customer Price'
                    : 'Regular Customer Price'}
                </span>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
              {(activeReceipt.items || []).map((item, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.qty} × {formatINR(item.appliedUnitPrice)}
                    </p>
                  </div>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-zinc-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-bold tabular-nums">
                  {formatINR(activeReceipt.subtotal)}
                </span>
              </div>
              {activeReceipt.discountSaved > 0 && (
                <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-bold">
                  <span>Favourite Savings</span>
                  <span className="tabular-nums">
                    -{formatINR(activeReceipt.discountSaved)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-base font-black text-slate-900 dark:text-white pt-1">
                <span>Grand Total</span>
                <span className="text-[#0d5236] dark:text-emerald-400 tabular-nums">
                  {formatINR(activeReceipt.grandTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                <span>Net Profit Earned</span>
                <span className="tabular-nums">+{formatINR(activeReceipt.profitEarned)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handlePrintReceipt}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d5236] hover:bg-[#093d28] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
