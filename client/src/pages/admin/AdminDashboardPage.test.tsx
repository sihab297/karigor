import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockApi, renderAt, testUsers } from '../../test/helpers';

const days = Array.from({ length: 14 }, (_, i) => ({
  date: `2026-11-${String(i + 4).padStart(2, '0')}`,
  count: i === 13 ? 5 : i % 3,
}));

const stats = {
  users: { customers: 248, newCustomersThisWeek: 12, technicians: 41 },
  technicians: {
    waiting: 3,
    approved: 36,
    rejected: 2,
    takingJobs: 30,
    byService: [
      { serviceId: 'electrician', serviceName: 'Electrician', count: 9 },
      { serviceId: 'plumber', serviceName: 'Plumber', count: 7 },
    ],
  },
  bookings: {
    today: 17,
    emergenciesToday: 2,
    thisMonth: 114,
    jobValueThisMonth: 28600,
    thisMonthByStatus: [
      { status: 'requested', count: 14 },
      { status: 'accepted', count: 19 },
      { status: 'rejected', count: 4 },
      { status: 'cancelled', count: 7 },
      { status: 'on_the_way', count: 6 },
      { status: 'arrived', count: 0 },
      { status: 'completed', count: 64 },
    ],
    thisMonthByService: [
      { serviceId: 'electrician', serviceName: 'Electrician', count: 31 },
      { serviceId: 'plumber', serviceName: 'Plumber', count: 27 },
    ],
    lastDays: days,
    latest: [
      {
        id: '6729a1c4e1f0a1b2c3d4e5f6',
        serviceName: 'Plumber',
        status: 'completed',
        emergency: true,
        createdAt: '2026-11-17T04:00:00.000Z',
        finalPrice: 450,
        customerName: 'Nusrat Jahan',
        technicianName: 'Rahim Uddin',
      },
    ],
  },
  ratings: {
    average: 4.7,
    reviews: 312,
    topRated: [
      {
        userId: 'u1',
        name: 'Nurul Amin',
        photoUrl: null,
        services: ['Electrician'],
        areaName: 'Khagan',
        ratingAvg: 4.9,
        ratingCount: 52,
      },
    ],
  },
  problemChecksThisMonth: 120,
};

function signedInAdmin(routes: Parameters<typeof mockApi>[0]) {
  localStorage.setItem('karigor.token', 'saved-token');
  return mockApi({
    'GET /auth/me': () => ({ body: { data: { user: testUsers.admin } } }),
    ...routes,
  });
}

describe('Admin dashboard', () => {
  it('shows the key numbers and the bookings this month', async () => {
    signedInAdmin({ 'GET /admin/stats': () => ({ body: { data: stats } }) });
    renderAt('/admin');

    expect(await screen.findByText('248')).toBeInTheDocument();
    expect(screen.getByText('+12 this week')).toBeInTheDocument();
    expect(screen.getByText('30 taking jobs · 41 signed up')).toBeInTheDocument();
    expect(screen.getByText('17 today · 2 emergencies')).toBeInTheDocument();
    expect(screen.getByText('From 64 completed jobs')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /3 technicians are waiting for approval/ }),
    ).toHaveAttribute('href', '/admin/technicians');

    const byStatus = screen.getByRole('list', { name: 'Bookings by status' });
    const statusRows = within(byStatus).getAllByRole('listitem');
    expect(statusRows).toHaveLength(7);
    // the order a job goes through, then cancelled and not accepted
    expect(statusRows.map((row) => row.firstElementChild?.textContent)).toEqual([
      'Requested',
      'Accepted',
      'On the way',
      'Arrived',
      'Completed',
      'Cancelled',
      'Not accepted',
    ]);
    expect(within(byStatus).getByText('64')).toBeInTheDocument();
    expect(screen.getAllByText('114 this month')).toHaveLength(2);

    const byService = screen.getByRole('list', { name: 'Bookings by service' });
    expect(within(byService).getByText('Electrician')).toBeInTheDocument();
    const karigors = screen.getByRole('list', { name: 'Karigors by service' });
    expect(within(karigors).getByText('9')).toBeInTheDocument();
  });

  it('shows the last 14 days, the rates and the latest activity', async () => {
    signedInAdmin({ 'GET /admin/stats': () => ({ body: { data: stats } }) });
    renderAt('/admin');

    const chart = await screen.findByRole('list', { name: 'Bookings in the last 14 days' });
    expect(within(chart).getAllByRole('listitem')).toHaveLength(14);
    expect(within(chart).getByText('Tue 17 Nov: 5 bookings')).toBeInTheDocument();
    expect(within(chart).getByText('Wed 4 Nov: 0 bookings')).toBeInTheDocument();

    // 64 completed out of 64 + 7 cancelled + 4 not accepted
    expect(screen.getByText('85%')).toBeInTheDocument();
    expect(screen.getByText('64 of 75 finished bookings this month')).toBeInTheDocument();
    expect(screen.getByText('4.7 / 5')).toBeInTheDocument();
    expect(screen.getByText('From 312 reviews')).toBeInTheDocument();

    const top = screen.getByRole('list', { name: 'Top rated karigors' });
    expect(within(top).getByText('Nurul Amin')).toBeInTheDocument();
    expect(within(top).getByText('Electrician · Khagan')).toBeInTheDocument();

    const latest = screen.getByRole('list', { name: 'Latest bookings' });
    expect(within(latest).getByText(/#D4E5F6 · Plumber/)).toBeInTheDocument();
    expect(within(latest).getByText(/Nusrat Jahan → Rahim Uddin/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See all bookings' })).toHaveAttribute(
      'href',
      '/admin/bookings',
    );
  });

  it('stays calm when there is nothing to show yet', async () => {
    signedInAdmin({
      'GET /admin/stats': () => ({
        body: {
          data: {
            ...stats,
            technicians: { ...stats.technicians, waiting: 0 },
            bookings: {
              ...stats.bookings,
              thisMonthByStatus: stats.bookings.thisMonthByStatus.map((row) => ({
                ...row,
                count: 0,
              })),
              latest: [],
            },
            ratings: { average: null, reviews: 0, topRated: [] },
          },
        },
      }),
    });
    renderAt('/admin');

    expect(await screen.findByText(/Nobody is waiting for approval/)).toBeInTheDocument();
    expect(screen.getByText('No finished bookings this month')).toBeInTheDocument();
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.getByText('No bookings yet.')).toBeInTheDocument();
  });

  it('shows an error with a way to try again', async () => {
    signedInAdmin({
      'GET /admin/stats': () => ({
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Something went wrong.' } },
      }),
    });
    renderAt('/admin');

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
