import type { AppIdentity } from '@jobsnap/types';

/** Working identity: update this one value if the product name changes. */
export const productConfig: AppIdentity = Object.freeze({
  name: 'JobSnap',
  company: 'Omnas Labs LLC',
  phase: 0,
});
