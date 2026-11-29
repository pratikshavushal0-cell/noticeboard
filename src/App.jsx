import { useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { auth, db } from './firebase'
import './App.css'

const LOGO_URL = 'https://www.academiacollege.edu.np/img/Logo/academiacollege_logo.png'
const FOOTER_LOGO_URL = 'https://www.academiacollege.edu.np/img/logo.png'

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

function formatDate(notice) {
  if (notice.createdAt && notice.createdAt.toDate) {
    return notice.createdAt.toDate().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }
  return 'Just now'
}

function App() {
  // which page is showing: 'home' | 'login' | 'admin'
  const [view, setView] = useState('home')

  // public site
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [selectedNotice, setSelectedNotice] = useState(null)
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // admin
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [adminError, setAdminError] = useState('')

  // watch login state
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthReady(true)
    })
    return stop
  }, [])

  // live notices from the database
  useEffect(() => {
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
  }, [])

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

  function openAdmin() {
    setLoginError('')
    setAdminMessage('')
    setAdminError('')
    setView(user ? 'admin' : 'login')
    window.scrollTo(0, 0)
  }

  function goHome() {
    setView('home')
    window.scrollTo(0, 0)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    setLoggingIn(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      setPassword('')
      setView('admin')
    } catch (err) {
      const code = (err && err.code) || ''
      console.error('Login error:', code, err)

      if (code === 'auth/unauthorized-domain') {
        setLoginError(
          'This website address is not allowed in Firebase yet. Add it under Authentication → Settings → Authorized domains.'
        )
      } else if (code === 'auth/operation-not-allowed') {
        setLoginError(
          'Email/Password login is not turned on in Firebase (Authentication → Sign-in method).'
        )
      } else if (code === 'auth/invalid-api-key' || code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.') {
        setLoginError('The Firebase settings in firebase.js are wrong. Check the apiKey.')
      } else if (code === 'auth/network-request-failed') {
        setLoginError('Network problem. Check your internet connection and try again.')
      } else if (code === 'auth/too-many-requests') {
        setLoginError('Too many attempts. Wait a few minutes and try again.')
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-email'
      ) {
        setLoginError('Wrong email or password. Please try again.')
      } else {
        setLoginError('Login failed (' + (code || 'unknown error') + ').')
      }
    }
    setLoggingIn(false)
  }

  async function handleLogout() {
    await signOut(auth)
    setView('home')
    window.scrollTo(0, 0)
  }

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
      setAdminMessage('Notice published. It is now live on the website.')
    } catch {
      setAdminError('Could not publish the notice. Check that you are logged in as the admin.')
    }
    setSaving(false)
  }

  async function handleDelete(notice) {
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

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand" onClick={goHome} style={{ cursor: 'pointer' }}>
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

        <div className="nav-links">
          {view === 'home' ? (
            <>
              <a href="#home">Home</a>
              <a href="#notices">All Notices</a>
              <a href="#about">About</a>
              <a href="#contact">Contact</a>
            </>
          ) : (
            <button className="nav-text-btn" onClick={goHome}>
              ← Back to website
            </button>
          )}

          {user ? (
            <>
              {view !== 'admin' && (
                <button className="login-btn" onClick={openAdmin}>
                  Dashboard
                </button>
              )}
              <button className="login-btn" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            view !== 'login' && (
              <button className="login-btn" onClick={openAdmin}>
                Admin Login
              </button>
            )
          )}
        </div>
      </nav>

      {view === 'home' && (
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
                      <p className="notice-date">{formatDate(notice)}</p>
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

      {view === 'login' && (
        <main className="admin-page">
          <div className="admin-card login-card">
            <h2>Admin Login</h2>
            <p className="admin-help">
              Only the website admin can log in here.
            </p>

            <form onSubmit={handleLogin} className="admin-form">
              <label htmlFor="admin-email">Email</label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />

              <label htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              {loginError && <p className="form-error">{loginError}</p>}

              <button className="btn-primary" type="submit" disabled={loggingIn}>
                {loggingIn ? 'Logging in...' : 'Log in'}
              </button>
            </form>
          </div>
        </main>
      )}

      {view === 'admin' && (
        <main className="admin-page">
          {!authReady ? (
            <p className="no-results">Checking login...</p>
          ) : !user ? (
            <div className="admin-card login-card">
              <h2>Please log in</h2>
              <p className="admin-help">You need to log in to see the dashboard.</p>
              <button className="btn-primary" onClick={() => setView('login')}>
                Go to login
              </button>
            </div>
          ) : (
            <>
              <div className="admin-head">
                <div>
                  <h2>Admin Dashboard</h2>
                  <p className="admin-help">Logged in as {user.email}</p>
                </div>
              </div>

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

                  {adminError && <p className="form-error">{adminError}</p>}
                  {adminMessage && <p className="form-success">{adminMessage}</p>}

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
                            {notice.category} · {formatDate(notice)}
                          </span>
                        </div>
                        <button
                          className="btn-danger"
                          onClick={() => handleDelete(notice)}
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
        </main>
      )}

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
            <p className="notice-date">{formatDate(selectedNotice)}</p>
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