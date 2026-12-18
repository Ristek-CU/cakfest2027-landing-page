import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useCmsAuth from './useCmsAuth'
import heroArtwork from '../../../assets/hero_holo_visual_hd.webp'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const { status, error, signInWithCredentials } = useCmsAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (status === 'authenticated') navigate('/cms/dashboard', { replace: true })
  }, [navigate, status])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const email = formData.get('email')
    const password = formData.get('password')

    if (typeof email !== 'string' || typeof password !== 'string') return
    void signInWithCredentials(email, password)
  }

  const isSigningIn = status === 'signing-in'

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080d18] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_18%,rgba(253,71,214,.14),transparent_35%),radial-gradient(circle_at_82%_82%,rgba(224,255,0,.09),transparent_32%)]"
      />

      <div className="relative mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-[1.04fr_.96fr]">
        <section className="relative flex min-h-[320px] flex-col justify-between overflow-hidden border-b border-purple-400/15 px-6 py-7 sm:px-10 sm:py-9 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-[clamp(36px,6vw,96px)] lg:py-10">
          <img
            src={heroArtwork}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(145deg,rgba(8,13,24,.46)_0%,rgba(17,11,39,.8)_58%,#080d18_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-40 -right-24 h-[420px] w-[420px] rounded-full border border-fuchsia-400/20 shadow-[0_0_100px_rgba(253,71,214,.14)]"
          />

          <div className="relative z-10 mt-0 max-w-xl">
            <h2 className="font-[Aileron] text-[clamp(32px,5vw,64px)] leading-[1.04] font-black tracking-[-.04em]">
              CMS Terpadu
              <span className="mt-1 block bg-[linear-gradient(90deg,#fd47d6_0%,#e0ff00_95%)] bg-clip-text text-transparent">
                Cakrawala Festival
              </span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-6 text-slate-300 sm:text-base sm:leading-7">
              Satu ruang kendali untuk mengelola stage, bagan, dan perubahan skor Cakrawala Festival.
            </p>
          </div>

          <div className="relative z-10 mt-8 flex items-center gap-3">
            <img className="h-12 w-12 rounded-xl" src="/icon-512.png" alt="" />
            <div>
              <p className="font-[Aileron] text-sm font-black tracking-[.12em]">CAKFEST VOL.2</p>
              <p className="text-xs text-slate-300">Ruang kerja panitia</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-12 sm:px-10 lg:px-14">
          <div className="w-full max-w-[440px]">
            <p className="mb-3 text-center font-mono text-[10px] font-bold tracking-[.2em] text-[#fd47d6]">
              SELAMAT DATANG KEMBALI
            </p>
            <h1 className="font-[Aileron] text-3xl font-black tracking-tight sm:text-[38px]">
              Masuk ke ruang kerja
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Gunakan akun pengurus untuk melanjutkan ke panel pengelolaan.
            </p>

            {error && (
              <p className="mt-6 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm leading-5 text-red-100" role="alert">
                {error}
              </p>
            )}

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-200" htmlFor="cms-email">
                  Email pengurus
                </label>
                <input
                  autoComplete="username"
                  className="h-12 w-full rounded-xl border border-white/15 bg-[#111736]/85 px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-[#e0ff00]/75 focus:ring-4 focus:ring-[#e0ff00]/10"
                  id="cms-email"
                  name="email"
                  placeholder="nama@email.com"
                  required
                  type="email"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-200" htmlFor="cms-password">
                  Password
                </label>
                <div className="relative">
                  <input
                    autoComplete="current-password"
                    className="h-12 w-full rounded-xl border border-white/15 bg-[#111736]/85 px-4 pr-12 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-[#e0ff00]/75 focus:ring-4 focus:ring-[#e0ff00]/10"
                    id="cms-password"
                    minLength={8}
                    name="password"
                    placeholder="Masukkan password"
                    required
                    type={showPassword ? 'text' : 'password'}
                  />
                  <button
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 transition hover:text-[#e0ff00] focus-visible:outline-2 focus-visible:outline-offset-[-5px] focus-visible:outline-[#e0ff00]"
                    onClick={() => setShowPassword((value) => !value)}
                    type="button"
                  >
                    {showPassword ? (
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
                        <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                        <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5.5 0 9 7 9 7a15.7 15.7 0 0 1-3.1 3.9M6.2 6.2C4.1 7.6 3 12 3 12s3.5 7 9 7c1 0 1.9-.2 2.7-.5" />
                      </svg>
                    ) : (
                      <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7">
                        <path d="M2.8 12s3.3-7 9.2-7 9.2 7 9.2 7-3.3 7-9.2 7-9.2-7-9.2-7Z" />
                        <circle cx="12" cy="12" r="2.5" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                aria-busy={isSigningIn}
                className="group relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-[linear-gradient(110deg,#fd47d6_0%,#7c3aed_55%,#192271_100%)] px-5 text-sm font-extrabold tracking-wide text-white shadow-[0_6px_22px_rgba(253,71,214,.2)] transition hover:-translate-y-0.5 hover:border-[#e0ff00]/70 hover:shadow-[0_8px_28px_rgba(224,255,0,.2)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e0ff00] disabled:cursor-wait disabled:opacity-70"
                disabled={isSigningIn}
                type="submit"
              >
                <span>{isSigningIn ? 'Memeriksa akun...' : 'Masuk'}</span>
                <svg aria-hidden="true" className="absolute right-4 h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </button>
            </form>

            <div className="mt-6 border-t border-white/10 pt-5 text-center">
              <p className="text-xs leading-5 text-slate-400">
                Gunakan akun pengurus yang terdaftar untuk masuk ke panel CMS.
              </p>
              <Link
                className="mt-4 inline-flex text-xs font-semibold text-slate-300 transition hover:text-[#e0ff00]"
                to="/"
              >
                Kembali ke website CAKFEST
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
