
import { Outlet, Link } from 'react-router-dom'
import { ShieldCheck, Users, ArrowUpRight } from 'lucide-react'
import './AuthLayout.css'

function AuthLayout() {
  return (
    <main className="auth-layout">
      {/* Left branding section */}
      <section className="auth-brand">
        <div className="brand-content">

          <Link to="/login" className="brand-logo">
            <div className="brand-emblem">
              <ShieldCheck size={30} />
            </div>

            <div>
              <h1>RIJAL AL FAJR</h1>
              <span>COMMUNITY & MEMBERSHIP</span>
            </div>
          </Link>

          <div className="brand-message">
            <span className="brand-eyebrow">
              <span className="eyebrow-line" />
              UNITED IN FAITH AND PURPOSE
            </span>

            <h2>
              Strengthened by faith.
              <br />
              <span>United through service.</span>
            </h2>

            <p>
              A community built upon Islamic values, brotherhood
              and responsibility. Stay connected, participate
              together and serve with sincerity.
            </p>

            <div className="brand-features">
              <div>
                <ShieldCheck size={19} />
                <span>Trust, Responsibility & Amanah</span>
              </div>

              <div>
                <Users size={19} />
                <span>Brotherhood & Community Service</span>
              </div>
            </div>
          </div>

          <div className="brand-footer">
            <span>RIJAL AL FAJR</span>
            <span>UNITED IN BROTHERHOOD</span>
          </div>
        </div>

        <div className="brand-decoration decoration-one" />
        <div className="brand-decoration decoration-two" />
      </section>

      {/* Right authentication section */}
      <section className="auth-main">
        <div className="auth-topbar">
          <span className="auth-topbar-text">
            MEMBER PORTAL
          </span>

          <Link to="/login" className="portal-link">
            Amanah Portal
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="auth-content">
          <Outlet />
        </div>

        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} Rijal Al Fajr</span>
          <span>Trust • Brotherhood • Service</span>
        </footer>
      </section>
    </main>
  )
}

export default AuthLayout
