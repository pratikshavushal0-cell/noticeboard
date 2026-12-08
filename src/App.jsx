import { useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import {
  ArrowRight,
  ArrowUp,
  Bell,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Images,
  LayoutDashboard,
  LayoutGrid,
  List,
  LogOut,
  Mail,
  MapPin,
  Maximize2,
  Pencil,
  Phone,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { auth, db, googleProvider } from '@/firebase'
import {
  ADMIN_EMAILS,
  CATEGORIES,
  CATEGORY_STYLES,
  CONNECTED_GMAIL,
  authMessage,
  buildGmailComposeUrl,
  formatDate,
  getPhotoImageClass,
  notifyConnectedGmail,
} from '@/lib/noticeHelpers'
import { NoticePhotoPortal, NoticePhotoUploader } from '@/components/PhotoPortal'
import { Reveal } from '@/components/Reveal'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

const LOGO_URL = '/logo.png'
const FOOTER_LOGO_URL = '/footer-logo.png'

const emptyForm = {
  title: '',
  category: 'General',
  shortDescription: '',
  description: '',
  photos: [],
}

function App() {
  // ----- auth state -----
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profileReady, setProfileReady] = useState(false)
  const signingUp = useRef(false)

  // ----- auth form -----
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'reset'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authInfo, setAuthInfo] = useState('')
  const [busy, setBusy] = useState(false)

  // ----- notice board state -----
  const [view, setView] = useState('home') // 'home' | 'admin'
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [onlyWithPhotos, setOnlyWithPhotos] = useState(false)
  const [sortBy, setSortBy] = useState('newest') // 'newest' | 'oldest' | 'photos'
  const [layoutMode, setLayoutMode] = useState('grid') // 'grid' | 'list'
  const [selectedNotice, setSelectedNotice] = useState(null)
  const [lightboxState, setLightboxState] = useState(null) // { photos, index, title }
  const [copiedId, setCopiedId] = useState(null)
  const [scrollState, setScrollState] = useState({ y: 0, progress: 0 })
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // ----- admin state -----
  const [adminTab, setAdminTab] = useState('notices') // 'notices' | 'photos' | 'users'
  const [editingNoticeId, setEditingNoticeId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [adminError, setAdminError] = useState('')
  const [autoSyncGmail, setAutoSyncGmail] = useState(true)
  const [users, setUsers] = useState([])
  const [usersError, setUsersError] = useState('')
  const [userSearch, setUserSearch] = useState('')

  const isAdmin =
    !!user && ADMIN_EMAILS.includes((user.email || '').toLowerCase())
  const effectiveProfile = user ? profile : null
  const isProfileReady = user ? profileReady : false
  const blocked = !!(effectiveProfile && effectiveProfile.blocked)
  const activeNotices = user && isProfileReady && !blocked ? notices : []
  const activeUsers = isAdmin ? users : []
  const isLoadingNotices = Boolean(user && isProfileReady && !blocked && loading)

  // 1. Watch Firebase Auth session
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthReady(true)
      if (!currentUser) {
        setProfile(null)
        setProfileReady(false)
        setNotices([])
        setUsers([])
        setLoading(true)
        setView('home')
        setAdminTab('notices')
      }
    })
    return stop
  }, [])

  // 2. Ensure user profile record exists and listen to changes
  useEffect(() => {
    if (!user) {
      return undefined
    }

    let cancelled = false
    let stopWatching = () => {}
    const ref = doc(db, 'users', user.uid)

    async function start() {
      if (!signingUp.current) {
        try {
          const snap = await getDoc(ref)
          if (snap.exists()) {
            await updateDoc(ref, { lastLogin: serverTimestamp() })
          } else {
            await setDoc(ref, {
              name: user.displayName || '',
              email: (user.email || '').toLowerCase(),
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp(),
            })
          }
        } catch (err) {
          console.error('Profile error:', err)
        }
      }

      if (cancelled) return

      stopWatching = onSnapshot(
        ref,
        (snap) => {
          setProfile(snap.exists() ? snap.data() : {})
          setProfileReady(true)
        },
        () => {
          setProfile({})
          setProfileReady(true)
        }
      )
    }

    start()

    return () => {
      cancelled = true
      stopWatching()
    }
  }, [user])

  // 3. Load notices for authenticated, non-blocked users
  useEffect(() => {
    if (!user || !isProfileReady || blocked) {
      return undefined
    }

    const q = query(collection(db, 'notices'), orderBy('createdAt', 'desc'))
    const stop = onSnapshot(
      q,
      (snapshot) => {
        setNotices(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
        setLoadError('')
      },
      () => {
        setLoading(false)
        setLoadError('Could not load notices. Please try again later.')
      }
    )
    return stop
  }, [user, isProfileReady, blocked])

  // 4. Load registered users (admin only)
  useEffect(() => {
    if (!isAdmin) {
      return undefined
    }

    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'))
    const stop = onSnapshot(
      q,
      (snapshot) => {
        setUsers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setUsersError('')
      },
      () => setUsersError('Could not load the user list.')
    )
    return stop
  }, [isAdmin])

  // 5. Smooth scroll tracking for progress indicator, navbar elevation, and back-to-top
  useEffect(() => {
    let frame = null
    const updateScroll = () => {
      frame = null
      const y = window.scrollY || 0
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight
      const progress =
        docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0
      setScrollState({ y, progress })
    }

    const onScroll = () => {
      if (frame === null) {
        frame = window.requestAnimationFrame(updateScroll)
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame !== null) window.cancelAnimationFrame(frame)
    }
  }, [])

  // 6. Keyboard arrow navigation inside photo lightbox
  useEffect(() => {
    if (!lightboxState || !lightboxState.photos?.length) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        setLightboxState((prev) =>
          prev
            ? { ...prev, index: (prev.index + 1) % prev.photos.length }
            : null
        )
      } else if (e.key === 'ArrowLeft') {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                index:
                  (prev.index - 1 + prev.photos.length) % prev.photos.length,
              }
            : null
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxState])

  // ---------- authentication handlers ----------

  function switchMode(next) {
    setMode(next)
    setAuthError('')
    setAuthInfo('')
  }

  async function handleGoogleSignIn() {
    setAuthError('')
    setAuthInfo('')
    setBusy(true)
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (err) {
      console.error('Google login error:', err)
      setAuthError(authMessage(err))
    }
    setBusy(false)
  }

  async function handleAuthSubmit(e) {
    e.preventDefault()
    setAuthError('')
    setAuthInfo('')
    const cleanEmail = email.trim().toLowerCase()

    if (mode === 'reset') {
      setBusy(true)
      try {
        await sendPasswordResetEmail(auth, cleanEmail)
        setAuthInfo(
          'If this email has an account, a password reset link has been sent.'
        )
      } catch (err) {
        setAuthError(authMessage(err))
      }
      setBusy(false)
      return
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setAuthError('Please enter your full name.')
        return
      }
      if (!agree) {
        setAuthError(
          'Please tick the box to confirm before creating an account.'
        )
        return
      }

      setBusy(true)
      signingUp.current = true
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        )
        await setDoc(doc(db, 'users', cred.user.uid), {
          name: name.trim(),
          email: cleanEmail,
          createdAt: serverTimestamp(),
          lastLogin: serverTimestamp(),
        })
        setPassword('')
      } catch (err) {
        setAuthError(authMessage(err))
      }
      signingUp.current = false
      setBusy(false)
      return
    }

    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password)
      setPassword('')
    } catch (err) {
      console.error('Login error:', err)
      setAuthError(authMessage(err))
    }
    setBusy(false)
  }

  async function handleLogout() {
    await signOut(auth)
    window.scrollTo(0, 0)
  }

  // ---------- admin: notices ----------

  function updateForm(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function startEditNotice(notice) {
    setEditingNoticeId(notice.id)
    setForm({
      title: notice.title || '',
      category: notice.category || 'General',
      shortDescription: notice.shortDescription || '',
      description: notice.description || '',
      photos: Array.isArray(notice.photos) ? notice.photos : [],
    })
    setAdminMessage('')
    setAdminError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEditNotice() {
    setEditingNoticeId(null)
    setForm(emptyForm)
  }

  async function handleSaveNotice(e) {
    e.preventDefault()
    setAdminMessage('')
    setAdminError('')

    if (
      !form.title.trim() ||
      !form.shortDescription.trim() ||
      !form.description.trim()
    ) {
      setAdminError('Please fill in the title, summary, and full details.')
      return
    }

    setSaving(true)
    const photosList = Array.isArray(form.photos) ? form.photos : []
    const payload = {
      title: form.title.trim(),
      category: form.category,
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      photos: photosList,
      coverImage: photosList[0]?.url || '',
      connectedGmail: CONNECTED_GMAIL,
      publishedBy: user.email || CONNECTED_GMAIL,
    }

    try {
      if (editingNoticeId) {
        await updateDoc(doc(db, 'notices', editingNoticeId), {
          ...payload,
          updatedAt: serverTimestamp(),
        })
      } else {
        await addDoc(collection(db, 'notices'), {
          ...payload,
          createdAt: serverTimestamp(),
        })
      }

      let syncNote = ''
      if (autoSyncGmail) {
        const sync = await notifyConnectedGmail({
          action: editingNoticeId ? 'Notice Updated' : 'New Notice Published',
          noticeTitle: payload.title,
          category: payload.category,
          summary: payload.shortDescription,
          photosCount: photosList.length,
          actorEmail: user.email,
        })
        syncNote = sync.sent
          ? ` Gmail notification sent to ${CONNECTED_GMAIL}.`
          : ` Linked with ${CONNECTED_GMAIL}.`
      }

      setForm(emptyForm)
      setEditingNoticeId(null)
      setAdminMessage(
        (editingNoticeId ? 'Notice updated.' : 'Notice published.') + syncNote
      )
    } catch {
      setAdminError(
        `Could not save the notice. Check that ${user.email} is included in your Firestore rules.`
      )
    }
    setSaving(false)
  }

  async function handleDeleteNotice(notice) {
    const sure = window.confirm(
      `Delete "${notice.title}"? This cannot be undone.`
    )
    if (!sure) return
    setAdminMessage('')
    setAdminError('')
    try {
      await deleteDoc(doc(db, 'notices', notice.id))
      if (editingNoticeId === notice.id) {
        cancelEditNotice()
      }
      setAdminMessage('Notice deleted.')
    } catch {
      setAdminError('Could not delete the notice.')
    }
  }

  // ---------- admin: users ----------

  async function toggleBlock(person) {
    setAdminMessage('')
    setAdminError('')
    const makeBlocked = !person.blocked
    const sure = window.confirm(
      makeBlocked
        ? `Block ${person.email}? They will no longer be able to read notices.`
        : `Unblock ${person.email}?`
    )
    if (!sure) return
    try {
      await updateDoc(doc(db, 'users', person.id), { blocked: makeBlocked })
      setAdminMessage(makeBlocked ? 'User blocked.' : 'User unblocked.')
    } catch {
      setAdminError('Could not update this user.')
    }
  }

  async function deleteUserRecord(person) {
    const sure = window.confirm(
      `Remove the record of ${person.email} from this list?\n\nTheir login account stays in Firebase Authentication until deleted there. Use Block to restrict access.`
    )
    if (!sure) return
    setAdminMessage('')
    setAdminError('')
    try {
      await deleteDoc(doc(db, 'users', person.id))
      setAdminMessage('User record removed.')
    } catch {
      setAdminError('Could not remove this user record.')
    }
  }

  function downloadUsersCsv() {
    const rows = [['Name', 'Email', 'Joined', 'Last login', 'Status']]
    users.forEach((person) => {
      rows.push([
        person.name || '',
        person.email || '',
        formatDate(person.createdAt, true),
        formatDate(person.lastLogin, true),
        person.blocked ? 'Blocked' : 'Active',
      ])
    })
    const csv = rows
      .map((row) =>
        row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')
      )
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'registered-users.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  // ---------- computed values ----------

  const filterCategories = ['All', ...CATEGORIES]

  const categoryCounts = activeNotices.reduce((acc, notice) => {
    const key = notice.category || 'General'
    acc[key] = (acc[key] || 0) + 1
    return acc
  }, {})

  const totalPhotoCount = activeNotices.reduce(
    (sum, n) => sum + (Array.isArray(n.photos) ? n.photos.length : 0),
    0
  )

  const noticesWithPhotosCount = activeNotices.filter(
    (n) => Array.isArray(n.photos) && n.photos.length > 0
  ).length

  const filteredNotices = activeNotices
    .filter((notice) => {
      const text = search.toLowerCase().trim()
      const matchesSearch =
        !text ||
        (notice.title || '').toLowerCase().includes(text) ||
        (notice.shortDescription || '').toLowerCase().includes(text) ||
        (notice.description || '').toLowerCase().includes(text)

      const matchesCategory =
        category === 'All' || notice.category === category

      const matchesPhotoFilter =
        !onlyWithPhotos ||
        (Array.isArray(notice.photos) && notice.photos.length > 0)

      return matchesSearch && matchesCategory && matchesPhotoFilter
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') {
        const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0
        const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0
        return ta - tb
      }
      if (sortBy === 'photos') {
        const pa = Array.isArray(a.photos) ? a.photos.length : 0
        const pb = Array.isArray(b.photos) ? b.photos.length : 0
        if (pb !== pa) return pb - pa
      }
      const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0
      const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0
      return tb - ta
    })

  async function handleCopyNotice(notice) {
    if (!notice) return
    const text = `${notice.title}\nCategory: ${notice.category} | Date: ${formatDate(notice.createdAt)}\n\n${notice.description}`
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(notice.id)
      window.setTimeout(() => setCopiedId(null), 2000)
    } catch {
      // clipboard blocked
    }
  }

  const filteredUsers = activeUsers.filter((person) => {
    const text = userSearch.toLowerCase().trim()
    if (!text) return true
    return (
      (person.name || '').toLowerCase().includes(text) ||
      (person.email || '').toLowerCase().includes(text)
    )
  })

  const brand = (
    <button
      type="button"
      onClick={() => {
        setView('home')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }}
      className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d28d9] rounded-lg"
    >
      <img
        src={LOGO_URL}
        alt="Academia International College logo"
        className="h-10 w-auto shrink-0 object-contain"
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
      <div>
        <div className="font-['Plus_Jakarta_Sans',sans-serif] text-base font-bold leading-tight text-[#160f3a]">
          Academia International College
        </div>
        <div className="text-xs font-medium text-slate-500">
          Digital Notice Board
        </div>
      </div>
    </button>
  )

  const footer = (
    <footer
      id="contact"
      className="mt-auto border-t border-slate-800 bg-[#160f3a] text-[#d6ccf5]"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-4">
            <img
              src={FOOTER_LOGO_URL}
              alt="Academia International College logo"
              className="h-12 w-auto rounded-lg bg-white px-3 py-2"
              onError={(e) => {
                e.currentTarget.style.display = 'none'
              }}
            />
            <div>
              <h3 className="text-lg font-bold text-white">
                Academia International College
              </h3>
              <p className="mt-1 text-sm text-[#b9aedf]">
                Centralized student notice portal for academic updates,
                examinations, events, and photo circulars.
              </p>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <h4 className="font-semibold text-white">Campus Contact</h4>
            <p className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#ffc83d]" />
              Gwarko Chowk, Lalitpur-7, Nepal
            </p>
            <p className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#ffc83d]" />
              www.academiacollege.edu.np
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#ffc83d]" />
              01-5425393 / 5443037
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h4 className="font-semibold text-white">Connected Notice Gmail</h4>
            <p className="text-[#b9aedf]">
              Notice updates and photo submissions are linked directly with:
            </p>
            <a
              href={buildGmailComposeUrl({
                subject: 'Notice Desk Inquiry — Academia International College',
              })}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Mail className="h-4 w-4 text-[#ffc83d]" />
              {CONNECTED_GMAIL}
              <ExternalLink className="h-3.5 w-3.5 opacity-75" />
            </a>
          </div>
        </div>

        <Separator className="my-8 bg-white/15" />

        <div className="flex flex-col justify-between gap-2 text-xs text-[#9d92cc] sm:flex-row sm:items-center">
          <p>© 2026 Academia Digital Notice Board — Student Project</p>
          <p>Official Gmail Desk: {CONNECTED_GMAIL}</p>
        </div>
      </div>
    </footer>
  )

  // ---------- screen 1: checking auth ----------

  if (!authReady) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f8fafc]">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#160f3a] shadow-xs">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#6d28d9]" />
          Loading portal...
        </div>
      </div>
    )
  }

  // ---------- screen 2: login / signup ----------

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f8fafc]">
        <header className="sticky top-0 z-40 border-b border-slate-200 border-t-2 border-t-[#6d28d9] bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            {brand}
            <a
              href={buildGmailComposeUrl({
                subject: 'Notice Board Support — Academia International College',
              })}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#6d28d9] sm:inline-flex"
            >
              <Mail className="h-3.5 w-3.5" />
              {CONNECTED_GMAIL}
            </a>
          </div>
        </header>

        <main className="flex-1 bg-gradient-to-b from-[#160f3a] via-[#271761] to-[#f8fafc] py-12 sm:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
            <div className="animate-hero-enter space-y-5 text-white">
              <div className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#ffc83d]">
                <Building2 className="h-3.5 w-3.5" />
                ACADEMIA STUDENT & ADMIN PORTAL
              </div>
              <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
                Academia Digital Notice Board
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#dfd7fb]">
                Sign in with your college Gmail or student account to read the
                latest academic notices, exam schedules, event circulars, and
                attached notice photos.
              </p>

              <div className="grid max-w-lg grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-lg border border-white/15 bg-white/10 p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Camera className="h-4 w-4 text-[#ffc83d]" />
                    Photo Notice Portal
                  </div>
                  <p className="mt-1 text-xs text-[#cfc4f7]">
                    View official circulars and event photos directly inside notices.
                  </p>
                </div>
                <div className="rounded-lg border border-white/15 bg-white/10 p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Mail className="h-4 w-4 text-[#ffc83d]" />
                    Gmail Connected
                  </div>
                  <p className="mt-1 truncate text-xs text-[#cfc4f7]">
                    {CONNECTED_GMAIL}
                  </p>
                </div>
              </div>
            </div>

            <Card className="animate-hero-enter border-slate-200 shadow-xl">
              <CardHeader className="pb-4">
                {mode !== 'reset' ? (
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className={`rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                        mode === 'login'
                          ? 'bg-white text-[#160f3a] shadow-xs'
                          : 'text-slate-500 hover:text-[#160f3a]'
                      }`}
                    >
                      Log in
                    </button>
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className={`rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
                        mode === 'signup'
                          ? 'bg-white text-[#160f3a] shadow-xs'
                          : 'text-slate-500 hover:text-[#160f3a]'
                      }`}
                    >
                      Create account
                    </button>
                  </div>
                ) : (
                  <div>
                    <CardTitle>Reset password</CardTitle>
                    <CardDescription className="mt-1">
                      Enter your email address and we will send a password reset link.
                    </CardDescription>
                  </div>
                )}
              </CardHeader>

              <CardContent className="space-y-4">
                {mode !== 'reset' && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-center border-slate-300 font-semibold"
                      disabled={busy}
                      onClick={handleGoogleSignIn}
                    >
                      <Mail className="h-4 w-4 text-[#6d28d9]" />
                      Continue with Google (Gmail)
                    </Button>

                    <div className="relative flex items-center py-1">
                      <Separator className="flex-1" />
                      <span className="px-3 text-xs font-medium uppercase text-slate-500">
                        or with email
                      </span>
                      <Separator className="flex-1" />
                    </div>
                  </>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                  {mode === 'signup' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="a-name">Full name</Label>
                      <Input
                        id="a-name"
                        type="text"
                        placeholder="e.g. Pratiksha Bhusal"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="a-email">Email</Label>
                    <Input
                      id="a-email"
                      type="email"
                      placeholder="you@academiacollege.edu.np"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="username"
                      required
                    />
                  </div>

                  {mode !== 'reset' && (
                    <div className="space-y-1.5">
                      <Label htmlFor="a-password">Password</Label>
                      <Input
                        id="a-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={
                          mode === 'signup' ? 'new-password' : 'current-password'
                        }
                        minLength={6}
                        required
                      />
                    </div>
                  )}

                  {mode === 'signup' && (
                    <label
                      htmlFor="a-agree"
                      className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-slate-500 cursor-pointer"
                    >
                      <input
                        id="a-agree"
                        type="checkbox"
                        checked={agree}
                        onChange={(e) => setAgree(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#6d28d9]"
                      />
                      <span>
                        I understand that my name and email address will be
                        stored and visible to the portal administrator.
                      </span>
                    </label>
                  )}

                  {authError && <Alert variant="destructive">{authError}</Alert>}
                  {authInfo && <Alert variant="success">{authInfo}</Alert>}

                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy
                      ? 'Please wait...'
                      : mode === 'login'
                        ? 'Log in'
                        : mode === 'signup'
                          ? 'Create account'
                          : 'Send reset link'}
                  </Button>
                </form>

                <div className="pt-1 text-center">
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="text-xs font-semibold text-[#6d28d9] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                  {mode === 'reset' && (
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="text-xs font-semibold text-[#6d28d9] hover:underline cursor-pointer"
                    >
                      ← Back to log in
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>

        {footer}
      </div>
    )
  }

  // ---------- screen 3: loading profile ----------

  if (!isProfileReady) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f8fafc]">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#160f3a] shadow-xs">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#6d28d9]" />
          Loading your account...
        </div>
      </div>
    )
  }

  // ---------- screen 4: blocked account ----------

  if (blocked && !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f8fafc]">
        <header className="border-b border-slate-200 border-t-2 border-t-[#6d28d9] bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            {brand}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-16">
          <Card className="w-full border-[#fecdd3]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#9f1239]">
                <ShieldAlert className="h-5 w-5" />
                Access disabled
              </CardTitle>
              <CardDescription>
                The administrator has turned off access for this account. Contact{' '}
                {CONNECTED_GMAIL} if you believe this is a mistake.
              </CardDescription>
            </CardHeader>
          </Card>
        </main>

        {footer}
      </div>
    )
  }

  // ---------- screen 5: main portal & admin dashboard ----------

  const showAdmin = view === 'admin' && isAdmin
  const displayName =
    (effectiveProfile && effectiveProfile.name) || user.displayName || user.email

  return (
    <div className="flex min-h-screen flex-col bg-[#f8fafc]">
      {/* Sticky Institutional Navbar */}
      <header
        className={`sticky top-0 z-40 border-b border-t-2 border-t-[#6d28d9] bg-white/95 backdrop-blur transition-shadow duration-200 ${
          scrollState.y > 10
            ? 'border-slate-200/90 shadow-sm'
            : 'border-slate-200'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {brand}

          <nav className="flex items-center gap-2 sm:gap-4">
            {!showAdmin ? (
              <div className="hidden items-center gap-6 text-sm font-medium text-slate-700 md:flex">
                <a
                  href="#home"
                  className="transition-colors hover:text-[#6d28d9]"
                >
                  Overview
                </a>
                <a
                  href="#notices"
                  className="transition-colors hover:text-[#6d28d9]"
                >
                  All Notices
                </a>
                <a
                  href="#about"
                  className="transition-colors hover:text-[#6d28d9]"
                >
                  About
                </a>
                <a
                  href="#contact"
                  className="transition-colors hover:text-[#6d28d9]"
                >
                  Contact
                </a>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView('home')}
              >
                ← Back to Notice Board
              </Button>
            )}

            <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-[#f8fafc] px-3 py-1 text-xs font-medium text-slate-700 sm:flex">
              <span className="h-2 w-2 rounded-full bg-[#10b981]" />
              <span className="max-w-[140px] truncate">{displayName}</span>
            </div>

            {isAdmin && !showAdmin && (
              <>
                <Button
                  size="sm"
                  onClick={() => {
                    setAdminMessage('')
                    setAdminError('')
                    setAdminTab('notices')
                    setView('admin')
                    window.scrollTo(0, 0)
                  }}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin Portal</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setAdminMessage('')
                    setAdminError('')
                    setAdminTab('photos')
                    setView('admin')
                    window.scrollTo(0, 0)
                  }}
                >
                  <Camera className="h-4 w-4" />
                  <span className="hidden lg:inline">Photo Portal</span>
                </Button>
              </>
            )}

            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </Button>
          </nav>
        </div>
        {!showAdmin && (
          <div className="h-[2px] w-full bg-slate-100">
            <div
              className="h-full bg-[#6d28d9] transition-[width] duration-75 ease-out"
              style={{ width: `${scrollState.progress}%` }}
            />
          </div>
        )}
      </header>

      {!showAdmin && (
        <>
          {/* Grounded Institutional Header Band */}
          <section
            id="home"
            className="border-b border-slate-800 bg-gradient-to-r from-[#160f3a] via-[#2b1768] to-[#4c1d95] text-white"
          >
            <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:px-8">
              <div className="animate-hero-enter space-y-4">
                <div className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#ffc83d]">
                  <Bell className="h-3.5 w-3.5" />
                  ACADEMIA INTERNATIONAL COLLEGE
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Digital Notice Board
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[#dfd7fb] sm:text-base">
                  Access verified college announcements, examination schedules,
                  holiday notices, and official notice photo attachments in one
                  organized student portal.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button variant="accent" asChild>
                    <a href="#notices">
                      Browse Notices
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </Button>
                  {isAdmin && (
                    <Button
                      variant="outline"
                      className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                      onClick={() => {
                        setAdminTab('photos')
                        setView('admin')
                        window.scrollTo(0, 0)
                      }}
                    >
                      <Camera className="h-4 w-4 text-[#ffc83d]" />
                      Open Photo Portal
                    </Button>
                  )}
                </div>
              </div>

              {/* Real Portal Summary Card */}
              <div
                style={{ animationDelay: '90ms' }}
                className="animate-hero-enter rounded-xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs"
              >
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#cfc4f7]">
                    Portal Summary
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34d399]">
                    <span className="h-2 w-2 rounded-full bg-[#34d399]" />
                    Live Sync
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-white/10 p-3">
                    <div className="text-2xl font-bold text-white">
                      {notices.length}
                    </div>
                    <div className="text-xs text-[#cfc4f7]">
                      Published Notices
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/10 p-3">
                    <div className="text-2xl font-bold text-white">
                      {totalPhotoCount}
                    </div>
                    <div className="text-xs text-[#cfc4f7]">
                      Notice Photos
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#160f3a]/50 px-3 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-[#e9e2ff]">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#ffc83d]" />
                    <span className="truncate">{CONNECTED_GMAIL}</span>
                  </div>
                  <a
                    href={buildGmailComposeUrl({
                      subject: 'Notice Submission — Academia Digital Notice Board',
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 font-semibold text-[#ffc83d] hover:underline"
                  >
                    Email Desk
                  </a>
                </div>
              </div>
            </div>
          </section>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
            {/* Notices Section */}
            <section id="notices" className="space-y-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6d28d9]">
                    Notice Feed
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#160f3a] sm:text-3xl">
                    Latest College Notices
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Student project demonstration portal · Connected with{' '}
                    <span className="font-medium text-slate-700">
                      {CONNECTED_GMAIL}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                  <select
                    aria-label="Sort notices"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d28d9]/30"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="photos">With photos first</option>
                  </select>

                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setLayoutMode('grid')}
                      aria-label="Grid view"
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        layoutMode === 'grid'
                          ? 'bg-slate-100 text-slate-900'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayoutMode('list')}
                      aria-label="List view"
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        layoutMode === 'list'
                          ? 'bg-slate-100 text-slate-900'
                          : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      Row List
                    </button>
                  </div>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Search notices by title, summary, or details..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10 pr-9"
                    />
                    {search && (
                      <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => setSearch('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant={onlyWithPhotos ? 'default' : 'outline'}
                    size="default"
                    onClick={() => setOnlyWithPhotos((v) => !v)}
                    className="shrink-0"
                  >
                    <Images className="h-4 w-4" />
                    With Photos ({noticesWithPhotosCount})
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {filterCategories.map((item) => {
                    const active = category === item
                    const count =
                      item === 'All' ? notices.length : categoryCounts[item] || 0
                    const style = CATEGORY_STYLES[item]
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setCategory(item)}
                        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-[#6d28d9] bg-[#6d28d9] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {item !== 'All' && style && (
                          <span
                            className={`h-2 w-2 rounded-full ${
                              active ? 'bg-white' : style.dot
                            }`}
                          />
                        )}
                        <span>{item === 'All' ? 'All Notices' : item}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-200/80 text-slate-800'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Aligned Notice Grid or List */}
              {isLoadingNotices && (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
                    />
                  ))}
                </div>
              )}

              {!isLoadingNotices && loadError && (
                <Alert variant="destructive">{loadError}</Alert>
              )}

              {!isLoadingNotices && !loadError && filteredNotices.length === 0 && (
                <Card className="border-dashed py-12 text-center">
                  <CardContent className="pt-0">
                    <FileText className="mx-auto h-8 w-8 text-slate-400" />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      {activeNotices.length === 0
                        ? 'No notices have been published yet.'
                        : 'No notices match your current search or filters.'}
                    </p>
                    {(search || category !== 'All' || onlyWithPhotos) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        onClick={() => {
                          setSearch('')
                          setCategory('All')
                          setOnlyWithPhotos(false)
                        }}
                      >
                        Reset filters
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}

              {!isLoadingNotices &&
                !loadError &&
                filteredNotices.length > 0 &&
                layoutMode === 'grid' && (
                  <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {filteredNotices.map((notice, index) => {
                      const catStyle =
                        CATEGORY_STYLES[notice.category] ||
                        CATEGORY_STYLES.General
                      const photos = Array.isArray(notice.photos)
                        ? notice.photos
                        : []
                      return (
                        <Reveal
                          key={notice.id}
                          delay={Math.min(index, 5) * 45}
                          className="h-full"
                        >
                          <Card className="flex h-full flex-col overflow-hidden transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
                            {/* Uniform top category bar */}
                            <div className={`h-1.5 w-full ${catStyle.bar}`} />

                            {/* Row 1: Category + Date (aligned across every row) */}
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between gap-2">
                                <Badge className={catStyle.badge}>
                                  {notice.category}
                                </Badge>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatDate(notice.createdAt)}
                                </span>
                              </div>

                              {/* Row 2: Fixed 2-line title container so cards align horizontally */}
                              <CardTitle className="mt-2.5 line-clamp-2 min-h-[3rem] text-lg">
                                {notice.title}
                              </CardTitle>
                            </CardHeader>

                            {/* Row 3: Summary + optional cover photo */}
                            <CardContent className="flex flex-1 flex-col gap-3 pb-4">
                              <p className="line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed text-slate-600">
                                {notice.shortDescription}
                              </p>

                              {photos.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedNotice(notice)}
                                  className="group relative mt-auto aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 cursor-pointer"
                                >
                                  <img
                                    src={photos[0].url}
                                    alt={photos[0].caption || notice.title}
                                    className={`${getPhotoImageClass(photos[0])} transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
                                  />
                                  {photos.length > 1 && (
                                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#160f3a]/85 px-2 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                                      <Images className="h-3 w-3" />+
                                      {photos.length - 1}
                                    </span>
                                  )}
                                </button>
                              )}
                            </CardContent>

                            {/* Row 4: Uniform bottom action bar */}
                            <CardFooter className="mt-auto justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
                              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                {photos.length > 0 ? (
                                  <>
                                    <Camera className="h-3.5 w-3.5 text-[#6d28d9]" />
                                    {photos.length} photo
                                    {photos.length === 1 ? '' : 's'}
                                  </>
                                ) : (
                                  <>
                                    <FileText className="h-3.5 w-3.5" />
                                    Text circular
                                  </>
                                )}
                              </span>
                              <Button
                                type="button"
                                variant="link"
                                size="sm"
                                onClick={() => setSelectedNotice(notice)}
                                className="h-auto p-0 text-xs font-semibold text-[#6d28d9]"
                              >
                                Read notice
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            </CardFooter>
                          </Card>
                        </Reveal>
                      )
                    })}
                  </div>
                )}

              {!isLoadingNotices &&
                !loadError &&
                filteredNotices.length > 0 &&
                layoutMode === 'list' && (
                  <Reveal>
                    <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
                      {filteredNotices.map((notice) => {
                        const catStyle =
                          CATEGORY_STYLES[notice.category] ||
                          CATEGORY_STYLES.General
                        const photos = Array.isArray(notice.photos)
                          ? notice.photos
                          : []
                        return (
                          <div
                            key={notice.id}
                            className="flex flex-col gap-4 p-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-4">
                              {photos.length > 0 ? (
                                <img
                                  src={photos[0].url}
                                  alt={notice.title}
                                  className={`h-20 w-24 shrink-0 rounded-lg border border-slate-200 ${getPhotoImageClass(photos[0])}`}
                                />
                              ) : (
                                <div className="flex h-20 w-24 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#f8fafc] text-[#6d28d9]">
                                  <FileText className="h-5 w-5" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge className={catStyle.badge}>
                                    {notice.category}
                                  </Badge>
                                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {formatDate(notice.createdAt)}
                                  </span>
                                  {photos.length > 0 && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6d28d9]">
                                      <Camera className="h-3.5 w-3.5" />
                                      {photos.length} photo
                                      {photos.length === 1 ? '' : 's'}
                                    </span>
                                  )}
                                </div>
                                <h3 className="truncate text-base font-semibold text-[#160f3a]">
                                  {notice.title}
                                </h3>
                                <p className="line-clamp-1 text-sm text-slate-500">
                                  {notice.shortDescription}
                                </p>
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedNotice(notice)}
                              className="shrink-0 self-end sm:self-center"
                            >
                              Read notice
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        )
                      })}
                    </div>
                  </Reveal>
                )}
            </section>

            {/* About & Gmail Desk Section */}
            <section id="about" className="mt-14">
              <Reveal>
                <Card className="border-l-4 border-l-[#6d28d9]">
                  <CardContent className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.9fr] lg:items-center">
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#6d28d9]">
                        About the Portal
                      </p>
                      <h2 className="text-2xl font-bold text-[#160f3a]">
                        Academia Digital Notice Board
                      </h2>
                      <p className="text-sm leading-relaxed text-slate-600">
                        Built as a student project for Academia International
                        College to make important academic circulars, exam
                        routines, holiday announcements, and notice photos easy
                        to find in one place.
                      </p>
                      <p className="text-xs text-slate-500">
                        Note: This is a student-developed demonstration portal
                        and is not an official college-operated notice service.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#160f3a]">
                        <Mail className="h-4 w-4 text-[#6d28d9]" />
                        Notice Desk Gmail Connection
                      </div>
                      <p className="text-xs leading-relaxed text-slate-500">
                        Have an announcement or notice photo to share? Send it
                        directly to the connected notice desk Gmail:
                      </p>
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#160f3a]">
                        {CONNECTED_GMAIL}
                      </div>
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        className="w-full"
                        asChild
                      >
                        <a
                          href={buildGmailComposeUrl({
                            subject:
                              'Notice / Photo Submission — Academia Digital Notice Board',
                            body: 'Notice Title:\nCategory:\nDetails:\n',
                          })}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Mail className="h-4 w-4" />
                          Send Notice or Photo via Gmail
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Reveal>
            </section>
          </main>
        </>
      )}

      {/* Admin & Photo Portal */}
      {showAdmin && (
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#6d28d9]" />
                <h1 className="text-2xl font-bold text-[#160f3a]">
                  Admin & Photo Portal
                </h1>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Signed in as{' '}
                <span className="font-medium text-[#160f3a]">{user.email}</span>
              </p>
            </div>

            <div className="flex flex-col items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 sm:items-end">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#160f3a]">
                <Mail className="h-3.5 w-3.5 text-[#6d28d9]" />
                Connected Gmail: {CONNECTED_GMAIL}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSyncGmail}
                  onChange={(e) => setAutoSyncGmail(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#6d28d9]"
                />
                Auto-notify Gmail when notices or photos are saved
              </label>
            </div>
          </div>

          <Tabs
            value={adminTab}
            onValueChange={(val) => {
              setAdminTab(val)
              setAdminMessage('')
              setAdminError('')
            }}
          >
            <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
              <TabsTrigger value="notices">
                <FileText className="h-4 w-4" />
                Notices ({notices.length})
              </TabsTrigger>
              <TabsTrigger value="photos">
                <Camera className="h-4 w-4" />
                Photo Portal ({totalPhotoCount})
              </TabsTrigger>
              <TabsTrigger value="users">
                <Users className="h-4 w-4" />
                Registered Users ({users.length})
              </TabsTrigger>
            </TabsList>

            {adminMessage && (
              <Alert variant="success" className="mt-4">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{adminMessage}</span>
              </Alert>
            )}
            {adminError && (
              <Alert variant="destructive" className="mt-4">
                <span>{adminError}</span>
              </Alert>
            )}

            <TabsContent value="notices" className="space-y-6">
              <Card>
                <CardHeader className="border-b border-slate-200 pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <PlusCircle className="h-5 w-5 text-[#6d28d9]" />
                        {editingNoticeId
                          ? 'Edit Notice & Photos'
                          : 'Publish a New Notice'}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Fill in the notice details and optionally attach photos
                        directly below.
                      </CardDescription>
                    </div>
                    {editingNoticeId && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={cancelEditNotice}
                      >
                        Cancel Edit
                      </Button>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="pt-5">
                  <form onSubmit={handleSaveNotice} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
                      <div className="space-y-1.5">
                        <Label htmlFor="n-title">Notice Title</Label>
                        <Input
                          id="n-title"
                          type="text"
                          placeholder="e.g. BSc CSIT 5th Semester Exam Routine"
                          value={form.title}
                          onChange={(e) => updateForm('title', e.target.value)}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="n-category">Category</Label>
                        <select
                          id="n-category"
                          value={form.category}
                          onChange={(e) =>
                            updateForm('category', e.target.value)
                          }
                          className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#160f3a] shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6d28d9]/30 focus-visible:border-[#6d28d9]"
                        >
                          {CATEGORIES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="n-short">
                        Short Summary (shown on the notice card)
                      </Label>
                      <Input
                        id="n-short"
                        type="text"
                        placeholder="Brief one or two line summary..."
                        value={form.shortDescription}
                        onChange={(e) =>
                          updateForm('shortDescription', e.target.value)
                        }
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="n-full">
                        Full Details (shown when opened)
                      </Label>
                      <Textarea
                        id="n-full"
                        rows={5}
                        placeholder="Write the complete notice details, dates, instructions..."
                        value={form.description}
                        onChange={(e) =>
                          updateForm('description', e.target.value)
                        }
                      />
                    </div>

                    <Separator />

                    <NoticePhotoUploader
                      photos={form.photos}
                      onChange={(nextPhotos) =>
                        updateForm('photos', nextPhotos)
                      }
                      disabled={saving}
                    />

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Button type="submit" disabled={saving}>
                        {saving
                          ? 'Saving...'
                          : editingNoticeId
                            ? 'Save Changes'
                            : 'Publish Notice'}
                      </Button>
                      {editingNoticeId && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={cancelEditNotice}
                        >
                          Reset Form
                        </Button>
                      )}
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base">
                    Published Notices ({notices.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {notices.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">
                      Nothing published yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {notices.map((notice) => {
                        const catStyle =
                          CATEGORY_STYLES[notice.category] ||
                          CATEGORY_STYLES.General
                        const photoCount = Array.isArray(notice.photos)
                          ? notice.photos.length
                          : 0
                        return (
                          <div
                            key={notice.id}
                            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className={catStyle.badge}>
                                  {notice.category}
                                </Badge>
                                <span className="text-xs text-slate-500">
                                  {formatDate(notice.createdAt)}
                                </span>
                                {photoCount > 0 && (
                                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6d28d9]">
                                    <Camera className="h-3.5 w-3.5" />
                                    {photoCount} photo
                                    {photoCount === 1 ? '' : 's'}
                                  </span>
                                )}
                              </div>
                              <p className="truncate font-semibold text-[#160f3a]">
                                {notice.title}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => startEditNotice(notice)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteNotice(notice)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="photos">
              <NoticePhotoPortal
                notices={notices}
                userEmail={user.email}
                autoSyncGmail={autoSyncGmail}
                onSelectNoticeForView={(notice) => setSelectedNotice(notice)}
                onGoToCreateNotice={() => setAdminTab('notices')}
              />
            </TabsContent>

            <TabsContent value="users">
              <Card>
                <CardHeader className="border-b border-slate-200 pb-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <CardTitle className="text-lg">
                        Registered Users ({users.length})
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Accounts registered in the notice board. Passwords are
                        never stored or visible.
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={downloadUsersCsv}
                      disabled={users.length === 0}
                    >
                      <Download className="h-4 w-4" />
                      Export CSV
                    </Button>
                  </div>

                  <div className="relative mt-3 max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="text"
                      placeholder="Filter users by name or email..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  {usersError && (
                    <div className="p-4">
                      <Alert variant="destructive">{usersError}</Alert>
                    </div>
                  )}

                  {filteredUsers.length === 0 ? (
                    <p className="p-6 text-sm text-slate-500">
                      No matching users found.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {filteredUsers.map((person) => {
                        const personIsAdmin = ADMIN_EMAILS.includes(
                          (person.email || '').toLowerCase()
                        )
                        return (
                          <div
                            key={person.id}
                            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-[#160f3a]">
                                  {person.name || 'No name'}
                                </span>
                                {personIsAdmin && <Badge>Admin</Badge>}
                                {person.blocked && (
                                  <Badge variant="destructive">Blocked</Badge>
                                )}
                              </div>
                              <p className="text-sm text-slate-700">
                                {person.email}
                              </p>
                              <p className="text-xs text-slate-500">
                                Joined {formatDate(person.createdAt, true)} ·
                                Last login {formatDate(person.lastLogin, true)}
                              </p>
                            </div>

                            {!personIsAdmin && (
                              <div className="flex shrink-0 items-center gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => toggleBlock(person)}
                                >
                                  {person.blocked ? 'Unblock' : 'Block'}
                                </Button>
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteUserRecord(person)}
                                >
                                  Remove
                                </Button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      )}

      {footer}

      {/* Notice Detail Dialog */}
      <Dialog
        open={!!selectedNotice}
        onOpenChange={(open) => {
          if (!open) setSelectedNotice(null)
        }}
      >
        <DialogContent>
          {selectedNotice && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={
                      (
                        CATEGORY_STYLES[selectedNotice.category] ||
                        CATEGORY_STYLES.General
                      ).badge
                    }
                  >
                    {selectedNotice.category}
                  </Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(selectedNotice.createdAt)}
                  </span>
                </div>
                <DialogTitle className="pt-2 text-2xl">
                  {selectedNotice.title}
                </DialogTitle>
                <DialogDescription>
                  Published via Academia Notice Portal ({CONNECTED_GMAIL})
                </DialogDescription>
              </DialogHeader>

              <Separator />

              <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {selectedNotice.description}
              </div>

              {Array.isArray(selectedNotice.photos) &&
                selectedNotice.photos.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6d28d9]">
                        <Camera className="h-4 w-4" />
                        Attached Photos ({selectedNotice.photos.length})
                      </div>
                      <span className="text-xs text-slate-500">
                        Click a photo to zoom
                      </span>
                    </div>
                    <div
                      className={`grid gap-3 ${
                        selectedNotice.photos.length === 1
                          ? 'grid-cols-1'
                          : 'grid-cols-1 sm:grid-cols-2'
                      }`}
                    >
                      {selectedNotice.photos.map((photo, idx) => (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() =>
                            setLightboxState({
                              photos: selectedNotice.photos,
                              index: idx,
                              title: selectedNotice.title,
                            })
                          }
                          className="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-left transition-colors hover:border-slate-300 cursor-pointer"
                        >
                          <div className="relative flex w-full items-center justify-center overflow-hidden bg-slate-100">
                            <img
                              src={photo.url}
                              alt={photo.caption || selectedNotice.title}
                              className="max-h-[420px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#160f3a]/75 px-2 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                              <Maximize2 className="h-3 w-3" />
                              Zoom
                            </span>
                          </div>
                          {photo.caption && (
                            <p className="border-t border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                              {photo.caption}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleCopyNotice(selectedNotice)}
                >
                  {copiedId === selectedNotice.id ? (
                    <>
                      <Check className="h-4 w-4 text-[#10b981]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Notice
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setSelectedNotice(null)}
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Fullscreen Photo Lightbox */}
      <Dialog
        open={!!lightboxState}
        onOpenChange={(open) => {
          if (!open) setLightboxState(null)
        }}
      >
        <DialogContent className="max-w-4xl p-4 sm:p-5">
          {lightboxState &&
            lightboxState.photos?.[lightboxState.index] && (() => {
              const activePhoto = lightboxState.photos[lightboxState.index]
              const total = lightboxState.photos.length
              return (
                <div className="space-y-3">
                  <DialogHeader>
                    <div className="flex items-center justify-between gap-2 pr-6">
                      <DialogTitle className="truncate text-base">
                        {activePhoto.caption ||
                          activePhoto.name ||
                          lightboxState.title ||
                          'Notice Photo'}
                      </DialogTitle>
                      {total > 1 && (
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {lightboxState.index + 1} / {total}
                        </span>
                      )}
                    </div>
                  </DialogHeader>
                  <div className="relative overflow-hidden rounded-lg bg-[#0f172a]">
                    <img
                      src={activePhoto.url}
                      alt={activePhoto.caption || 'Notice attachment'}
                      className="max-h-[76vh] w-full object-contain"
                    />
                    {total > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setLightboxState((prev) => ({
                              ...prev,
                              index: (prev.index - 1 + total) % total,
                            }))
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-900 shadow-md transition-transform hover:scale-105 cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setLightboxState((prev) => ({
                              ...prev,
                              index: (prev.index + 1) % total,
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-900 shadow-md transition-transform hover:scale-105 cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )
            })()}
        </DialogContent>
      </Dialog>

      {/* Smooth Back-to-Top Button */}
      {scrollState.y > 420 && (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#160f3a] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#6d28d9] hover:text-white cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </div>
  )
}

export default App
