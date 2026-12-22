'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import StudentShell from '@/components/StudentShell'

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
    title: 'Profil Saya',
    subtitle: 'Kelola informasi akun dan preferensi bahasa',
    labelFullName: 'Nama lengkap',
    placeholderFullName: 'Nama lengkap Anda',
    labelNick: 'Nama panggilan',
    placeholderNick: 'Nama panggilan',
    labelRole: 'Peran',
    roleStudent: 'Siswa',
    roleTeacher: 'Guru',
    labelNis: 'NIS',
    placeholderNis: 'Nomor Induk Siswa',
    labelClass: 'Kelas',
    placeholderClass: 'Contoh: XI-1',
    labelLanguage: 'Bahasa aplikasi',
    languageNote: 'Pilihan bahasa disimpan untuk sesi berikutnya.',
    btnCancel: 'Batal',
    btnSave: 'Simpan perubahan',
    btnSaving: 'Menyimpan...',
    warningTitle: 'Hapus akun',
    warningDesc:
      'Menghapus akun akan menghapus profil, riwayat analisis kode, progres ujian, dan peringkat secara permanen. Tindakan ini tidak dapat dibatalkan.',
    btnDeleteAccount: 'Hapus akun saya',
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
    deleteModalDesc: 'Semua data berikut akan dihapus dan tidak dapat dipulihkan:',
    deleteModalList1: 'Profil dan foto profil',
    deleteModalList2: 'Riwayat analisis kode dan ujian',
    deleteModalList3: 'Data peringkat kelas',
    deleteModalPrompt: 'Ketik kata kunci berikut untuk konfirmasi:',
    deleteConfirmKeyword: 'HAPUS AKUN',
    deleteModalLabel: 'Konfirmasi hapus akun',
    deleteModalPlaceholder: 'Ketik HAPUS AKUN',
    deleteModalCancel: 'Batal',
    deleteModalDelete: 'Hapus akun',
    deleteModalDeleting: 'Menghapus...',
    deleteConfirmReminder: 'Ketik "HAPUS AKUN" untuk mengonfirmasi penghapusan.',
    fileDeleteError: 'Gagal menghapus akun.',
  },
  en: {
    title: 'My Profile',
    subtitle: 'Manage your account information and language preference',
    labelFullName: 'Full name',
    placeholderFullName: 'Your full name',
    labelNick: 'Display name',
    placeholderNick: 'Preferred name',
    labelRole: 'Role',
    roleStudent: 'Student',
    roleTeacher: 'Teacher',
    labelNis: 'Student ID (NIS)',
    placeholderNis: 'Student ID number',
    labelClass: 'Class',
    placeholderClass: 'Example: XI-1',
    labelLanguage: 'Application language',
    languageNote: 'Your language choice is saved for future sessions.',
    btnCancel: 'Cancel',
    btnSave: 'Save changes',
    btnSaving: 'Saving...',
    warningTitle: 'Delete account',
    warningDesc:
      'Deleting your account permanently removes your profile, code submission history, exam records, and ranking data. This action cannot be undone.',
    btnDeleteAccount: 'Delete my account',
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
    deleteModalDesc: 'All of the following data will be removed permanently:',
    deleteModalList1: 'Profile and avatar photo',
    deleteModalList2: 'Code analysis and exam history',
    deleteModalList3: 'Class ranking data',
    deleteModalPrompt: 'Type the keyword below to confirm:',
    deleteConfirmKeyword: 'DELETE ACCOUNT',
    deleteModalLabel: 'Account deletion confirmation',
    deleteModalPlaceholder: 'Type DELETE ACCOUNT',
    deleteModalCancel: 'Cancel',
    deleteModalDelete: 'Delete account',
    deleteModalDeleting: 'Deleting...',
    deleteConfirmReminder: 'Type "DELETE ACCOUNT" to confirm deletion.',
    fileDeleteError: 'Failed to delete account.',
  },
}

export default function SiswaProfilePage() {
  const { theme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const isDark = theme === 'dark'
  const t = useCallback(
    (key: keyof (typeof translations)['id']) => translations[language][key],
    [language]
  )

  const [userName, setUserName] = useState('Siswa')
  const [userId, setUserId] = useState('')
  const [profile, setProfile] = useState({
    name: '',
    full_name: '',
    email: '',
    role: 'siswa',
    nis: '',
    kelas: '',
    avatar_url: '',
  })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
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
    if (!showDeleteModal) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowDeleteModal(false)
        setDeleteConfirmText('')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showDeleteModal])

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
        (user.user_metadata?.name as string | undefined) || user.email?.split('@')[0] || 'Siswa'

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('name, full_name, email, role, nis, kelas, avatar_url')
        .eq('id', user.id)
        .maybeSingle()

      if (profileError) {
        throw profileError
      }

      const resolvedName = profileData?.full_name || profileData?.name || fallbackName
      setUserName(resolvedName)
      setProfile({
        name: profileData?.name || '',
        full_name: profileData?.full_name || '',
        email: profileData?.email || user.email || '',
        role: profileData?.role || 'siswa',
        nis: profileData?.nis || '',
        kelas: profileData?.kelas || '',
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
          nis: profile.nis.trim(),
          kelas: profile.kelas.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId)

      if (error) throw error

      setProfile((prev) => ({
        ...prev,
        name: trimmedName,
        full_name: trimmedFullName,
        nis: prev.nis.trim(),
        kelas: prev.kelas.trim(),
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
    <StudentShell title={t('title')} subtitle={t('subtitle')} userName={userName}>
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

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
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
              aria-labelledby="profile-info-heading"
              className={`rounded-xl p-5 sm:p-8 border ${
                isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
              }`}
            >
              <h2 id="profile-info-heading" className="text-lg font-semibold mb-6">
                {t('title')}
              </h2>

              <div className="flex flex-col sm:flex-row items-center gap-5 mb-8">
                <div className="relative">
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
                      <span>{(userName.trim()[0] || 'S').toUpperCase()}</span>
                    )}
                  </div>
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
                    <label htmlFor="profile-full-name" className={labelClass}>
                      {t('labelFullName')} <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="profile-full-name"
                      type="text"
                      required
                      value={profile.full_name}
                      onChange={(e) => setProfile((prev) => ({ ...prev, full_name: e.target.value }))}
                      className={inputClass}
                      placeholder={t('placeholderFullName')}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile-nick" className={labelClass}>
                      {t('labelNick')} <span className="text-red-600 dark:text-red-400">*</span>
                    </label>
                    <input
                      id="profile-nick"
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
                    <label htmlFor="profile-email" className={labelClass}>
                      Email
                    </label>
                    <input id="profile-email" type="email" value={profile.email} disabled className={disabledInputClass} />
                  </div>

                  <div>
                    <label htmlFor="profile-role" className={labelClass}>
                      {t('labelRole')}
                    </label>
                    <input
                      id="profile-role"
                      type="text"
                      value={profile.role === 'siswa' ? t('roleStudent') : t('roleTeacher')}
                      disabled
                      className={disabledInputClass}
                    />
                  </div>
                </div>

                {profile.role === 'siswa' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="profile-nis" className={labelClass}>
                        {t('labelNis')}
                      </label>
                      <input
                        id="profile-nis"
                        type="text"
                        value={profile.nis}
                        onChange={(e) => setProfile((prev) => ({ ...prev, nis: e.target.value }))}
                        className={inputClass}
                        placeholder={t('placeholderNis')}
                      />
                    </div>

                    <div>
                      <label htmlFor="profile-kelas" className={labelClass}>
                        {t('labelClass')}
                      </label>
                      <input
                        id="profile-kelas"
                        type="text"
                        value={profile.kelas}
                        onChange={(e) => setProfile((prev) => ({ ...prev, kelas: e.target.value }))}
                        className={inputClass}
                        placeholder={t('placeholderClass')}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="profile-language" className={labelClass}>
                    {t('labelLanguage')}
                  </label>
                  <select
                    id="profile-language"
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
                    href="/siswa/compiler"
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
              aria-labelledby="danger-zone-heading"
              className={`rounded-xl p-5 sm:p-8 border ${
                isDark ? 'bg-slate-800 border-red-900/60' : 'bg-white border-red-200'
              }`}
            >
              <h2 id="danger-zone-heading" className={`text-base font-semibold ${isDark ? 'text-red-300' : 'text-red-700'}`}>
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
      </div>

      {showDeleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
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
            <h2 id="delete-account-modal-title" className="text-lg font-semibold">
              {t('deleteModalTitle')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {t('deleteModalDesc')}
            </p>
            <ul className={`mt-2 text-sm list-disc list-inside space-y-1 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li>{t('deleteModalList1')}</li>
              <li>{t('deleteModalList2')}</li>
              <li>{t('deleteModalList3')}</li>
            </ul>
            <div className="mt-4">
              <label htmlFor="delete-confirm-input" className={labelClass}>
                {t('deleteModalPrompt')}{' '}
                <strong className="font-mono text-red-700 dark:text-red-300">{t('deleteConfirmKeyword')}</strong>
              </label>
              <input
                id="delete-confirm-input"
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
    </StudentShell>
  )
}
