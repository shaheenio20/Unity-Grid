import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
import { authClient } from '../../../lib/authClient'
import { useCurrentUser } from '../../../lib/useCurrentUser'
import { showAlert, showToast } from '../../../lib/alerts'
import unityGridLogo from '../../../assets/unity-grid.png'

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Events', to: '/events' },
  { label: 'Blood Network', to: '/blood' },
  { label: 'Crisis & Relief', to: '/crisis' },
  { label: 'Messages', to: '/messages' },
]
const demoMode = import.meta.env.VITE_DEMO_MODE === 'true' && window.location.hostname === '127.0.0.1'

function Navbar() {
  const navigate = useNavigate()
  const { session, user, loading } = useCurrentUser()
  const [menuOpen, setMenuOpen] = useState(false)
  const [authError, setAuthError] = useState('')
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  const navbarRef = useRef(null)

  useEffect(() => {
    const navbar = navbarRef.current
    if (!navbar) return
    const updateHeight = () => document.documentElement.style.setProperty('--unity-navbar-height', `${navbar.offsetHeight}px`)
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(navbar)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    try { localStorage.setItem('unitygrid-theme', theme) } catch { /* Keep the theme for this session. */ }
  }, [theme])

  useEffect(() => {
    const syncTheme = (event) => {
      if (event.key === 'unitygrid-theme') setTheme(event.newValue === 'dark' ? 'dark' : 'light')
    }
    window.addEventListener('storage', syncTheme)
    return () => window.removeEventListener('storage', syncTheme)
  }, [])

  const handleSignOut = async () => {
    setAuthError('')

    try {
      const { error } = await authClient.signOut()
      if (error) {
        setAuthError(error.message)
        showAlert.error('Sign Out Failed', error.message)
        return
      }
      showToast.success('Signed out successfully.')
      navigate('/login')
    } catch (requestError) {
      const msg =
        requestError instanceof Error
          ? requestError.message
          : 'Unable to sign out. Please try again.'
      setAuthError(msg)
      showAlert.error('Sign Out Error', msg)
    }
  }

  return (
    <header ref={navbarRef} className="unity-navbar sticky top-0 z-40 border-b border-[#e8ebf0] bg-white/95 backdrop-blur">
      {authError && (
        <p role="alert" className="bg-red-50 px-4 py-2 text-center text-sm text-red-700">
          {authError}
        </p>
      )}
      <div className="bg-[#173b69] dark:bg-[#0f172a] px-4 py-[9px] text-center text-[10px] font-semibold tracking-[.25px] text-white max-[600px]:text-[9px]">
        UNITYGRID · CAMPUS & COMMUNITY SUPPORT NETWORK
      </div>
      {demoMode && <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-[#e9f2ff] px-4 py-2 text-center text-xs font-semibold text-[#173b69]" role="status"><span>Isolated demo environment</span><a className="underline underline-offset-2" href="http://localhost:5173/login">Return to real login</a></div>}
      <nav className="mx-auto flex min-h-[68px] w-[min(1180px,calc(100%-48px))] items-center gap-8 max-[1000px]:w-[calc(100%-32px)] max-[760px]:min-h-[62px] max-[760px]:flex-wrap max-[760px]:gap-3" aria-label="Main navigation">
        <Link to="/" className="flex shrink-0 items-center gap-[9px] transition hover:opacity-90" aria-label="UnityGrid Home">
          <img
            src={unityGridLogo}
            alt=""
            className="size-[38px] rounded-lg object-cover max-[760px]:size-[42px]"
          />
          <span className="text-[17px] font-extrabold tracking-[-.7px] text-[#1c2b40]">UnityGrid</span>
        </Link>

        <button
          type="button"
          className="unity-theme-toggle unity-theme-toggle-mobile"
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-pressed={theme === 'dark'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          className="hidden size-9 flex-col justify-center gap-[5px] rounded-lg border border-[#e7ebf2] bg-white p-2 max-[760px]:flex"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span className="block h-0.5 rounded-sm bg-[#596980]" />
          <span className="block h-0.5 rounded-sm bg-[#596980]" />
          <span className="block h-0.5 rounded-sm bg-[#596980]" />
        </button>

        <div className={`flex flex-1 items-center justify-between gap-5 max-[1000px]:gap-3 max-[760px]:flex-[0_0_100%] max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-0 max-[760px]:pb-4 ${menuOpen ? 'max-[760px]:flex' : 'max-[760px]:hidden'}`}>
          <div className="ml-auto flex items-center gap-[clamp(13px,1.8vw,25px)] max-[1000px]:gap-3 max-[760px]:ml-0 max-[760px]:flex-col max-[760px]:items-stretch max-[760px]:gap-0">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `whitespace-nowrap py-2 text-[11px] font-semibold transition hover:text-[#173b69] max-[760px]:border-b max-[760px]:border-[#eef1f5] max-[760px]:py-3 max-[760px]:text-xs flex items-center gap-1 ${isActive ? 'font-bold text-[#a81720]' : 'text-[#56647a]'
                  }`
                }
              >
                <span>{item.label}</span>
              </NavLink>
            ))}
            {!loading && session?.user && (['Department', 'Admin'].includes(user?.role) || (user?.profileCompleted && ['Student', 'Faculty'].includes(user?.accountType))) && (
              <NavLink
                to={user.role === 'Admin' ? '/dashboard/admin' : user.role === 'Department' ? '/dashboard/department' : `/dashboard/${user.accountType.toLowerCase()}`}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `whitespace-nowrap py-2 text-[11px] font-semibold transition hover:text-[#173b69] max-[760px]:border-b max-[760px]:border-[#eef1f5] max-[760px]:py-3 max-[760px]:text-xs ${isActive ? 'font-bold text-[#a81720]' : 'text-[#56647a]'}`
                }
              >
                Dashboard
              </NavLink>
            )}
          </div>

          <div className="unity-nav-actions">
          <button
            type="button"
            className="unity-theme-toggle unity-theme-toggle-desktop"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {loading ? (
            <span className="px-4 text-[11px] text-[#56647a]" aria-live="polite">
              Checking session...
            </span>
          ) : session?.user ? (
            <div className="flex items-center gap-3 max-[760px]:flex-col max-[760px]:w-full max-[760px]:mt-3">
              <span className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8eff7] text-[#173b69] font-bold" aria-hidden="true">{user?.image ? <img src={user.image} alt="" className="h-full w-full object-cover"/> : (user?.name || session.user.name || 'U').charAt(0).toUpperCase()}</span>
                <span>Hi, {user?.name?.split(' ')[0] || session.user.name?.split(' ')[0] || 'User'}</span>
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full sm:w-auto bg-[#173b69] hover:bg-[#122a4a] rounded-lg py-2 px-3 text-center text-white text-[12px] font-bold transition"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="w-full sm:w-auto bg-[#173b69] hover:bg-[#122a4a] rounded-lg py-2 px-3 text-center text-white text-[12px] font-bold block transition max-[760px]:mt-3"
              onClick={() => setMenuOpen(false)}
            >
              Sign In
            </Link>
          )}
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
