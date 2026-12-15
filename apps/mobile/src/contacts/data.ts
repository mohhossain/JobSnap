import type { Customer, Workspace } from '../workday/model';
import { nextCustomerId } from '../workday/model';

export type CustomerDraft = Record<
  'name' | 'company' | 'phone' | 'email' | 'address' | 'notes',
  string
>;
export const blankCustomer: CustomerDraft = {
  name: '',
  company: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};
export const logoOptions = [
  { id: 'workshop', label: 'Workshop' },
  { id: 'timber', label: 'Timber' },
  { id: 'roofline', label: 'Roofline' },
] as const;
export type LogoMark = (typeof logoOptions)[number]['id'];
export type BusinessProfile = {
  name: string;
  contact: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  logo: LogoMark | null;
};

export const personalAccount = { name: 'Morgan Lane', email: 'morgan@example.com' } as const;
export const sampleBusiness: BusinessProfile = {
  name: 'Fieldline Contracting',
  contact: personalAccount.name,
  phone: '(503) 555-0142',
  email: 'office@fieldline.example',
  address: '24 Alder Street, Portland, OR',
  website: '',
  logo: null,
};

export function customerDraft(customer?: Customer): CustomerDraft {
  return customer
    ? {
        name: customer.name,
        company: customer.company ?? '',
        phone: customer.phone ?? '',
        email: customer.email ?? '',
        address: customer.address ?? '',
        notes: customer.notes ?? '',
      }
    : { ...blankCustomer };
}

const emailPattern = /^[^\s@<>]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const phonePattern = /^\+?[\d ().-]+$/;
function phoneDigits(value: string) {
  return value.replace(/\D/g, '');
}

function contactErrors(phone: string, email: string) {
  const errors: Partial<Record<'phone' | 'email', string>> = {};
  const digits = phoneDigits(phone);
  if (phone && (!phonePattern.test(phone) || digits.length < 7 || digits.length > 15))
    errors.phone = 'Enter a valid phone number.';
  if (email && !emailPattern.test(email)) errors.email = 'Enter a valid email address.';
  return errors;
}

export function validateCustomer(draft: CustomerDraft) {
  const errors: Partial<Record<keyof CustomerDraft, string>> = contactErrors(
    draft.phone.trim(),
    draft.email.trim(),
  );
  if (!draft.name.trim()) errors.name = 'Enter a customer name.';
  return errors;
}

export function writeCustomer(
  workspace: Workspace,
  draft: CustomerDraft,
  id?: string,
  createId = nextCustomerId(workspace),
): Workspace {
  if (Object.keys(validateCustomer(draft)).length) return workspace;
  const existing = workspace.customers.find((customer) => customer.id === id);
  if (id && !existing) return workspace;
  const customer: Customer = {
    id: existing?.id ?? createId,
    name: draft.name.trim(),
    company: draft.company.trim(),
    phone: draft.phone.trim(),
    email: draft.email.trim(),
    address: draft.address.trim(),
    notes: draft.notes.trim(),
    ...(existing?.archived ? { archived: true } : {}),
  };
  return {
    ...workspace,
    customers: existing
      ? workspace.customers.map((item) => (item.id === existing.id ? customer : item))
      : [...workspace.customers, customer],
  };
}

export function setCustomerArchived(
  workspace: Workspace,
  id: string,
  archived: boolean,
): Workspace {
  const current = workspace.customers.find((item) => item.id === id);
  if (!current || Boolean(current.archived) === archived) return workspace;
  return {
    ...workspace,
    customers: workspace.customers.map((item) => (item.id === id ? { ...item, archived } : item)),
  };
}

export function searchCustomers(
  customers: Customer[],
  query: string,
  archived = false,
  descending = false,
) {
  const term = query.trim().toLowerCase();
  const digits = /^[\d+ ().-]+$/.test(term) ? phoneDigits(term) : '';
  return customers
    .filter(
      (customer) =>
        Boolean(customer.archived) === archived &&
        ([customer.name, customer.company, customer.email, customer.phone].some((value) =>
          value?.toLowerCase().includes(term),
        ) ||
          Boolean(digits && phoneDigits(customer.phone ?? '').includes(digits))),
    )
    .sort(
      (a, b) =>
        (descending ? -1 : 1) * a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    );
}

export function contactHref(kind: 'phone' | 'email', value: string) {
  const text = value.trim();
  if (
    !text ||
    Object.keys(contactErrors(kind === 'phone' ? text : '', kind === 'email' ? text : '')).length
  )
    return undefined;
  return kind === 'phone'
    ? `tel:${text.startsWith('+') ? '+' : ''}${phoneDigits(text)}`
    : `mailto:${encodeURIComponent(text).replace('%40', '@')}`;
}

function websiteUrl(value: string) {
  try {
    if (value.includes(':') && !/^https?:\/\//i.test(value)) return;
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (!url.hostname.includes('.') || url.username || url.password || /\s/.test(value)) return;
    return url.href;
  } catch {
    return undefined;
  }
}

export function validateBusiness(profile: BusinessProfile) {
  const errors: Partial<Record<keyof BusinessProfile, string>> = contactErrors(
    profile.phone.trim(),
    profile.email.trim(),
  );
  if (!profile.name.trim()) errors.name = 'Enter a business name.';
  if (profile.website.trim() && !websiteUrl(profile.website.trim()))
    errors.website = 'Enter a valid website.';
  return errors;
}

export function normalizeBusiness(profile: BusinessProfile): BusinessProfile {
  return {
    name: profile.name.trim(),
    contact: profile.contact.trim(),
    phone: profile.phone.trim(),
    email: profile.email.trim(),
    address: profile.address.trim(),
    website: websiteUrl(profile.website.trim()) ?? '',
    logo: profile.logo,
  };
}
