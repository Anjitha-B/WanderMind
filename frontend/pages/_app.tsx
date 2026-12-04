import type { AppProps } from 'next/app';
import { Inter, Tinos } from 'next/font/google';
import '../styles/globals.css';

// Inter for the app; Tinos for the WanderMind wordmark, so it looks the same on
// every computer. globals.css maps these variables to font-sans and font-wordmark.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const tinos = Tinos({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-tinos' });

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${inter.variable} ${tinos.variable} min-h-screen font-sans`}>
      <Component {...pageProps} />
    </div>
  );
}
