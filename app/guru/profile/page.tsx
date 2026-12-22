'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp'])

function isSafeHttpUrl(url: string): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

const translations = {
  id: {
    title: 'Profil Guru',
    subtitle: 'Kelola informasi akun dan preferensi bahasa',
    navDashboard: 'Dashboard',
    labelFullName: 'Nama lengkap',
    placeholderFullName: 'Nama lengkap Anda',
    labelNick: 'Nama panggilan',
    placeholderNick: 'Nama panggilan',
    labelRole: 'Peran',
    roleTeacher: 'Guru / Pengajar',
    labelLanguage: 'Bahasa aplikasi',
    languageNote: 'Pilihan bahasa disimpan untuk sesi berikutnya.',
    btnCancel: 'Batal',
    btnSave: 'Simpan perubahan',
    btnSaving: 'Menyimpan...',
    cameraHint: 'JPG, PNG, atau WEBP maksimal 2 MB.',
    cameraButton: 'Ubah foto profil',
    loadingProfile: 'Memuat profil...',
    loadError: 'Gagal memuat data profil. Silakan coba lagi.',
    retry: 'Muat ulang',
    alertNameRequired: 'Nama lengkap dan nama panggilan wajib diisi.',
    alertProfileUpdated: 'Profil berhasil diperbarui.',
    alertProfileFailed: 'Gagal memperbarui profil.',
    alertFileType: 'Format file harus JPG, PNG, atau WEBP.',
    alertFileSize: 'Ukuran file maksimal 2 MB.',
    alertAvatarSuccess: 'Foto profil berhasil diperbarui.',
    alertAvatarFailed: 'Gagal mengunggah foto profil.',
    deleteModalTitle: 'Hapus akun secara permanen',
    deleteModalDesc: 'Semua data akun berikut akan dihapus dan tidak dapat dipulihkan:',
    deleteModalList1: 'Profil dan foto profil',
    deleteModalList2: 'Data akun guru',
    deleteModalPrompt: 'Ketik kata kunci berikut untuk konfirmasi:',
    deleteConfirmKeyword: 'HAPUS AKUN',
    deleteModalPlaceholder: 'Ketik HAPUS AKUN',
    deleteModalCancel: 'Batal',
    deleteModalDelete: 'Hapus akun',
    deleteModalDeleting: 'Menghapus...',
    deleteConfirmReminder: 'Ketik "HAPUS AKUN" untuk mengonfirmasi penghapusan.',
    warningTitle: 'Hapus akun',
    warningDesc:
      'Menghapus akun akan menghapus profil dan akses akun guru Anda secara permanen. Tindakan ini tidak dapat dibatalkan.',
    btnDeleteAccount: 'Hapus akun saya',
    logoutTitle: 'Keluar dari akun',
    logoutDesc: 'Apakah Anda yakin ingin keluar dari sesi CLING saat ini?',
    logoutCancel: 'Batal',
    logoutConfirm: 'Ya, keluar',
    logoutButton: 'Keluar',
    fileDeleteError: 'Gagal menghapus akun.',
  },
  en: {
    title: 'Teacher Profile',
    subtitle: 'Manage your account information and language preference',
    navDashboard: 'Dashboard',
    labelFullName: 'Full name',
    placeholderFullName: 'Your full name',
    labelNick: 'Display name',
    placeholderNick: 'Preferred name',
    labelRole: 'Role',
    roleTeacher: 'Teacher / Instructor',
    labelLanguage: 'Application language',
    languageNote: 'Your language choice is saved for future sessions.',
    btnCancel: 'Cancel',
    btnSave: 'Save changes',
    btnSaving: 'Saving...',
    cameraHint: 'JPG, PNG, or WEBP up to 2 MB.',
    cameraButton: 'Change profile photo',
    loadingProfile: 'Loading profile...',
    loadError: 'Failed to load profile data. Please try again.',
    retry: 'Retry',
    alertNameRequired: 'Full name and display name are required.',
    alertProfileUpdated: 'Profile updated.',
    alertProfileFailed: 'Failed to update profile.',
    alertFileType: 'Only JPG, PNG, or WEBP images are allowed.',
    alertFileSize: 'Maximum file size is 2 MB.',
    alertAvatarSuccess: 'Profile photo updated.',
    alertAvatarFailed: 'Failed to upload profile photo.',
    deleteModalTitle: 'Permanently delete account',
    deleteModalDesc: 'All of the following account data will be permanently deleted:',
    deleteModalList1: 'Profile and avatar photo',
    deleteModalList2: 'Teacher account access',
    deleteModalPrompt: 'Type the keyword below to confirm:',
    deleteConfirmKeyword: 'DELETE ACCOUNT',
    deleteModalPlaceholder: 'Type DELETE ACCOUNT',
    deleteModalCancel: 'Cancel',
    deleteModalDelete: 'Delete account',
    deleteModalDeleting: 'Deleting...',
    deleteConfirmReminder: 'Type "DELETE ACCOUNT" to confirm deletion.',
    warningTitle: 'Delete account',
    warningDesc:
      'Deleting your account permanently removes your teacher profile and access. This action cannot be undone.',
    btnDeleteAccount: 'Delete my account',
    logoutTitle: 'Sign out',
    logoutDesc: 'Are you sure you want to sign out of your current CLING session?',
    logoutCancel: 'Cancel',
    logoutConfirm: 'Yes, sign out',
    logoutButton: 'Sign out',
    fileDeleteError: 'Failed to delete account.',
  },
}

export default function GuruProfilePage() {
  const { theme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const isDark = theme === 'dark'
  const t = useCallback(
    (key: keyof (typeof translations)['id']) => translations[language][key],
    [language]
  )

  const [userName, setUserName] = useState('Guru')
  const [userId, setUserId] = useState('')
  const [profile, setProfile] = useState({
    name: '',
    full_name: '',
    email: '',
    role: 'guru',
    avatar_url: '',
  })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [alert, setAlert] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const alertTimerRef = useRef<number | null>(null)

  const showAlert = useCallback((message: string, type: 'success' | 'error') => {
    if (alertTimerRef.current !== null) {
      window.clearTimeout(alertTimerRef.current)
    }
    setAlert({ message, type })
    alertTimerRef.current = window.setTimeout(() => setAlert(null), 3500)
  }, [])

  useEffect(() => {
    return () => {
      if (alertTimerRef.current !== null) {
        window.clearTimeout(alertTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showDeleteModal) {
          setShowDeleteModal(false)
          setDeleteConfirmText('')
        } else if (showLogoutModal) {
          setShowLogoutModal(false)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showDeleteModal, showLogoutModal])

  const loadProfile = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const supabase = createClient()
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser()

      if (authError || !user) {
        window.location.replace('/login')
        return
      }

      setUserId(user.id)
      const fallbackName =
        (user.user_metadata?.name as string | undefined) || user.email?.split('@')[0] || 'Guru'

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('name, full_name, email, role, avatar_url')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) throw profileError

      const resolvedName = profileData?.full_name || profileData?.name || fallbackName
      setUserName(resolvedName)
      setProfile({
        name: profileData?.name || '',
        full_name: profileData?.full_name || '',
        email: profileData?.email || user.email || '',
        role: profileData?.role || 'guru',
        avatar_url: profileData?.avatar_url || '',
      })
    } catch {
      setLoadError(t('loadError'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadProfile()
  }, [loadProfile])

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!userId) return

    const trimmedName = profile.name.trim()
    const trimmedFullName = profile.full_name.trim()
    if (!trimmedName || !trimmedFullName) {
      showAlert(t('alertNameRequired'), 'error')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('profiles')
        .update({
          name: trimmedName,
          full_name: trimmedFullName,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (error) throw error

      setProfile((prev) => ({
        ...prev,
        name: trimmedName,
        full_name: trimmedFullName,
      }))
      setUserName(trimmedFullName || trimmedName)
      showAlert(t('alertProfileUpdated'), 'success')
    } catch {
      showAlert(t('alertProfileFailed'), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !userId) return

    const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : ''
    if (!ALLOWED_IMAGE_MIMES.has(file.type) || !ALLOWED_IMAGE_EXTS.has(ext)) {
      showAlert(t('alertFileType'), 'error')
      e.target.value = ''
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      showAlert(t('alertFileSize'), 'error')
      e.target.value = ''
      return
    }

    setUploading(true)
    try {
      const supabase = createClient()
      const fileName = `${userId}-${Date.now()}.${ext}`
      const filePath = `avatars/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { contentType: file.type })

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath)

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: urlData.publicUrl })
        .eq('id', userId)

      if (updateError) throw updateError

      setProfile((prev) => ({ ...prev, avatar_url: urlData.publicUrl }))
      showAlert(t('alertAvatarSuccess'), 'success')
    } catch {
      showAlert(t('alertAvatarFailed'), 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleLanguageChange = (value: 'id' | 'en') => {
    setLanguage(value)
    showAlert(
      value === 'id' ? 'Bahasa berhasil diubah ke Indonesia.' : 'Language changed to English.',
      'success'
    )
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.replace('/login')
  }

  const isDeleteKeywordValid = [
    translations.id.deleteConfirmKeyword,
    translations.en.deleteConfirmKeyword,
  ].includes(deleteConfirmText.trim())

  const handleDeleteAccount = async () => {
    const trimmedKeyword = deleteConfirmText.trim()
    if (!isDeleteKeywordValid) {
      showAlert(t('deleteConfirmReminder'), 'error')
      return
    }

    setDeleting(true)
    try {
      const res = await fetch('/api/auth/delete-account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmText: trimmedKeyword }),
      })

      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error(data?.error || t('fileDeleteError'))
      }

      const supabase = createClient()
      await supabase.auth.signOut()
      window.location.replace('/login')
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : t('fileDeleteError')
      showAlert(message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const inputClass = `w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
  }`

  const disabledInputClass = `w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-sm ${
    isDark
      ? 'bg-slate-900/60 border-slate-700 text-slate-300'
      : 'bg-slate-100 border-slate-200 text-slate-600'
  }`

  const labelClass = `block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${
        isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {alert && (
        <div
          role={alert.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${
            alert.type === 'success' ? 'bg-emerald-700' : 'bg-red-700'
          }`}
        >
          {alert.message}
        </div>
      )}

      <header
        className={`sticky top-0 z-30 border-b ${
          isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold truncate">{t('title')}</h1>
            <p className={`text-xs hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {t('subtitle')}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/guru/dashboard"
              className={`inline-flex items-center min-h-[44px] px-3 sm:px-4 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              {t('navDashboard')}
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              aria-label={t('logoutButton')}
              className="min-h-[44px] px-3 sm:px-4 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {t('logoutButton')}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {loading ? (
          <div
            role="status"
            className={`rounded-xl border p-12 text-center text-sm ${
              isDark ? 'bg-slate-800 border-slate-600 text-slate-300' : 'bg-white border-slate-300 text-slate-600'
            }`}
          >
            {t('loadingProfile')}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className={`rounded-xl border p-6 flex flex-wrap items-center justify-between gap-4 ${
              isDark ? 'bg-red-950/40 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <p className="text-sm">{loadError}</p>
            <button
              type="button"
              onClick={loadProfile}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {t('retry')}
            </button>
          </div>
        ) : (
          <>
            <section
              aria-labelledby="guru-profile-heading"
              className={`rounded-xl p-5 sm:p-8 border ${
                isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
              }`}
            >
              <h2 id="guru-profile-heading" className="text-lg font-semibold mb-6">
                {t('title')}
              </h2>

              <div className="flex flex-col sm:flex-row items-center gap-5 mb-8">
                <div className="w-24 h-24 rounded-full overflow-hidden border border-slate-300 dark:border-slate-600 bg-violet-700 flex items-center justify-center text-white text-3xl font-semibold">
                  {isSafeHttpUrl(profile.avatar_url) ? (
                    <img
                      src={profile.avatar_url}
                      alt={userName}
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{(userName.trim()[0] || 'G').toUpperCase()}</span>
                  )}
                </div>
                <div className="text-center sm:text-left space-y-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${
                      isDark
                        ? 'bg-slate-900 border-slate-600 text-slate-100 hover:bg-slate-700'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {uploading ? t('btnSaving') : t('cameraButton')}
                  </button>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('cameraHint')}
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="guru-full-name" className={labelClass}>
                      {t('labelFullName')} <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="guru-full-name"
                      type="text"
                      required
                      value={profile.full_name}
                      onChange={(e) => setProfile((prev) => ({ ...prev, full_name: e.target.value }))}
                      className={inputClass}
                      placeholder={t('placeholderFullName')}
                    />
                  </div>

                  <div>
                    <label htmlFor="guru-nick" className={labelClass}>
                      {t('labelNick')} <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="guru-nick"
                      type="text"
                      required
                      value={profile.name}
                      onChange={(e) => setProfile((prev) => ({ ...prev, name: e.target.value }))}
                      className={inputClass}
                      placeholder={t('placeholderNick')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="guru-email" className={labelClass}>
                      Email
                    </label>
                    <input id="guru-email" type="email" value={profile.email} disabled className={disabledInputClass} />
                  </div>

                  <div>
                    <label htmlFor="guru-role" className={labelClass}>
                      {t('labelRole')}
                    </label>
                    <input id="guru-role" type="text" value={t('roleTeacher')} disabled className={disabledInputClass} />
                  </div>
                </div>

                <div>
                  <label htmlFor="guru-language" className={labelClass}>
                    {t('labelLanguage')}
                  </label>
                  <select
                    id="guru-language"
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value as 'id' | 'en')}
                    className={inputClass}
                  >
                    <option value="id">Indonesia</option>
                    <option value="en">English</option>
                  </select>
                  <p className={`text-xs mt-1.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('languageNote')}
                  </p>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                  <Link
                    href="/guru/dashboard"
                    className={`inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                      isDark
                        ? 'border-slate-600 text-slate-200 hover:bg-slate-700'
                        : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {t('btnCancel')}
                  </Link>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[44px] px-5 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
                  >
                    {saving ? t('btnSaving') : t('btnSave')}
                  </button>
                </div>
              </form>
            </section>

            <section
              aria-labelledby="guru-danger-heading"
              className={`rounded-xl p-5 sm:p-8 border ${
                isDark ? 'bg-slate-800 border-red-900/60' : 'bg-white border-red-200'
              }`}
            >
              <h2 id="guru-danger-heading" className={`text-base font-semibold ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                {t('warningTitle')}
              </h2>
              <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {t('warningDesc')}
              </p>
              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="mt-4 min-h-[44px] px-5 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
              >
                {t('btnDeleteAccount')}
              </button>
            </section>
          </>
        )}
      </main>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guru-delete-modal-title"
        >
          <div
            className="absolute inset-0 bg-slate-950/60"
            onClick={() => {
              setShowDeleteModal(false)
              setDeleteConfirmText('')
            }}
          />
          <div
            className={`relative w-full max-w-md rounded-2xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="guru-delete-modal-title" className="text-lg font-semibold">
              {t('deleteModalTitle')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {t('deleteModalDesc')}
            </p>
            <ul className={`mt-2 text-sm list-disc list-inside space-y-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li>{t('deleteModalList1')}</li>
              <li>{t('deleteModalList2')}</li>
            </ul>
            <div className="mt-4">
              <label htmlFor="guru-delete-confirm-input" className={labelClass}>
                {t('deleteModalPrompt')}{' '}
                <strong className="font-mono text-red-700 dark:text-red-300">{t('deleteConfirmKeyword')}</strong>
              </label>
              <input
                id="guru-delete-confirm-input"
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={t('deleteModalPlaceholder')}
                className={`${inputClass} font-mono`}
              />
            </div>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false)
                  setDeleteConfirmText('')
                }}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t('deleteModalCancel')}
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || !isDeleteKeywordValid}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  deleting || !isDeleteKeywordValid
                    ? isDark
                      ? 'bg-slate-700 text-slate-300'
                      : 'bg-slate-200 text-slate-700'
                    : 'bg-red-700 hover:bg-red-800 text-white'
                }`}
              >
                {deleting ? t('deleteModalDeleting') : t('deleteModalDelete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showLogoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guru-logout-modal-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setShowLogoutModal(false)} />
          <div
            className={`relative w-full max-w-sm rounded-2xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="guru-logout-modal-title" className="text-lg font-semibold">
              {t('logoutTitle')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {t('logoutDesc')}
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t('logoutCancel')}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
              >
                {t('logoutConfirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
