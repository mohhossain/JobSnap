export const destinations = [
  { name: 'index', href: '/', label: 'Home' },
  { name: 'projects', href: '/projects', label: 'Projects' },
  { name: 'customers', href: '/customers', label: 'Customers' },
  { name: 'profile', href: '/profile', label: 'Profile' },
] as const;

export const primaryItems = [
  destinations[0],
  destinations[1],
  { name: 'capture', href: '/capture', label: 'Capture' },
  destinations[2],
  destinations[3],
] as const;

export const homeHref = '/' as const;
export const captureHref = '/capture' as const;

export function captureDismissal(canDismiss: boolean) {
  return canDismiss ? 'dismiss' : 'home';
}

export function isContactEditorPath(pathname: string) {
  return (
    pathname === '/customers/new' ||
    pathname === '/profile/edit-business' ||
    /^\/customers\/[^/]+\/edit$/.test(pathname)
  );
}
