import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Settings as SettingsIcon,
  User,
  Moon,
  Sun,
  Globe,
  Camera,
  Trash2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Edit3,
  Save,
  Calendar,
  Check,
  Phone,
} from 'lucide-react';
import { useLanguage, LANGUAGES } from '../context/LanguageContext';
import { formatDisplayUserName } from '../utils/formatters';
import apiClient, { setCsrfToken } from '../apiClient';

export default function Settings({ currentUser, setCurrentUser }) {
  // ---------------------------------------------------------------------------
  // 1. Language State: Connected to Unified Global LanguageContext
  // ---------------------------------------------------------------------------
  const { language: currentLanguage, setLanguage, t } = useLanguage();
  const [languageSuccessMsg, setLanguageSuccessMsg] = useState(null);

  const handleLanguageChange = (langCode) => {
    setLanguage(langCode);

    const selected = LANGUAGES.find((l) => l.code === langCode);
    const label = selected
      ? selected.native === selected.label
        ? selected.label
        : `${selected.native} (${selected.label})`
      : langCode;
    setLanguageSuccessMsg(`Language preference set to ${label}. Application localized.`);
    setTimeout(() => setLanguageSuccessMsg(null), 3500);
  };

  const activeLangObj =
    LANGUAGES.find((l) => l.code === currentLanguage) || LANGUAGES[0];

  // ---------------------------------------------------------------------------
  // 2. Theme State: Clean LocalStorage Reader (Default 'light')
  // ---------------------------------------------------------------------------
  const [currentTheme, setCurrentTheme] = useState(() => {
    try {
      const stored =
        localStorage.getItem('sts_theme_mode') ||
        localStorage.getItem('theme') ||
        localStorage.getItem('sts_theme');
      if (stored === 'light' || stored === 'dark') return stored;
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [themeSuccessMsg, setThemeSuccessMsg] = useState(null);

  // Sync theme with external events if changed elsewhere
  useEffect(() => {
    const syncTheme = () => {
      try {
        const stored =
          localStorage.getItem('sts_theme_mode') ||
          localStorage.getItem('theme') ||
          localStorage.getItem('sts_theme');
        if (stored === 'light' || stored === 'dark') {
          setCurrentTheme(stored);
        }
      } catch (e) {
        console.warn(e);
      }
    };
    window.addEventListener('sts_theme_changed', syncTheme);
    window.addEventListener('storage', syncTheme);
    return () => {
      window.removeEventListener('sts_theme_changed', syncTheme);
      window.removeEventListener('storage', syncTheme);
    };
  }, []);

  const applyTheme = (newTheme) => {
    setCurrentTheme(newTheme);
    try {
      localStorage.setItem('sts_theme_mode', newTheme);
      localStorage.setItem('theme', newTheme);
      localStorage.setItem('sts_theme', newTheme);
    } catch (err) {
      console.warn('LocalStorage theme error:', err);
    }

    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
    }

    window.dispatchEvent(new Event('sts_theme_changed'));

    setThemeSuccessMsg(
      `Theme switched to ${newTheme === 'dark' ? 'Dark Mode (🌙)' : 'Light Mode (☀️)'}`
    );
    setTimeout(() => setThemeSuccessMsg(null), 3000);
  };

  // ---------------------------------------------------------------------------
  // 3. Profile Information State (CRUD / Editable Form)
  // ---------------------------------------------------------------------------
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswordFields, setShowPasswordFields] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState(null);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState(null);
  const fileInputRef = useRef(null);

  const [profileFormData, setProfileFormData] = useState(() => {
    try {
      const stored = localStorage.getItem('sts_user');
      const parsed = stored ? JSON.parse(stored) : null;
      const resolvedEmail = currentUser?.email || parsed?.email || '';
      const resolvedName =
        currentUser?.name ||
        parsed?.name ||
        (resolvedEmail ? resolvedEmail.split('@')[0] : '');
      return {
        name: resolvedName,
        age: currentUser?.age ?? parsed?.age ?? '',
        email: resolvedEmail,
        phone: currentUser?.phone ?? parsed?.phone ?? '',
      };
    } catch {
      const resolvedEmail = currentUser?.email || '';
      return {
        name: currentUser?.name || (resolvedEmail ? resolvedEmail.split('@')[0] : ''),
        age: currentUser?.age ?? '',
        email: resolvedEmail,
        phone: currentUser?.phone ?? '',
      };
    }
  });

  // Avatar state with localStorage & cross-component sync
  const [userAvatar, setUserAvatar] = useState(() => {
    try {
      return localStorage.getItem('sts_user_avatar') || currentUser?.avatar || null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleAvatarSync = () => {
      try {
        const stored = localStorage.getItem('sts_user_avatar') || currentUser?.avatar || null;
        setUserAvatar(stored);
      } catch (err) {
        console.warn(err);
      }
    };
    handleAvatarSync();
    window.addEventListener('sts_avatar_changed', handleAvatarSync);
    window.addEventListener('storage', handleAvatarSync);
    return () => {
      window.removeEventListener('sts_avatar_changed', handleAvatarSync);
      window.removeEventListener('storage', handleAvatarSync);
    };
  }, [currentUser]);

  // Sync form data if currentUser prop updates
  useEffect(() => {
    if (currentUser) {
      setProfileFormData((prev) => ({
        ...prev,
        name: currentUser.name || prev.name,
        email: currentUser.email || prev.email,
        age: currentUser.age !== undefined && currentUser.age !== null ? currentUser.age : prev.age,
        phone: currentUser.phone !== undefined && currentUser.phone !== null ? currentUser.phone : prev.phone,
      }));
    }
  }, [currentUser]);

  // Dynamic initials calculation fallback (e.g., "SA")
  const userInitials = useMemo(() => {
    const name = profileFormData?.name || currentUser?.name;
    if (name) {
      const parts = name.trim().split(/\s+/);
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    return 'SA';
  }, [profileFormData?.name, currentUser?.name]);

  // Avatar Upload Handler
  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setProfileErrorMsg('Please select a valid image file (PNG, JPG, or WEBP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setUserAvatar(dataUrl);
      try {
        localStorage.setItem('sts_user_avatar', dataUrl);
        const storedUser = localStorage.getItem('sts_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed.avatar = dataUrl;
          localStorage.setItem('sts_user', JSON.stringify(parsed));
        }
      } catch (err) {
        console.warn('LocalStorage error:', err);
      }

      if (setCurrentUser) {
        setCurrentUser((prev) => ({ ...(prev || {}), avatar: dataUrl }));
      }

      window.dispatchEvent(new Event('sts_avatar_changed'));
      setProfileSuccessMsg('Profile picture updated successfully!');
      setTimeout(() => setProfileSuccessMsg(null), 3500);
    };
    reader.readAsDataURL(file);
  };

  // Avatar Remove Handler
  const handleRemoveAvatar = () => {
    setUserAvatar(null);
    try {
      localStorage.removeItem('sts_user_avatar');
      const storedUser = localStorage.getItem('sts_user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        delete parsed.avatar;
        localStorage.setItem('sts_user', JSON.stringify(parsed));
      }
    } catch (err) {
      console.warn('LocalStorage error:', err);
    }

    if (setCurrentUser) {
      setCurrentUser((prev) => {
        if (!prev) return null;
        const copy = { ...prev };
        delete copy.avatar;
        return copy;
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    window.dispatchEvent(new Event('sts_avatar_changed'));
    setProfileSuccessMsg('Profile picture removed. Reverted to initials (SA).');
    setTimeout(() => setProfileSuccessMsg(null), 3500);
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setProfileErrorMsg(null);
    setProfileSuccessMsg(null);

    const cleanName = String(profileFormData.name || '').trim();
    const cleanEmail = String(profileFormData.email || '').trim();
    const cleanAge = profileFormData.age === '' ? null : parseInt(profileFormData.age, 10);
    const cleanPhone = String(profileFormData.phone || '').trim();

    if (!cleanName) {
      setProfileErrorMsg('Full name cannot be blank.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setProfileErrorMsg('Please provide a valid email address.');
      return;
    }
    if (cleanAge !== null && (isNaN(cleanAge) || cleanAge < 13 || cleanAge > 120)) {
      setProfileErrorMsg('Please enter a valid age between 13 and 120.');
      return;
    }

    const updatedUser = {
      ...(currentUser || {}),
      name: cleanName,
      email: cleanEmail,
      ...(cleanAge !== null ? { age: cleanAge } : {}),
      phone: cleanPhone,
      avatar: userAvatar || undefined,
    };
    delete updatedUser.password;

    try {
      localStorage.setItem('sts_user', JSON.stringify(updatedUser));
    } catch (err) {
      console.warn('Failed to save to localStorage:', err);
    }

    if (setCurrentUser) {
      setCurrentUser(updatedUser);
    }

    setProfileFormData((prev) => ({ ...prev, phone: cleanPhone }));
    setIsEditingProfile(false);
    setProfileSuccessMsg('Profile updated successfully!');
    setTimeout(() => setProfileSuccessMsg(null), 4000);
  };

  const handleCancelProfile = () => {
    setProfileFormData({
      name: currentUser?.name || '',
      age: currentUser?.age ?? '',
      email: currentUser?.email || '',
      phone: currentUser?.phone || '',
    });
    setProfileErrorMsg(null);
    setIsEditingProfile(false);
  };

  const handleOpenChangePasswordModal = () => {
    setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setShowPasswordFields({ current: false, next: false, confirm: false });
    setPasswordModalError(null);
    setShowChangePasswordModal(true);
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordModalError(null);

    if (!passwordForm.currentPassword) {
      setPasswordModalError('Please enter your current password.');
      return;
    }
    if (!passwordForm.newPassword || passwordForm.newPassword.length < 12) {
      setPasswordModalError('New password must be at least 12 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordModalError('New password and confirmation do not match.');
      return;
    }
    if (passwordForm.currentPassword === passwordForm.newPassword) {
      setPasswordModalError('New password must be different from your current password.');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await apiClient.post('/api/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setPasswordModalError(json.message || 'Failed to update password.');
        return;
      }
      if (json.csrfToken) {
        setCsrfToken(json.csrfToken);
      }
      setShowChangePasswordModal(false);
      setProfileSuccessMsg('Password updated successfully!');
      setTimeout(() => setProfileSuccessMsg(null), 4000);
    } catch (err) {
      setPasswordModalError(err?.message || 'Unable to update password right now.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const displayUserName = formatDisplayUserName({
    name: profileFormData.name,
    email: profileFormData.email,
  });

  return (
    <div className="flex-1 p-6 sm:p-8 overflow-y-auto bg-[#171717] space-y-8 animate-fadeIn pb-12 text-white">
      {/* Page Header */}
      <div className="flex items-center gap-2 mb-6">
        <SettingsIcon className="w-6 h-6 text-[#FEF08A]" />
        <h1 className="text-2xl font-bold tracking-tight text-white">
          {t('settings', 'Settings')}
        </h1>
      </div>

      {/* ========================================================================= */}
      {/* SECTION A: PROFILE INFORMATION (CRUD / EDITABLE FORM)                    */}
      {/* ========================================================================= */}
      <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-6 shadow-sm transition">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-white/10 gap-3 mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {t('profile_info', 'Profile Information')}
              </h3>
              <p className="text-xs text-[#A3A3A3]">
                {t('profile_desc', 'View and update your personal credentials and ledger account')}
              </p>
            </div>
          </div>

          {!isEditingProfile && (
            <button
              type="button"
              onClick={() => setIsEditingProfile(true)}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-sm shadow-[#FEF08A]/15 active:scale-95 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t('edit_profile', 'Edit Profile')}</span>
            </button>
          )}
        </div>

        {/* Success Alert */}
        {profileSuccessMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#FEF08A]/10 border border-[#FDE047]/30 text-[#FEF08A] text-xs flex items-center space-x-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span>{profileSuccessMsg}</span>
          </div>
        )}

        {/* Error Alert */}
        {profileErrorMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/60 dark:border-red-500/40 dark:text-red-200 text-xs flex items-center space-x-2.5 animate-fadeIn">
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-300 flex-shrink-0" />
            <span>{profileErrorMsg}</span>
          </div>
        )}

        {/* Profile Picture Management (Avatar CRUD Section) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4.5 rounded-xl bg-[#242424] border border-white/10 mb-6 transition">
          <div className="flex items-center space-x-4">
            {/* Display: Uploaded Avatar or Default Initials Circle (SA) */}
            <div className="relative flex-shrink-0">
              {userAvatar ? (
                <img
                  src={userAvatar}
                  alt={profileFormData.name || 'User Avatar'}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#FDE047] shadow-md"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#FEF08A] to-[#a66bff] p-[2px] shadow-md flex-shrink-0">
                  <div className="w-full h-full rounded-full bg-[#171717] flex items-center justify-center font-black text-lg text-[#FEF08A]">
                    {userInitials}
                  </div>
                </div>
              )}
              {userAvatar && (
                <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-[#FEF08A] border-2 border-[#1f1f1f]" />
              )}
            </div>

            {/* Identity Info */}
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <h4 className="text-base font-bold text-white truncate">
                  {displayUserName}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 shrink-0">
                  Account Owner
                </span>
              </div>
              <p className="text-xs text-[#A3A3A3] mt-0.5">
                {profileFormData.email}
              </p>
              <p className="text-[11px] text-[#737373] mt-0.5">
                PNG, JPG or WEBP • Crisp circular avatar
              </p>
            </div>
          </div>

          {/* Avatar Actions (CRUD) */}
          <div className="flex items-center space-x-2.5 self-start sm:self-center">
            {/* Hidden File Picker */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />

            {/* Upload / Change Photo Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-sm shadow-[#FEF08A]/15 active:scale-95 cursor-pointer"
              title="Upload or change profile photo"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{userAvatar ? 'Change Photo' : 'Upload Photo'}</span>
            </button>

            {/* Remove Photo Button */}
            {userAvatar && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-[#1f1f1f] hover:bg-rose-500/15 text-[#A3A3A3] hover:text-rose-300 border border-white/10 hover:border-rose-500/30 font-semibold text-xs transition active:scale-95 cursor-pointer"
                title="Remove photo and revert to initials"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>

        {/* Editable Form vs View Mode */}
        {isEditingProfile ? (
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Name Input */}
              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('full_name', 'Full Name')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A3A3A3]">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    name="name"
                    required
                    value={profileFormData.name}
                    onChange={handleProfileChange}
                    placeholder="Enter full name"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                  />
                </div>
              </div>

              {/* Age Input */}
              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('age', 'Age')} (Years)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A3A3A3]">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <input
                    type="number"
                    name="age"
                    min="13"
                    max="120"
                    value={profileFormData.age}
                    onChange={handleProfileChange}
                    placeholder="e.g. 25"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                  />
                </div>
              </div>

              {/* Email / Gmail Input */}
              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('email', 'Gmail / Work Email')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A3A3A3]">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    required
                    value={profileFormData.email}
                    onChange={handleProfileChange}
                    placeholder="you@stsfintech.in"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                  />
                </div>
              </div>

              {/* Phone Number Input */}
              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('phone_number', 'Phone Number')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#A3A3A3]">
                    <Phone className="w-4 h-4" />
                  </div>
                  <input
                    type="tel"
                    name="phone"
                    value={profileFormData.phone}
                    onChange={handleProfileChange}
                    placeholder="+91 98765 43210"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition"
                  />
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end space-x-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleCancelProfile}
                className="px-4 py-2.5 rounded-xl border border-white/10 bg-[#242424] text-[#A3A3A3] hover:text-white hover:border-[#a66bff]/50 font-semibold text-xs transition cursor-pointer"
              >
                {t('cancel', 'Cancel')}
              </button>
              <button
                type="submit"
                className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] font-bold text-xs transition shadow-md shadow-[#FEF08A]/15 active:scale-95 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{t('save_changes', 'Save Changes')}</span>
              </button>
            </div>
          </form>
        ) : (
          /* View Mode Cards */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Name */}
            <div className="p-4 rounded-xl bg-[#242424] border border-white/10">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1 flex items-center space-x-1.5">
                <User className="w-3.5 h-3.5 text-[#FEF08A]" />
                <span>{t('full_name', 'Full Name')}</span>
              </p>
              <div className="flex items-center space-x-2.5 mt-1">
                {userAvatar ? (
                  <img
                    src={userAvatar}
                    alt={displayUserName}
                    className="w-8 h-8 rounded-full object-cover border border-[#FDE047]/40 flex-shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#FEF08A]/15 border border-[#FDE047]/30 text-[#FEF08A] flex items-center justify-center font-bold text-xs flex-shrink-0">
                    {userInitials}
                  </div>
                )}
                <p className="text-sm font-bold text-white truncate">
                  {displayUserName}
                </p>
              </div>
            </div>

            {/* 2. Age */}
            <div className="p-4 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 transition">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1 flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#a66bff]" />
                <span>{t('age', 'Age')}</span>
              </p>
              <p className="text-sm font-bold text-white">
                {profileFormData.age ? (
                  <>
                    {profileFormData.age} <span className="text-xs font-normal text-[#A3A3A3]">years</span>
                  </>
                ) : (
                  <span className="text-[#A3A3A3]">Not set</span>
                )}
              </p>
              <span className="inline-block mt-2 text-[10px] font-bold text-[#a66bff] bg-[#a66bff]/15 px-2.5 py-0.5 rounded-full border border-[#a66bff]/30 shadow-2xs">
                Verified Identity
              </span>
            </div>

            {/* 3. Email */}
            <div className="p-4 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 transition">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1 flex items-center space-x-1.5">
                <Mail className="w-3.5 h-3.5 text-[#FEF08A]" />
                <span>{t('email', 'Gmail / Email')}</span>
              </p>
              <p className="text-sm font-bold text-white truncate" title={profileFormData.email}>
                {profileFormData.email || 'Not set'}
              </p>
              <span className="inline-block mt-2 text-[10px] font-bold text-[#FEF08A] bg-[#FEF08A]/15 px-2.5 py-0.5 rounded-full border border-[#FDE047]/30 shadow-2xs">
                Primary Auth
              </span>
            </div>

            {/* 4. Phone Number */}
            <div className="p-4 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 transition">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] mb-1 flex items-center space-x-1.5">
                <Phone className="w-3.5 h-3.5 text-[#FEF08A]" />
                <span>{t('phone_number', 'Phone Number')}</span>
              </p>
              <p
                className={`text-sm font-bold truncate ${
                  profileFormData.phone ? 'text-white' : 'text-[#A3A3A3]'
                }`}
                title={profileFormData.phone || 'Not added'}
              >
                {profileFormData.phone || 'Not added'}
              </p>
              <span className="inline-block mt-2 text-[10px] font-bold text-[#FEF08A] bg-[#FEF08A]/15 px-2.5 py-0.5 rounded-full border border-[#FDE047]/30 shadow-2xs">
                {profileFormData.phone ? 'Primary Contact' : 'WhatsApp'}
              </span>
            </div>

            {/* 5. Password (Read-Only + Change Password trigger) */}
            <div className="p-4 rounded-xl bg-[#242424] border border-white/10 hover:border-[#a66bff]/50 transition">
              <div className="flex items-center justify-between mb-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#A3A3A3] flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#a66bff]" />
                  <span>{t('password', 'Password')}</span>
                </p>
              </div>
              <p className="text-sm font-mono font-bold text-white truncate">
                ••••••••••••
              </p>
              <button
                type="button"
                onClick={handleOpenChangePasswordModal}
                className="inline-flex items-center gap-1 mt-2 text-[10px] font-bold text-[#FEF08A] bg-[#FEF08A]/15 hover:bg-[#FEF08A]/25 px-2.5 py-0.5 rounded-full border border-[#FDE047]/40 transition cursor-pointer"
              >
                <span>{t('change_password', 'Change Password')}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION B: THEME PREFERENCE (FUNCTIONAL DARK / LIGHT MODE)                */}
      {/* ========================================================================= */}
      <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-6 shadow-sm transition">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-[#FEF08A]/15 text-[#FEF08A] border border-[#FDE047]/30">
              {currentTheme === 'dark' ? <Moon className="w-5 h-5 text-[#a66bff]" /> : <Sun className="w-5 h-5 text-[#FEF08A]" />}
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {t('theme_preference', 'Theme Preference')}
              </h3>
              <p className="text-xs text-[#A3A3A3]">
                {t('theme_desc', 'Toggle dynamically between clean light canvas and dark obsidian mode')}
              </p>
            </div>
          </div>

          {/* Single Segmented Pill Toggle */}
          <div className="inline-flex items-center bg-[#242424] p-1 rounded-xl border border-white/10 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => applyTheme('light')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                currentTheme === 'light'
                  ? 'bg-[#FEF08A] text-[#1E293B] shadow-sm'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t('light_mode', 'Light Mode')}</span>
            </button>
            <button
              type="button"
              onClick={() => applyTheme('dark')}
              className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                currentTheme === 'dark'
                  ? 'bg-[#FEF08A] text-[#1E293B] shadow-sm'
                  : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{t('dark_mode', 'Dark Mode')}</span>
            </button>
          </div>
        </div>

        {/* Theme Status Alert */}
        {themeSuccessMsg && (
          <div className="mt-4 p-3.5 rounded-xl bg-[#FEF08A]/10 border border-[#FDE047]/30 text-[#FEF08A] text-xs flex items-center space-x-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span>{themeSuccessMsg}</span>
          </div>
        )}
      </section>

      {/* ========================================================================= */}
      {/* SECTION C: LANGUAGE SELECTOR (MOTHER TONGUE SUPPORT)                      */}
      {/* ========================================================================= */}
      <section className="bg-[#1f1f1f] rounded-2xl border border-white/10 p-6 shadow-sm transition">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-white/10 gap-3 mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">
                {t('language_selector', 'Language Selector (Mother Tongue Support)')}
              </h3>
              <p className="text-xs text-[#A3A3A3]">
                {t('language_desc', 'Choose your mother tongue language for native script recognition and localization')}
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold px-3 py-1 rounded-full bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30 flex items-center space-x-1.5">
            <span>Current:</span>
            <span className="font-bold text-white">
              {activeLangObj.native === activeLangObj.label
                ? activeLangObj.label
                : `${activeLangObj.native} (${activeLangObj.label})`}
            </span>
          </div>
        </div>

        {/* Success Alert */}
        {languageSuccessMsg && (
          <div className="mb-5 p-3.5 rounded-xl bg-[#FEF08A]/10 border border-[#FDE047]/30 text-[#FEF08A] text-xs flex items-center space-x-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-[#FEF08A] flex-shrink-0" />
            <span>{languageSuccessMsg}</span>
          </div>
        )}

        {/* Native Greeting Display Card */}
        <div className="mb-6 p-4 rounded-xl bg-[#242424] border border-[#a66bff]/30 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#a66bff]">
              {t('localized_greeting', 'Localized Greeting')}
            </p>
            <p className="text-base font-bold text-white mt-0.5">
              {activeLangObj.greeting}
            </p>
          </div>
          <span className="text-2xl" role="img" aria-label="region flag">
            {activeLangObj.flag}
          </span>
        </div>

        {/* Dropdown Selector */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-2">
            Select Language Dropdown
          </label>
          <div className="relative max-w-md">
            <select
              value={currentLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="w-full bg-[#242424] border border-white/10 rounded-xl px-4 py-3 text-sm font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#a66bff]/40 focus:border-[#a66bff] transition cursor-pointer appearance-none pr-10"
            >
              {LANGUAGES.map((lang) => (
                <option
                  key={lang.code}
                  value={lang.code}
                  className="bg-[#1f1f1f] text-white"
                >
                  {lang.native === lang.label
                    ? `${lang.label} (${lang.subtitle})`
                    : `${lang.native} — ${lang.label} (${lang.subtitle})`}
                </option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#A3A3A3]">
              <Globe className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Interactive Language Badges / Quick Cards */}
        <div>
          <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-2.5">
            {t('quick_select_lang', 'Quick Select Mother Tongue')}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {LANGUAGES.map((lang) => {
              const isSelected = currentLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'border-[#FDE047] bg-[#FEF08A]/15 text-[#FEF08A] shadow-sm'
                      : 'border-white/10 bg-[#242424] hover:border-[#a66bff]/50 text-[#A3A3A3]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base">{lang.flag}</span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-[#FEF08A]" />
                    )}
                  </div>
                  <div className="mt-2">
                    <p className="text-sm font-black text-white">{lang.native}</p>
                    <p className="text-[11px] font-medium text-[#A3A3A3]">{lang.label}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Change Password Modal */}
      {showChangePasswordModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#1f1f1f] rounded-2xl border border-white/10 shadow-2xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#a66bff]/15 text-[#a66bff] border border-[#a66bff]/30">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {t('change_password', 'Change Password')}
                  </h3>
                  <p className="text-xs text-[#A3A3A3]">
                    Minimum 12 characters required
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowChangePasswordModal(false)}
                className="px-2.5 py-1 rounded-lg text-xs text-[#A3A3A3] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {passwordModalError && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
                <span>{passwordModalError}</span>
              </div>
            )}

            <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('current_password', 'Current Password')}
                </label>
                <div className="relative">
                  <input
                    type={showPasswordFields.current ? 'text' : 'password'}
                    required
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
                    }
                    placeholder="Enter current password"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswordFields((prev) => ({ ...prev, current: !prev.current }))
                    }
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#A3A3A3] hover:text-white cursor-pointer"
                  >
                    {showPasswordFields.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('new_password', 'New Password')}
                </label>
                <div className="relative">
                  <input
                    type={showPasswordFields.next ? 'text' : 'password'}
                    required
                    minLength={12}
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                    }
                    placeholder="At least 12 characters"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswordFields((prev) => ({ ...prev, next: !prev.next }))
                    }
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#A3A3A3] hover:text-white cursor-pointer"
                  >
                    {showPasswordFields.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#A3A3A3] uppercase mb-1.5">
                  {t('confirm_password', 'Confirm Password')}
                </label>
                <div className="relative">
                  <input
                    type={showPasswordFields.confirm ? 'text' : 'password'}
                    required
                    minLength={12}
                    value={passwordForm.confirmPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                    }
                    placeholder="Re-enter new password"
                    className="w-full bg-[#242424] border border-white/10 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-white placeholder-[#737373] focus:outline-none focus:ring-2 focus:ring-[#a66bff]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswordFields((prev) => ({ ...prev, confirm: !prev.confirm }))
                    }
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#A3A3A3] hover:text-white cursor-pointer"
                  >
                    {showPasswordFields.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangePasswordModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#242424] border border-white/10 text-xs font-semibold text-[#A3A3A3] hover:text-white cursor-pointer"
                >
                  {t('cancel', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={passwordSaving}
                  className="px-4 py-2 rounded-xl bg-[#FEF08A] hover:bg-[#FDE047] border border-[#FDE047] text-[#1E293B] text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  {passwordSaving ? 'Updating...' : t('change_password', 'Change Password')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
