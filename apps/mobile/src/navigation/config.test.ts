import { describe, expect, it } from 'vitest';
import {
  captureDismissal,
  captureHref,
  destinations,
  homeHref,
  isContactEditorPath,
  primaryItems,
} from './config';

describe('application shell', () => {
  it('keeps Home at the root and Capture between Projects and Customers without registering it as a destination', () => {
    expect(homeHref).toBe('/');
    expect(captureHref).toBe('/capture');
    expect(primaryItems.map(({ label }) => label)).toEqual([
      'Home',
      'Projects',
      'Capture',
      'Customers',
      'Profile',
    ]);
    expect(destinations.map(({ name }) => name)).toEqual([
      'index',
      'projects',
      'customers',
      'profile',
    ]);
  });

  it('limits tab suppression to dedicated contact editors', () => {
    for (const path of ['/customers/new', '/customers/morgan/edit', '/profile/edit-business']) {
      expect(isContactEditorPath(path)).toBe(true);
    }
    for (const path of ['/', '/customers', '/customers/morgan', '/profile', '/profile/business']) {
      expect(isContactEditorPath(path)).toBe(false);
    }
  });

  it('dismisses to the underlying stack or replaces a direct entry with Home', () => {
    expect(captureDismissal(true)).toBe('dismiss');
    expect(captureDismissal(false)).toBe('home');
  });
});
