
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
              <span>MEMBERSHIP MANAGEMENT</span>
            </div>
          </Link>

          <div className="brand-message">
            <span className="brand-eyebrow">
              <span className="eyebrow-line" />
              WELCOME TO RIJAL AL FAJR
            </span>

            <h2>
              Together we build.
              <br />
              <span>Together we grow.</span>
            </h2>

            <p>
              A dedicated platform for our community to stay
              connected, manage attendance and strengthen
              our collective journey.
            </p>

            <div className="brand-features">
              <div>
                <ShieldCheck size={19} />
                <span>Secure Member Access</span>
              </div>

              <div>
                <Users size={19} />
                <span>Community Management</span>
              </div>
            </div>
          </div>

          <div className="brand-footer">
            <span>RIJAL AL FAJR</span>
            <span>ESTABLISHED FOR COMMUNITY</span>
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
            Official Portal
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="auth-content">
          <Outlet />
        </div>

        <footer className="auth-footer">
          <span>© {new Date().getFullYear()} Rijal Al Fajr</span>
          <span>Secure & Private Access</span>
        </footer>
      </section>
    </main>
  )
}

export default AuthLayout
