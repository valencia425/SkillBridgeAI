import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, Sparkles, Bell, ChevronRight, ChevronDown, LogOut } from 'lucide-react'
import { navigation } from '../../data/navigation'
import api from '../../lib/api'
import { clearAuthSession, getAccessToken, getStoredUser } from '../../lib/auth'

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [authenticated, setAuthenticated] = useState(Boolean(getAccessToken()))
  const [profileOpen, setProfileOpen] = useState(false)
  const [storedUser, setStoredUser] = useState(getStoredUser())
  const [accountError, setAccountError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()
  const current = navigation.find(item => item.path === location.pathname)

  useEffect(() => {
    setAuthenticated(Boolean(getAccessToken()))
    setStoredUser(getStoredUser())
    setProfileOpen(false)
  }, [location.pathname])

  async function signOut() {
    setAccountError('')
    try {
      await api.post('/auth/logout')
      clearAuthSession()
      setAuthenticated(false)
      setStoredUser(null)
      setProfileOpen(false)
      navigate('/login')
    } catch (error) {
      setAccountError(error?.response?.data?.error || 'Could not reach the server to end your session.')
    }

    const profileName = storedUser?.name?.trim() || 'Student Workspace'
    const profileInitials = profileName
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('') || 'SB'
  }

  return (
    <div className="min-h-screen bg-[#EBE9E1]">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col border-r border-slate-200 bg-[#FAF9F6] text-navy-950 transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-slate-200 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-900/15">
            <Sparkles size={21} />
          </div>
          <div>
            <p className="text-[17px] font-bold tracking-tight">SkillBridge <span className="text-orange-700">AI</span></p>
            <p className="text-[10px] tracking-[.18em] text-slate-500">CAREER INTELLIGENCE</p>
          </div>
          <button className="ml-auto text-slate-600 lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={20}/></button>
        </div>

        <div className="px-4 pt-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Workspace</p>
          <nav className="space-y-1">
            {navigation.map(({ label, path, icon: Icon }) => (
              <NavLink key={path} to={path} onClick={() => setMobileOpen(false)}
                className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium transition ${isActive ? 'bg-orange-50 text-navy-900 ring-1 ring-inset ring-orange-200' : 'text-slate-600 hover:bg-orange-50 hover:text-navy-900'}`}>
                <Icon size={17} className="shrink-0" />
                <span>{label}</span>
                {location.pathname === path && <ChevronRight size={15} className="ml-auto text-orange-600"/>}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-700"><Sparkles size={16}/></div>
            <p className="text-sm font-semibold">Your next step starts here</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Understand your skills and plan your career journey.</p>
            <NavLink to="/upload" className="mt-3 inline-flex text-xs font-semibold text-orange-700 hover:text-orange-900">Analyze resume →</NavLink>
          </div>
          <p className="px-2 pt-4 text-[10px] text-slate-500">SkillBridge AI · Academic Project</p>
        </div>
      </aside>

      {mobileOpen && <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-navy-900/20 lg:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="min-h-screen lg:pl-[258px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20}/></button>
            <div>
              <p className="text-[11px] text-slate-400">Workspace <span className="px-1">/</span> <span className="text-slate-600">{current?.label || 'Home'}</span></p>
              <p className="mt-0.5 text-sm font-semibold text-navy-900">{current?.label || 'Welcome'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {!authenticated && <NavLink to="/login" className="hidden rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-navy-800 sm:inline-flex">Sign in</NavLink>}
            <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50" aria-label="Notifications">
              <Bell size={17}/><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-orange-500"/>
            </button>
            <div className="relative border-l border-slate-200 pl-2 sm:pl-3">
              {authenticated ? (
                <>
                  <button
                    type="button"
                    onClick={() => setProfileOpen(open => !open)}
                    className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition hover:bg-slate-50"
                    aria-expanded={profileOpen}
                    aria-haspopup="menu"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700 ring-2 ring-white">{profileInitials}</div>
                    <div className="hidden text-left md:block">
                      <p className="max-w-[150px] truncate text-xs font-semibold text-navy-900">{profileName}</p>
                      <p className="text-[10px] text-slate-400">Student profile</p>
                    </div>
                    <ChevronDown size={14} className={`hidden text-slate-400 transition md:block ${profileOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {profileOpen && (
                    <div role="menu" className="absolute right-0 top-[calc(100%+10px)] w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                      <div className="border-b border-slate-100 px-3 py-2.5">
                        <p className="truncate text-xs font-semibold text-navy-900">{profileName}</p>
                        {storedUser?.email && <p className="mt-0.5 truncate text-[10px] text-slate-400">{storedUser.email}</p>}
                      </div>
                      <button type="button" onClick={signOut} role="menuitem" className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-rose-50 hover:text-rose-700">
                        <LogOut size={15} /> Sign out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <NavLink to="/login" className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition hover:bg-slate-50">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-700 ring-2 ring-white">SB</div>
                  <div className="hidden text-left sm:block"><p className="text-xs font-semibold text-navy-900">Student Workspace</p><p className="text-[10px] text-slate-400">Career explorer</p></div>
                </NavLink>
              )}
            </div>
          </div>
        </header>
        {accountError && <p role="alert" className="mx-5 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:mx-8">{accountError}</p>}
        <main className="mx-auto max-w-[1440px] p-5 sm:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
