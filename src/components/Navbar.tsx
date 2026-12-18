import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap } from 'gsap';

const navItems = [
  { label: 'Lomba', id: 'kompetisi' },
  { label: 'Timeline', id: 'timeline' },
  { label: 'FAQ', id: 'faq' },
];

export function Navbar() {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const navbarRef = useRef<HTMLElement>(null);
  const sectionHref = (id: string) => (pathname === '/' ? `#${id}` : `/#${id}`);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, []);

  useEffect(() => {
    const navbar = navbarRef.current;
    const brand = navbar?.querySelector<HTMLElement>('.site-navbar__brand');
    const logo = navbar?.querySelector<HTMLImageElement>('.site-navbar__logo');
    if (!navbar || !brand || !logo) return;

    let timeline: gsap.core.Timeline | undefined;
    const context = gsap.context(() => {
      timeline = gsap.timeline({ paused: true });
      timeline
        .to(navbar, { height: 44, boxShadow: '0 4px 18px rgba(7, 9, 20, 0.28)' }, 0)
        .to(brand, { height: 44, paddingLeft: 10 }, 0)
        .to(logo, { width: 68, height: 68, flexBasis: 68 }, 0);
    }, navbar);

    const updateOnScroll = () => {
      timeline?.progress(gsap.utils.clamp(0, 1, window.scrollY / 120));
    };

    window.addEventListener('scroll', updateOnScroll, { passive: true });
    updateOnScroll();

    return () => {
      window.removeEventListener('scroll', updateOnScroll);
      context.revert();
    };
  }, []);

  return (
    <header className="site-navbar" ref={navbarRef}>
      <div className="site-navbar__inner">
        <Link className="site-navbar__brand" to="/" aria-label="CAKFEST Vol.2" onClick={() => setIsOpen(false)}>
          <img className="site-navbar__logo" src="/icon-512.png" alt="" aria-hidden="true" width="80" height="80" />
        </Link>

        <nav id="primary-navigation" className={`site-navbar__nav${isOpen ? ' is-open' : ''}`} aria-label="Navigasi utama">
          {navItems.map((item) => (
            <a key={item.id} href={sectionHref(item.id)} onClick={() => setIsOpen(false)}>
              {item.label}
            </a>
          ))}
          <a className="site-navbar__cta" href={sectionHref('kompetisi')} onClick={() => setIsOpen(false)}>
            Daftar Sekarang
          </a>
        </nav>

        <button
          type="button"
          className="site-navbar__menu-button"
          aria-label={isOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={isOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

export default Navbar;
