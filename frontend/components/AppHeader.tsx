import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { supabase } from '../utils/supabase';
import { PAGE_WIDTH } from './pageWidth';

const NAV_LINKS = [
  { href: '/home', label: 'New Trip' },
  { href: '/trips', label: 'My Trips' },
];

/** The header on every signed-in page: logo, main links, and the avatar menu. */
export default function AppHeader() {
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close the menu on a click outside it or on Escape.
  useEffect(() => {
    if (!isMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMenuOpen]);

  const handleLogout = async () => {
    setIsMenuOpen(false);
    const { error } = await supabase.auth.signOut();
    if (error) {
      // Still end this browser's session if the server call failed.
      console.error('Sign out failed:', error);
      await supabase.auth.signOut({ scope: 'local' });
    }
    router.push('/login');
  };

  const goTo = (path: string) => {
    setIsMenuOpen(false);
    router.push(path);
  };

  return (
    <header className="w-full bg-surface border-b border-line shadow-soft">
      <div className={`${PAGE_WIDTH} flex h-16 items-center justify-between gap-4`}>
        <div className="flex items-center gap-4 sm:gap-8 min-w-0">
          <Link href="/home" className="flex items-center gap-2 shrink-0">
            <Image src="/Wander Mind-icon.png" width={36} height={36} alt="WanderMind home" />
            <span className="hidden sm:inline text-2xl font-bold text-brand font-wordmark">
              WanderMind
            </span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {NAV_LINKS.map(({ href, label }) => {
              const isActive = router.pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`whitespace-nowrap rounded-control px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-gold-soft text-brand'
                      : 'text-ink-muted hover:bg-canvas hover:text-brand'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            ref={menuButtonRef}
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex items-center justify-center rounded-full p-1 hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
            aria-label="Open profile menu"
            aria-expanded={isMenuOpen}
          >
            <Image src="/Profile-icon.png" width={36} height={36} alt="" className="rounded-full" />
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 z-40 mt-2 w-40 overflow-hidden rounded-control border border-line bg-surface shadow-popover">
              <button
                className="w-full px-4 py-2 text-left text-sm text-ink hover:bg-canvas"
                onClick={() => goTo('/profile')}
              >
                Profile
              </button>
              <button
                className="w-full px-4 py-2 text-left text-sm text-ink hover:bg-canvas"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
