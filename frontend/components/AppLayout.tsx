import type { ReactNode } from 'react';
import AppHeader from './AppHeader';
import { PAGE_WIDTH } from './pageWidth';

/** The shared frame of every signed-in page: the header and one page width. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-slate-50">
      <AppHeader />
      <main className={`${PAGE_WIDTH} py-8`}>{children}</main>
    </div>
  );
}
