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
    <header className="w-full bg-white border-b border-slate-200">
      <div className={`${PAGE_WIDTH} flex h-16 items-center justify-between gap-4`}>
        <div className="flex items-center gap-4 sm:gap-8 min-w-0">
          <Link href="/home" className="flex items-center gap-2 shrink-0">
            <Image src="/Wander Mind-icon.png" width={36} height={36} alt="WanderMind home" />
            <span className="hidden sm:inline text-2xl font-bold text-[#652C15] font-['Forge_BC']">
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
                  className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-50 text-[#652C15]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#652C15]'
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
            className="flex items-center justify-center rounded-full p-1 hover:bg-slate-100"
            aria-label="Open profile menu"
            aria-expanded={isMenuOpen}
          >
            <Image src="/Profile-icon.png" width={36} height={36} alt="" className="rounded-full" />
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 z-40 mt-2 w-40 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
              <button
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                onClick={() => goTo('/profile')}
              >
                Profile
              </button>
              <button
                className="w-full px-4 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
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
