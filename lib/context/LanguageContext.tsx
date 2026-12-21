'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react'

type Language = 'id' | 'en'

interface LanguageContextType {
  language: Language
  setLanguage: (language: Language) => void
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined)
const LANGUAGE_EVENT = 'cling-language-change'

function getClientLanguageSnapshot(): Language {
  if (typeof window === 'undefined') return 'id'
  const stored = window.localStorage.getItem('app_language')
  return stored === 'en' ? 'en' : 'id'
}

function subscribeLanguage(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handleStorage = (event: StorageEvent) => {
    if (event.key === 'app_language') onStoreChange()
  }
  window.addEventListener(LANGUAGE_EVENT, onStoreChange)
  window.addEventListener('storage', handleStorage)
  return () => {
    window.removeEventListener(LANGUAGE_EVENT, onStoreChange)
    window.removeEventListener('storage', handleStorage)
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore<Language>(
    subscribeLanguage,
    getClientLanguageSnapshot,
    () => 'id'
  )

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const setLanguage = useCallback((next: Language) => {
    window.localStorage.setItem('app_language', next)
    document.documentElement.lang = next
    window.dispatchEvent(new Event(LANGUAGE_EVENT))
  }, [])

  const value = useMemo(
    () => ({
      language,
      setLanguage,
    }),
    [language, setLanguage]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
