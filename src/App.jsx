import { useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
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
import { auth, db } from './firebase'
import './App.css'

// The admin emails. They must be the SAME emails written in your Firestore rules.
const ADMIN_EMAILS = [
  'pratikshavushal69@gmail.com',
  'pratikshavushal0@gmail.com',
]

const LOGO_URL = '/logo.png'
const FOOTER_LOGO_URL = '/footer-logo.png'

const CATEGORIES = [
  'Academic',
  'Examination',
  'Events',
  'Holidays',
  'Admissions',
  'General',
]

const emptyForm = {
  title: '',
  category: 'General',
  shortDescription: '',
  description: '',
}

function formatDate(value, withTime) {
  if (value && value.toDate) {
    const date = value.toDate()
    if (withTime) {
      return date.toLocaleString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    }
    return date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  return '—'
}

function authMessage(err) {
  const code = (err && err.code) || ''
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Wrong email or password. Please try again.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.'
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.'
    case 'auth/network-request-failed':
      return 'Network problem. Check your internet connection and try again.'
    case 'auth/unauthorized-domain':
      return 'This website address is not allowed in Firebase yet (Authentication → Settings → Authorized domains).'
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not turned on in Firebase.'
    default:
      return 'Something went wrong (' + (code || 'unknown error') + ').'
  }
}

function App() {
  // ----- login state -----
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profileReady, setProfileReady] = useState(false)
  const signingUp = useRef(false)

  // ----- login / signup form -----
  const [mode, setMode] = useState('login') // 'login' | 'signup' | 'reset'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [agree, setAgree] = useState(false)
  const [authError, setAuthError] = useState('')
  const [authInfo, setAuthInfo] = useState('')
  const [busy, setBusy] = useState(false)

  // ----- website -----
  const [view, setView] = useState('home') // 'home' | 'admin'
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [selectedNotice, setSelectedNotice] = useState(null)
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // ----- admin -----
  const [adminTab, setAdminTab] = useState('notices') // 'notices' | 'users'
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [adminError, setAdminError] = useState('')
  const [users, setUsers] = useState([])
  const [usersError, setUsersError] = useState('')

  const isAdmin = !!user && ADMIN_EMAILS.includes((user.email || '').toLowerCase())
  const blocked = !!(profile && profile.blocked)

  // 1. watch who is logged in
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthReady(true)
      if (!currentUser) {
        setView('home')
        setAdminTab('notices')
      }
    })
    return stop
  }, [])

  // 2. make sure the person has a record in the database, and watch it
  useEffect(() => {
    if (!user) {
      setProfile(null)
      setProfileReady(false)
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
              email: user.email || '',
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

  // 3. notices (only for logged-in people who are not blocked)
  useEffect(() => {
    if (!user || !profileReady || blocked) {
      setNotices([])
      return undefined
    }

    setLoading(true)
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
  }, [user, profileReady, blocked])

  // 4. registered users (admin only)
  useEffect(() => {
    if (!isAdmin) {
      setUsers([])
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

  // ---------- login / signup ----------

  function switchMode(next) {
    setMode(next)
    setAuthError('')
    setAuthInfo('')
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
        setAuthInfo('If this email has an account, a password reset link has been sent.')
      } catch (err) {
        setAuthError(authMessage(err))
      }
      setBusy(false)
      return
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setAuthError('Please enter your name.')
        return
      }
      if (!agree) {
        setAuthError('Please tick the box to agree before creating an account.')
        return
      }

      setBusy(true)
      signingUp.current = true
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password)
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

  async function handleAddNotice(e) {
    e.preventDefault()
    setAdminMessage('')
    setAdminError('')

    if (!form.title.trim() || !form.shortDescription.trim() || !form.description.trim()) {
      setAdminError('Please fill in the title, summary and full details.')
      return
    }

    setSaving(true)
    try {
      await addDoc(collection(db, 'notices'), {
        title: form.title.trim(),
        category: form.category,
        shortDescription: form.shortDescription.trim(),
        description: form.description.trim(),
        createdAt: serverTimestamp(),
      })
      setForm(emptyForm)
      setAdminMessage('Notice published. Logged-in students can now see it.')
    } catch {
      setAdminError('Could not publish the notice. Check that your admin email is in the Firestore rules.')
    }
    setSaving(false)
  }

  async function handleDeleteNotice(notice) {
    const sure = window.confirm('Delete "' + notice.title + '"? This cannot be undone.')
    if (!sure) return
    setAdminMessage('')
    setAdminError('')
    try {
      await deleteDoc(doc(db, 'notices', notice.id))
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
        ? 'Block ' + person.email + '? They will no longer be able to read the notices.'
        : 'Unblock ' + person.email + '?'
    )
    if (!sure) return
    try {
      await updateDoc(doc(db, 'users', person.id), { blocked: makeBlocked })
      setAdminMessage(makeBlocked ? 'User blocked.' : 'User unblocked.')
    } catch {
      setAdminError('Could not change this user.')
    }
  }

  async function deleteUserRecord(person) {
    const sure = window.confirm(
      'Remove the record of ' +
        person.email +
        ' from this list?\n\nTheir login account stays in Firebase (Authentication → Users) until you delete it there. Use Block to stop access.'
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
      .map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(','))
      .join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'registered-users.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  // ---------- helpers for the page ----------

  const filterCategories = ['All', ...CATEGORIES]

  const filteredNotices = notices.filter((notice) => {
    const text = search.toLowerCase()
    const matchesSearch =
      (notice.title || '').toLowerCase().includes(text) ||
      (notice.shortDescription || '').toLowerCase().includes(text) ||
      (notice.description || '').toLowerCase().includes(text)

    const matchesCategory =
      category === 'All' || notice.category === category

    return matchesSearch && matchesCategory
  })

  const brand = (
    <div
      className="brand"
      onClick={() => {
        setView('home')
        window.scrollTo(0, 0)
      }}
      style={{ cursor: 'pointer' }}
    >
      <img
        src={LOGO_URL}
        alt="Academia International College logo"
        style={{ height: '48px', width: 'auto', display: 'block' }}
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
      <div>
        <h3>Academia</h3>
        <p>International College</p>
      </div>
    </div>
  )

  const footer = (
    <footer id="contact">
      <img
        src={FOOTER_LOGO_URL}
        alt="Academia International College logo"
        style={{
          height: '52px',
          width: 'auto',
          display: 'block',
          marginBottom: '16px',
          background: '#fff',
          padding: '8px 12px',
          borderRadius: '10px',
        }}
        onError={(e) => {
          e.currentTarget.style.display = 'none'
        }}
      />
      <h3>Academia International College</h3>
      <p>Gwarko Chowk, Lalitpur-7, Nepal</p>
      <p>Website: www.academiacollege.edu.np</p>
      <p>Email: mail@academiacollege.edu.np</p>
      <p>Phone: 01-5425393 / 5443037</p>
      <p className="copyright">
        © 2026 Academia Digital Notice Board — Student Project
      </p>
    </footer>
  )

  // ---------- screen 1: still checking login ----------

  if (!authReady) {
    return <div className="splash">Loading...</div>
  }

  // ---------- screen 2: not logged in -> login / signup ----------

  if (!user) {
    return (
      <div className="app">
        <nav className="navbar">{brand}</nav>

        <main className="auth-page">
          <div className="auth-intro">
            <p className="hero-label">MEMBERS ONLY</p>
            <h1>Academia Digital Notice Board</h1>
            <p>Log in or create an account to read the college notices.</p>
          </div>

          <div className="admin-card auth-card">
            {mode !== 'reset' && (
              <div className="auth-tabs">
                <button
                  type="button"
                  className={mode === 'login' ? 'tab-btn active' : 'tab-btn'}
                  onClick={() => switchMode('login')}
                >
                  Log in
                </button>
                <button
                  type="button"
                  className={mode === 'signup' ? 'tab-btn active' : 'tab-btn'}
                  onClick={() => switchMode('signup')}
                >
                  Create account
                </button>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <h2>Reset password</h2>
                <p className="admin-help">
                  Enter your email and we will send you a link to choose a new password.
                </p>
              </>
            )}

            <form onSubmit={handleAuthSubmit} className="admin-form">
              {mode === 'signup' && (
                <>
                  <label htmlFor="a-name">Full name</label>
                  <input
                    id="a-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                  />
                </>
              )}

              <label htmlFor="a-email">Email</label>
              <input
                id="a-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />

              {mode !== 'reset' && (
                <>
                  <label htmlFor="a-password">Password</label>
                  <input
                    id="a-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                  />
                </>
              )}

              {mode === 'signup' && (
                <label className="check-row" htmlFor="a-agree">
                  <input
                    id="a-agree"
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                  />
                  <span>
                    I understand that my name and email address will be stored and can be
                    seen by the website admin.
                  </span>
                </label>
              )}

              {authError && <p className="form-error">{authError}</p>}
              {authInfo && <p className="form-success">{authInfo}</p>}

              <button className="btn-primary" type="submit" disabled={busy}>
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Log in'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Send reset link'}
              </button>
            </form>

            <div className="auth-links">
              {mode === 'login' && (
                <button type="button" className="auth-link" onClick={() => switchMode('reset')}>
                  Forgot password?
                </button>
              )}
              {mode === 'reset' && (
                <button type="button" className="auth-link" onClick={() => switchMode('login')}>
                  ← Back to log in
                </button>
              )}
            </div>
          </div>
        </main>

        {footer}
      </div>
    )
  }

  // ---------- screen 3: logged in, waiting for the account record ----------

  if (!profileReady) {
    return <div className="splash">Loading your account...</div>
  }

  // ---------- screen 4: blocked by the admin ----------

  if (blocked && !isAdmin) {
    return (
      <div className="app">
        <nav className="navbar">
          {brand}
          <div className="nav-links">
            <button className="login-btn" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </nav>

        <main className="admin-page">
          <div className="admin-card login-card">
            <h2>Access disabled</h2>
            <p className="admin-help">
              The website admin has turned off access for this account. Please contact the
              college administration if you think this is a mistake.
            </p>
          </div>
        </main>

        {footer}
      </div>
    )
  }

  // ---------- screen 5: the website (and the admin dashboard) ----------

  const showAdmin = view === 'admin' && isAdmin
  const displayName = (profile && profile.name) || user.displayName || user.email

  return (
    <div className="app">
      <nav className="navbar">
        {brand}

        <div className="nav-links">
          {!showAdmin && (
            <>
              <a href="#home">Home</a>
              <a href="#notices">All Notices</a>
              <a href="#about">About</a>
              <a href="#contact">Contact</a>
            </>
          )}

          {showAdmin && (
            <button className="nav-text-btn" onClick={() => setView('home')}>
              ← Back to website
            </button>
          )}

          <span className="greeting">Hi, {displayName}</span>

          {isAdmin && !showAdmin && (
            <button
              className="login-btn"
              onClick={() => {
                setAdminMessage('')
                setAdminError('')
                setView('admin')
                window.scrollTo(0, 0)
              }}
            >
              Dashboard
            </button>
          )}

          <button className="login-btn" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </nav>

      {!showAdmin && (
        <>
          <header className="hero" id="home">
            <div className="hero-text">
              <p className="hero-label">ACADEMIA INTERNATIONAL COLLEGE</p>
              <h1>Academia Digital Notice Board</h1>
              <p>
                Stay informed. Stay connected. Never miss an important college update.
              </p>
              <a href="#notices" className="hero-button">
                Explore Latest Notices
              </a>
            </div>

            <div className="hero-art" aria-hidden="true">
              <div className="sheet sheet-1" data-category="Academic">
                <span></span>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div className="sheet sheet-2" data-category="Examination">
                <span></span>
                <i></i>
                <i></i>
                <i></i>
              </div>
              <div className="sheet sheet-3" data-category="Events">
                <span></span>
                <i></i>
                <i></i>
                <i></i>
              </div>
            </div>
          </header>

          <main>
            <section className="notice-section" id="notices">
              <div className="section-heading">
                <p className="section-label">STAY UPDATED</p>
                <h2>Latest Notices</h2>
                <p>Find the latest announcements and updates from the college.</p>
              </div>

              <div className="filters">
                <input
                  type="text"
                  placeholder="Search notices..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="chips">
                {filterCategories.map((item) => (
                  <button
                    key={item}
                    type="button"
                    data-category={item}
                    className={'chip' + (category === item ? ' active' : '')}
                    onClick={() => setCategory(item)}
                  >
                    {item === 'All' ? 'All notices' : item}
                  </button>
                ))}
              </div>

              <p className="demo-label">STUDENT PROJECT — NOT AN OFFICIAL COLLEGE NOTICE SERVICE</p>

              <div className="notice-grid">
                {loading && <p className="no-results">Loading notices...</p>}

                {!loading && loadError && (
                  <p className="no-results">{loadError}</p>
                )}

                {!loading && !loadError && filteredNotices.length > 0 &&
                  filteredNotices.map((notice) => (
                    <article
                      className="notice-card"
                      key={notice.id}
                      data-category={notice.category}
                    >
                      <span className="notice-category">{notice.category}</span>
                      <p className="notice-date">{formatDate(notice.createdAt)}</p>
                      <h3>{notice.title}</h3>
                      <p>{notice.shortDescription}</p>

                      <button
                        className="read-more"
                        onClick={() => setSelectedNotice(notice)}
                      >
                        Read More →
                      </button>
                    </article>
                  ))}

                {!loading && !loadError && filteredNotices.length === 0 && (
                  <p className="no-results">
                    {notices.length === 0
                      ? 'No notices have been published yet.'
                      : 'No notices found. Try another search or category.'}
                  </p>
                )}
              </div>
            </section>

            <section className="about-section" id="about">
              <p className="section-label">ABOUT THE PROJECT</p>
              <h2>About Academia Digital Notice Board</h2>
              <p>
                The Academia Digital Notice Board is a student project designed
                to make college announcements easier to access. It provides a
                central place where students can view and search important notices.
              </p>
              <p>
                This is a student-developed demonstration project and is not an
                official college-operated notice service.
              </p>
            </section>
          </main>
        </>
      )}

      {showAdmin && (
        <main className="admin-page">
          <div className="admin-head">
            <h2>Admin Dashboard</h2>
            <p className="admin-help">Logged in as {user.email}</p>
          </div>

          <div className="admin-tabs">
            <button
              className={adminTab === 'notices' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => {
                setAdminTab('notices')
                setAdminMessage('')
                setAdminError('')
              }}
            >
              Notices ({notices.length})
            </button>
            <button
              className={adminTab === 'users' ? 'tab-btn active' : 'tab-btn'}
              onClick={() => {
                setAdminTab('users')
                setAdminMessage('')
                setAdminError('')
              }}
            >
              Registered users ({users.length})
            </button>
          </div>

          {adminMessage && <p className="form-success">{adminMessage}</p>}
          {adminError && <p className="form-error">{adminError}</p>}

          {adminTab === 'notices' && (
            <>
              <div className="admin-card">
                <h3>Publish a new notice</h3>

                <form onSubmit={handleAddNotice} className="admin-form">
                  <label htmlFor="n-title">Title</label>
                  <input
                    id="n-title"
                    type="text"
                    value={form.title}
                    onChange={(e) => updateForm('title', e.target.value)}
                  />

                  <label htmlFor="n-category">Category</label>
                  <select
                    id="n-category"
                    value={form.category}
                    onChange={(e) => updateForm('category', e.target.value)}
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="n-short">Short summary (shown on the card)</label>
                  <input
                    id="n-short"
                    type="text"
                    value={form.shortDescription}
                    onChange={(e) => updateForm('shortDescription', e.target.value)}
                  />

                  <label htmlFor="n-full">Full details (shown in the popup)</label>
                  <textarea
                    id="n-full"
                    rows="6"
                    value={form.description}
                    onChange={(e) => updateForm('description', e.target.value)}
                  />

                  <button className="btn-primary" type="submit" disabled={saving}>
                    {saving ? 'Publishing...' : 'Publish notice'}
                  </button>
                </form>
              </div>

              <div className="admin-card">
                <h3>Published notices ({notices.length})</h3>

                {notices.length === 0 ? (
                  <p className="admin-help">Nothing published yet.</p>
                ) : (
                  <ul className="admin-list">
                    {notices.map((notice) => (
                      <li key={notice.id}>
                        <div>
                          <strong>{notice.title}</strong>
                          <span>
                            {notice.category} · {formatDate(notice.createdAt)}
                          </span>
                        </div>
                        <button
                          className="btn-danger"
                          onClick={() => handleDeleteNotice(notice)}
                        >
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}

          {adminTab === 'users' && (
            <div className="admin-card">
              <div className="toolbar">
                <div>
                  <h3>Registered users ({users.length})</h3>
                  <p className="admin-help">
                    Everyone who created an account. Passwords are never visible to anyone,
                    not even you. This is a security feature.
                  </p>
                </div>
                <button
                  className="btn-ghost"
                  onClick={downloadUsersCsv}
                  disabled={users.length === 0}
                >
                  Download list (CSV)
                </button>
              </div>

              {usersError && <p className="form-error">{usersError}</p>}

              {users.length === 0 ? (
                <p className="admin-help">No users yet.</p>
              ) : (
                <ul className="admin-list">
                  {users.map((person) => {
                    const personIsAdmin = ADMIN_EMAILS.includes(
                      (person.email || '').toLowerCase()
                    )
                    return (
                      <li key={person.id}>
                        <div>
                          <strong>
                            {person.name || 'No name'}
                            {personIsAdmin && <em className="badge badge-admin">Admin</em>}
                            {person.blocked && (
                              <em className="badge badge-blocked">Blocked</em>
                            )}
                          </strong>
                          <span>{person.email}</span>
                          <span>
                            Joined {formatDate(person.createdAt, true)} · Last login{' '}
                            {formatDate(person.lastLogin, true)}
                          </span>
                        </div>

                        {!personIsAdmin && (
                          <div className="user-actions">
                            <button
                              className="btn-small"
                              onClick={() => toggleBlock(person)}
                            >
                              {person.blocked ? 'Unblock' : 'Block'}
                            </button>
                            <button
                              className="btn-danger"
                              onClick={() => deleteUserRecord(person)}
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </main>
      )}

      {footer}

      {selectedNotice && (
        <div
          className="modal-overlay"
          onClick={() => setSelectedNotice(null)}
        >
          <div
            className="notice-modal"
            data-category={selectedNotice.category}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => setSelectedNotice(null)}
              aria-label="Close notice"
            >
              ×
            </button>

            <span className="notice-category">
              {selectedNotice.category}
            </span>
            <p className="notice-date">{formatDate(selectedNotice.createdAt)}</p>
            <h2>{selectedNotice.title}</h2>
            <p style={{ whiteSpace: 'pre-line' }}>{selectedNotice.description}</p>

            <button
              className="read-more"
              onClick={() => setSelectedNotice(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default App