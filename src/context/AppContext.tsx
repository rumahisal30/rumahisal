import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_SITE_SETTINGS } from '../data/seedListings';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchSiteSettings } from '../services/propertyService';
import { SiteSettings } from '../types/property';
import { Language, translations } from '../utils/i18n';

const FAVORITES_STORAGE_KEY = 'rumahisal_favorites_v1';
const LANGUAGE_STORAGE_KEY = 'rumahisal_lang_v1';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (typeof translations)['id'] | (typeof translations)['en'];
  favorites: string[];
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  siteSettings: SiteSettings;
  refreshSiteSettings: () => Promise<void>;
  isSupabaseConfigured: boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'id';
    } catch {
      return 'id';
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const refreshSiteSettings = async () => {
    try {
      const data = await fetchSiteSettings();
      setSiteSettings(data);
    } catch {
      // Keep defaults on error
    }
  };

  useEffect(() => {
    void refreshSiteSettings();
  }, []);

  const setLang = (next: Language) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isFavorite = (id: string) => favorites.includes(id);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
        favorites,
        toggleFavorite,
        isFavorite,
        siteSettings,
        refreshSiteSettings,
        isSupabaseConfigured,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
