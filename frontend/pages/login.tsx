import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '../utils/supabase';

// The Supabase form reads the app's design tokens (globals.css) through var().
const token = (name: string) => `var(--${name})`;
const AUTH_THEME = {
  colors: {
    brand: token('color-brand'),
    brandAccent: token('color-brand-hover'),
    brandButtonText: token('color-on-brand'),
    defaultButtonBackground: token('color-surface'),
    defaultButtonBackgroundHover: token('color-canvas'),
    defaultButtonBorder: token('color-line-strong'),
    defaultButtonText: token('color-ink'),
    dividerBackground: token('color-line'),
    inputBackground: token('color-surface'),
    inputBorder: token('color-line-strong'),
    inputBorderHover: token('color-brand'),
    inputBorderFocus: token('color-brand'),
    inputText: token('color-ink'),
    inputLabelText: token('color-ink'),
    inputPlaceholder: token('color-ink-subtle'),
    messageText: token('color-success'),
    messageBackground: token('color-success-soft'),
    messageBorder: token('color-success'),
    messageTextDanger: token('color-danger'),
    messageBackgroundDanger: token('color-danger-soft'),
    messageBorderDanger: token('color-danger'),
    anchorTextColor: token('color-ink-muted'),
    anchorTextHoverColor: token('color-brand'),
  },
  fonts: {
    bodyFontFamily: token('font-inter'),
    buttonFontFamily: token('font-inter'),
    inputFontFamily: token('font-inter'),
    labelFontFamily: token('font-inter'),
  },
  radii: {
    borderRadiusButton: token('radius-control'),
    buttonBorderRadius: token('radius-control'),
    inputBorderRadius: token('radius-control'),
  },
};

export default function Login() {
  const router = useRouter();
  const isInitialSession = useRef(true);
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/home` : undefined;

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isInitialSession.current) {
        isInitialSession.current = false;
        return;
      }

      if (session && _event === 'SIGNED_IN') {
        router.replace('/home');
      }
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [router]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-canvas p-6">
      <div className="card w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Image src="/Wander Mind-icon.png" width={28} height={28} alt="WanderMind logo" />
            <h1 className="text-3xl font-bold text-brand font-wordmark">WanderMind</h1>
          </div>
          <p className="text-ink-muted text-sm">
            Sign in or create an account to start saving your personalized itineraries.
          </p>
        </div>

        <Auth
          supabaseClient={supabase}
          appearance={{
            theme: ThemeSupa,
            variables: { default: AUTH_THEME },
          }}
          providers={['google']}
          redirectTo={redirectTo}
        />
      </div>
    </div>
  );
}
