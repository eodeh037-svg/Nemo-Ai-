import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'expo-router';

import { authRoutes, mainRoutes } from '@/constants/data';
import { useNemo } from '@/context/NemoContext';

function scrollToTop() {
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') window.scrollTo(0, 0);
}

export function AuthGate({ children }: { children: ReactNode }) {
  const { authStatus, isAuthenticated, isAuthPreview, financialProfile } = useNemo();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (authStatus === 'loading') return;

    const isMainRoute = mainRoutes.has(pathname);
    const isAuthRoute = authRoutes.has(pathname);
    const canPreviewAuth = isAuthPreview && isAuthRoute;

    if (!isAuthenticated && isMainRoute && !isAuthPreview) {
      router.replace('/splash');
      scrollToTop();
      return;
    }

    if (!isAuthenticated && pathname === '/onboarding' && !canPreviewAuth) {
      router.replace('/splash');
      scrollToTop();
      return;
    }

    // Real users must finish (or explicitly skip) onboarding before staying on
    // an auth screen; preview users keep the original demo flow.
    const needsOnboarding = !financialProfile || !financialProfile.onboardingCompleted;
    if (isAuthenticated && pathname === '/onboarding' && !needsOnboarding && !canPreviewAuth) {
      router.replace('/');
      scrollToTop();
      return;
    }

    if (isAuthenticated && isAuthRoute && pathname !== '/onboarding' && !canPreviewAuth) {
      router.replace(needsOnboarding ? '/onboarding' : '/');
      scrollToTop();
      return;
    }

    if (!isMainRoute && !isAuthRoute) {
      router.replace(isAuthenticated ? '/' : '/splash');
      scrollToTop();
    }
  }, [authStatus, financialProfile, isAuthenticated, isAuthPreview, pathname, router]);

  if (authStatus === 'loading') return null;

  return <>{children}</>;
}
