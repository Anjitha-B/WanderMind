import { render, screen } from '@testing-library/react';
import type { Mock } from 'vitest';
import { apiFetch } from '../utils/api';
import { formatTripDates } from '../utils/trip';
import MyTrips from '../pages/trips';

vi.mock('next/router', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../utils/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }));
vi.mock('../utils/useRequireAuth', () => ({
  useRequireAuth: () => ({ access_token: 'token', user: { id: 'user-a' } }),
}));
vi.mock('../utils/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../utils/api')>()),
  apiFetch: vi.fn(),
}));

// Saved trip dates are calendar days. Read as UTC midnight they become the
// evening before anywhere west of UTC, so run these in Detroit (UTC-4/-5).
// CI runs in UTC, where that bug would never show.
const originalTimezone = process.env.TZ;
beforeAll(() => {
  process.env.TZ = 'America/Detroit';
});
afterAll(() => {
  process.env.TZ = originalTimezone;
});

function expectWestOfUtc() {
  // Guards against the timezone silently not applying, which would make the
  // tests below pass for the wrong reason.
  expect(new Date(2027, 3, 10).getTimezoneOffset()).toBeGreaterThan(0);
}

const LISBON = {
  id: 't1',
  destination: 'Lisbon',
  start_date: '2027-04-10',
  end_date: '2027-04-12',
  interests: ['food'],
  itinerary_data: [{ day: 1, activities: ['Tram 28'] }],
  created_at: '2026-11-01T10:00:00Z',
};

describe('saved trip dates in a timezone west of UTC', () => {
  it('formatTripDates keeps the saved calendar days', () => {
    expectWestOfUtc();
    expect(formatTripDates('2027-04-10', '2027-04-12')).toBe('Apr 10 – Apr 12, 2027');
    // Month and year boundaries are where a one-day shift shows most.
    expect(formatTripDates('2026-12-31', '2027-01-01')).toBe('Dec 31 – Jan 1, 2027');
  });

  it('the trip card shows the same days as the detail panel', async () => {
    expectWestOfUtc();
    (apiFetch as Mock).mockResolvedValueOnce({ trips: [LISBON] });
    render(<MyTrips />);

    const card = await screen.findByRole('button', { name: /Lisbon/ });
    expect(card).toHaveTextContent('Apr 10 – Apr 12, 2027');
    expect(screen.getByText(/^Dates:/)).toHaveTextContent('Dates: 2027-04-10 to 2027-04-12');
  });
});
