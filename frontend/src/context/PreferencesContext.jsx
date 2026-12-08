import { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'jalnetra_user_preferences_v1';

const DEFAULT_PREFS = {
  density: 'comfortable', // 'comfortable' | 'compact'
  reducedMotion: false,
  notifySeverity: 'all', // 'all' | 'high_critical' | 'critical_only'
  showProvisionalNotice: true,
  displayName: 'Guest Session',
  roleLabel: 'Read-Only Preview',
};

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_PREFS, ...JSON.parse(saved) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [prefs]);

  const updatePref = (key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const resetPrefs = () => setPrefs(DEFAULT_PREFS);

  return (
    <PreferencesContext.Provider value={{ prefs, updatePref, resetPrefs }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    return {
      prefs: DEFAULT_PREFS,
      updatePref: () => {},
      resetPrefs: () => {},
    };
  }
  return ctx;
}
