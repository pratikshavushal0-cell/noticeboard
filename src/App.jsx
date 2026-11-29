import { useState } from 'react'
import './App.css'

const LOGO_URL = 'https://www.academiacollege.edu.np/img/Logo/academiacollege_logo.png'
const FOOTER_LOGO_URL = 'https://www.academiacollege.edu.np/img/logo.png'

const demoNotices = [
  {
    id: 1,
    title: 'Welcome to the New Academic Session',
    category: 'Academic',
    date: 'Demo Notice',
    shortDescription: 'Important information for students about the new academic session.',
    description:
      'Welcome to Academia International College. Students are requested to stay updated with academic announcements, class schedules and other important information through this digital notice board. Please contact the college administration if you need further information.',
  },
  {
    id: 2,
    title: 'Examination Notice',
    category: 'Examination',
    date: 'Demo Notice',
    shortDescription: 'Students are advised to check examination-related announcements.',
    description:
      'This is a sample examination notice for demonstration purposes. Students should regularly check official college announcements for examination routines, instructions and updates. The details of actual examinations should be confirmed through the college administration.',
  },
  {
    id: 3,
    title: 'Upcoming College Events',
    category: 'Events',
    date: 'Demo Notice',
    shortDescription: 'Stay informed about upcoming activities and college events.',
    description:
      'This sample notice demonstrates how event information can be displayed. Event announcements may include the event name, date, venue and participation details. Please refer to official college announcements for confirmed event information.',
  },
]

function App() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [selectedNotice, setSelectedNotice] = useState(null)

  const categories = [
    'All',
    'Academic',
    'Examination',
    'Events',
    'Holidays',
    'Admissions',
    'General',
  ]

  const filteredNotices = demoNotices.filter((notice) => {
    const matchesSearch =
      notice.title.toLowerCase().includes(search.toLowerCase()) ||
      notice.shortDescription.toLowerCase().includes(search.toLowerCase()) ||
      notice.description.toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      category === 'All' || notice.category === category

    return matchesSearch && matchesCategory
  })

  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">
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
          <a href="#home">Home</a>
          <a href="#notices">All Notices</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
          <button className="login-btn" onClick={() => alert('Admin login will be added in the next step.')}>
            Admin Login
          </button>
        </div>
      </nav>

      <header className="hero" id="home">
        <p className="hero-label">ACADEMIA INTERNATIONAL COLLEGE</p>
        <h1>Academia Digital Notice Board</h1>
        <p>
          Stay informed. Stay connected. Never miss an important college update.
        </p>
        <a href="#notices" className="hero-button">
          Explore Latest Notices
        </a>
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

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === 'All' ? 'All Categories' : item}
                </option>
              ))}
            </select>
          </div>

          <p className="demo-label">DEMO NOTICES — SAMPLE DATA</p>

          <div className="notice-grid">
            {filteredNotices.length > 0 ? (
              filteredNotices.map((notice) => (
                <article className="notice-card" key={notice.id}>
                  <span className="notice-category">{notice.category}</span>
                  <p className="notice-date">{notice.date}</p>
                  <h3>{notice.title}</h3>
                  <p>{notice.shortDescription}</p>

                  <button
                    className="read-more"
                    onClick={() => setSelectedNotice(notice)}
                  >
                    Read More →
                  </button>
                </article>
              ))
            ) : (
              <p className="no-results">
                No notices found. Try another search or category.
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
            <p className="notice-date">{selectedNotice.date}</p>
            <h2>{selectedNotice.title}</h2>
            <p>{selectedNotice.description}</p>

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