import { useState } from 'react'

const features = [
  {
    title: 'Timetable generator',
    description: 'Create clash-free schedules for teachers, rooms, classes, and subjects.',
  },
  {
    title: 'Parent–teacher chat',
    description: 'Enable fast, reliable conversations with real-time Socket.io messaging.',
  },
  {
    title: 'Meeting calendar',
    description: 'Book and manage parent–teacher meetings from one responsive interface.',
  },
]

export default function App() {
  const [activeFeature, setActiveFeature] = useState(features[0].title)

  return (
    <main>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">S</span>
          <strong>SchoolSync</strong>
        </div>
        <button className="button button-secondary">Sign in</button>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">One school workspace</p>
          <h1>Keep every school day in sync.</h1>
          <p className="subtitle">
            Plan conflict-free timetables and keep parents, teachers, and administrators connected.
          </p>
          <div className="actions">
            <button className="button button-primary">Open dashboard</button>
            <button className="button button-secondary">View timetable</button>
          </div>
        </div>

        <aside className="preview-card" aria-label="SchoolSync feature preview">
          <p className="preview-label">Today</p>
          <h2>Monday, 9:00 AM</h2>
          <div className="schedule-row">
            <span>09:00</span>
            <div><strong>Mathematics</strong><small>Senior 3 · Room 4</small></div>
          </div>
          <div className="schedule-row">
            <span>11:00</span>
            <div><strong>Parent meeting</strong><small>Conference room</small></div>
          </div>
        </aside>
      </section>

      <section className="features" aria-label="SchoolSync features">
        {features.map((feature) => (
          <button
            className={activeFeature === feature.title ? 'feature-card active' : 'feature-card'}
            key={feature.title}
            onClick={() => setActiveFeature(feature.title)}
          >
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </button>
        ))}
      </section>
    </main>
  )
}
