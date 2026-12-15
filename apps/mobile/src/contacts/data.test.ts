import { describe, expect, it } from 'vitest';
import { sampleWorkspace } from '../workday/fixtures';
import { blankDraft, customerForNewJob, draftFor, saveMockJob } from '../workday/model';
import {
  blankCustomer,
  contactHref,
  customerDraft,
  normalizeBusiness,
  sampleBusiness,
  searchCustomers,
  setCustomerArchived,
  validateBusiness,
  validateCustomer,
  writeCustomer,
} from './data';

const now = new Date(2026, 11, 15, 12);
const sample = sampleWorkspace(now);

describe('session-only customer directory', () => {
  it('accepts a name on its own and rejects invalid optional contact fields', () => {
    expect(validateCustomer({ ...blankCustomer, name: ' Lee ' })).toEqual({});
    expect(validateCustomer({ ...blankCustomer, phone: '123xyz', email: 'lee@' })).toEqual({
      name: 'Enter a customer name.',
      phone: 'Enter a valid phone number.',
      email: 'Enter a valid email address.',
    });
    const created = writeCustomer(
      sample,
      { ...blankCustomer, name: ' Lee ' },
      undefined,
      'test-lee',
    );
    expect(customerDraft(created.customers.at(-1))).toMatchObject({
      name: 'Lee',
      email: '',
      notes: '',
    });
    expect(writeCustomer(sample, blankCustomer)).toBe(sample);
    expect(writeCustomer(sample, { ...blankCustomer, name: 'Missing' }, 'unknown')).toBe(sample);
  });

  it('searches name, company, formatted phone, and email and supports both alphabetical orders', () => {
    for (const term of ['mORGAN', 'lane properties', '5035550114', 'cedarlane.example']) {
      expect(searchCustomers(sample.customers, term).map((item) => item.id)).toEqual(['morgan']);
    }
    const sorted = searchCustomers(sample.customers, '');
    expect(sorted.map((item) => item.name)).toEqual([
      'Ari Bennett',
      'Morgan Ellis',
      'Sam Ortega',
      'Taylor Reed',
    ]);
    expect(searchCustomers(sample.customers, '', false, true)).toEqual([...sorted].reverse());
    expect(searchCustomers(sample.customers, 'unmatched')).toEqual([]);
  });

  it('keeps project associations during edits, archive, and restore', () => {
    const edited = writeCustomer(
      sample,
      { ...blankCustomer, name: 'Morgan Perry', address: '25 Oak Ct' },
      'morgan',
    );
    expect(edited.customers.find(({ id }) => id === 'morgan')).toMatchObject({
      name: 'Morgan Perry',
      address: '25 Oak Ct',
    });
    expect(edited.projects).toBe(sample.projects);
    expect(edited.projects.find(({ id }) => id === 'deck')?.address).toBe('18 Cedar Lane');

    const archived = setCustomerArchived(edited, 'morgan', true);
    expect(archived.projects.filter((project) => project.customerId === 'morgan')).toEqual(
      sample.projects.filter((project) => project.customerId === 'morgan'),
    );
    expect(searchCustomers(archived.customers, 'perry')).toEqual([]);
    expect(searchCustomers(archived.customers, 'perry', true)[0]?.id).toBe('morgan');
    expect(setCustomerArchived(archived, 'unknown', true)).toBe(archived);
    expect(customerForNewJob(setCustomerArchived(archived, 'morgan', false), 'morgan')?.name).toBe(
      'Morgan Perry',
    );
  });

  it('links a preselected active customer and preserves an archived existing association on edit', () => {
    const before = customerForNewJob(sample, 'morgan');
    expect(before?.id).toBe('morgan');
    const created = saveMockJob(
      sample,
      { ...blankDraft, title: 'Fence repair', customerId: before?.id ?? '' },
      now,
    );
    expect(created.projects.at(-1)).toMatchObject({
      title: 'Fence repair',
      customerId: 'morgan',
      address: '',
    });
    const archived = setCustomerArchived(created, 'morgan', true);
    expect(customerForNewJob(archived, 'morgan')).toBeUndefined();
    expect(customerForNewJob(archived, ['morgan'])).toBeUndefined();
    expect(
      saveMockJob(archived, { ...blankDraft, title: 'New work', customerId: 'morgan' }, now),
    ).toBe(archived);
    const existing = archived.projects.find(({ id }) => id === 'deck');
    if (!existing) throw new Error('Missing project fixture');
    const edited = saveMockJob(
      archived,
      { ...draftFor(existing), title: 'Updated work' },
      now,
      existing.id,
      true,
    );
    expect(edited.projects.find(({ id }) => id === 'deck')).toMatchObject({
      title: 'Updated work',
      customerId: 'morgan',
    });
    expect(
      writeCustomer(archived, { ...blankCustomer, name: 'Morgan E.' }, 'morgan').customers.find(
        ({ id }) => id === 'morgan',
      )?.archived,
    ).toBe(true);
  });

  it('builds only call and email URLs from valid values', () => {
    expect(contactHref('phone', '+1 (503) 555-0114')).toBe('tel:+15035550114');
    expect(contactHref('email', 'morgan+work@example.com')).toBe(
      'mailto:morgan%2Bwork@example.com',
    );
    expect(contactHref('email', 'mailto:steer')).toBeUndefined();
    expect(contactHref('phone', 'https://example.com')).toBeUndefined();
  });
});

describe('business profile', () => {
  it('normalizes business contact details and accepts or removes a sample logo', () => {
    const profile = {
      ...sampleBusiness,
      name: ' Fieldline ',
      website: 'fieldline.example',
      logo: 'timber' as const,
    };
    expect(validateBusiness(profile)).toEqual({});
    expect(normalizeBusiness(profile)).toMatchObject({
      name: 'Fieldline',
      website: 'https://fieldline.example/',
      logo: 'timber',
    });
    expect(normalizeBusiness({ ...profile, logo: null }).logo).toBeNull();
  });

  it('rejects incomplete or unsafe business values', () => {
    expect(
      validateBusiness({
        ...sampleBusiness,
        name: '',
        website: 'javascript:alert(1)',
        phone: '123',
      }),
    ).toMatchObject({
      name: 'Enter a business name.',
      website: 'Enter a valid website.',
      phone: 'Enter a valid phone number.',
    });
    expect(
      validateBusiness({ ...sampleBusiness, website: 'https://abc:xyz@fieldline.example' }).website,
    ).toBeDefined();
  });
});
