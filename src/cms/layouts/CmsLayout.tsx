import { Link, NavLink, Outlet } from 'react-router-dom'
import useCmsAuth from '../features/auth/useCmsAuth'

const navigation = [
  { label: 'Dashboard', to: '/cms/dashboard' },
  { label: 'Data Lomba', to: '/cms/data' },
  { label: 'Bagan', to: '/cms/bracket' },
  { label: 'Live Score', to: '/cms/live-score' },
]

export default function CmsLayout() {
  const { signOutCurrentUser } = useCmsAuth()

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <Link
          aria-label="CAKFEST CMS Dashboard"
          className="flex items-center gap-3"
          to="/cms/dashboard"
        >
          <img alt="" className="h-11 w-11 rounded-lg object-cover" src="/icon-512.png" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime-300">CAKFEST</p>
            <h1 className="text-lg font-bold">Content Management System</h1>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => void signOutCurrentUser()}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-fuchsia-400/60 hover:text-white"
        >
          Keluar
        </button>
      </header>

      <div className="mx-auto grid min-h-[calc(100vh-73px)] max-w-[1440px] md:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="border-b border-slate-800 p-4 md:border-b-0 md:border-r">
          <nav aria-label="Navigasi CMS" className="flex gap-2 md:flex-col">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-lime-300 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 p-6 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
