// Past bookings for the demo, so the admin dashboard has something to show:
// npm run seed:demo-history -w server. Nothing here is a real person or a real job.
import { startOfDhakaDay } from '../utils/dhaka-time';
import { DEMO_KARIGORS, type DemoPerson } from './demo-data';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

// background customers: they only have past bookings, the live demo uses Rafiq and Nadia
export const DEMO_HISTORY_CUSTOMERS: (DemoPerson & { area: string })[] = [
  { name: 'Tanvir Hossain', phone: '01810000003', area: 'Khagan' },
  { name: 'Sabrina Rahman', phone: '01810000004', area: 'Ashulia', woman: true },
  { name: 'Imran Kabir', phone: '01810000005', area: 'Akran' },
  { name: 'Farzana Haque', phone: '01810000006', area: 'Daffodil Smart City', woman: true },
  { name: 'Mahmud Hasan', phone: '01810000007', area: 'Kumkumari' },
  { name: 'Tasnim Ara', phone: '01810000008', area: 'Birulia', woman: true },
];

// bookings made on each of the last 14 days, oldest first; the last number is today
export const HISTORY_PER_DAY = [2, 3, 1, 2, 4, 2, 3, 2, 1, 3, 4, 2, 3, 1];

// services in turn, so the common ones come up more often
const SERVICE_TURNS = [
  'electrician',
  'plumber',
  'ac-repair',
  'cleaner',
  'electrician',
  'plumber',
  'carpenter',
  'painter',
  'gas-fitter',
  'electrician',
  'ac-repair',
];

// what the customer wrote, what the AI made of it, and what the job cost in the end
const JOBS: Record<string, { text: string; summary: string; price: number }[]> = {
  electrician: [
    { text: 'fan ghurche na', summary: 'The ceiling fan does not turn.', price: 400 },
    {
      text: 'switch board theke spark hoy',
      summary: 'A switch board sparks when it is used.',
      price: 650,
    },
    { text: 'notun light lagabo 3 ta', summary: 'Three new lights need fitting.', price: 500 },
  ],
  plumber: [
    { text: 'rannaghorer kol theke pani pore', summary: 'The kitchen tap is leaking.', price: 450 },
    {
      text: 'bathroom er pipe leak korche',
      summary: 'A pipe under the bathroom sink is leaking.',
      price: 600,
    },
  ],
  'ac-repair': [
    { text: 'AC thanda hoy na', summary: 'The AC runs but does not cool.', price: 1800 },
    { text: 'AC theke pani pore', summary: 'Water drips from the indoor AC unit.', price: 1200 },
  ],
  cleaner: [
    { text: 'bathroom deep clean lagbe', summary: 'Deep cleaning for two bathrooms.', price: 1500 },
    {
      text: 'ghor shift er age clean',
      summary: 'A full flat clean before moving in.',
      price: 2500,
    },
  ],
  carpenter: [
    { text: 'darjar kobja bhenge geche', summary: 'A door hinge is broken.', price: 500 },
  ],
  painter: [
    {
      text: 'deyal er rong uthe jacche',
      summary: 'Paint is peeling off a bedroom wall.',
      price: 2800,
    },
  ],
  'gas-fitter': [
    { text: 'chular agun kom jole', summary: 'The stove burner flame is weak.', price: 550 },
  ],
};

// one in ten is cancelled by the customer and one in ten is not accepted
const OUTCOMES = [
  'completed',
  'completed',
  'completed',
  'cancelled',
  'completed',
  'completed',
  'rejected',
  'completed',
  'completed',
  'completed',
] as const;

const CANCEL_REASONS = ['I fixed it myself.', 'I found someone closer.', 'I am not at home today.'];

const REVIEWS = [
  { rating: 5, comment: 'Fixed it quickly and explained what was wrong.' },
  { rating: 5, comment: 'On time and very polite.' },
  { rating: 4, comment: 'Good work and a fair price.' },
  { rating: 5, comment: 'Clean work, no mess left behind.' },
  { rating: 4, comment: 'Came a little late but did a good job.' },
];

export interface DemoHistoryBooking {
  customerPhone: string;
  karigorPhone: string;
  area: string;
  serviceId: string;
  text: string;
  summary: string;
  status: (typeof OUTCOMES)[number];
  estimate: { min: number; max: number };
  finalPrice: number | null;
  cancelReason: string | null;
  // only some finished jobs get a review, like in real life
  review: { rating: number; comment: string } | null;
  createdAt: Date;
  scheduledAt: Date;
  // when the booking reached its last status
  endedAt: Date;
}

const roundTo50 = (amount: number) => Math.round(amount / 50) * 50;

// the same list every time for the same day, so running the seed again gives the same picture
export function demoHistory(now: Date): DemoHistoryBooking[] {
  const today = startOfDhakaDay(now);
  const approved = DEMO_KARIGORS.filter((k) => k.approved);
  const used = new Map<string, number>();
  const bookings: DemoHistoryBooking[] = [];
  let n = 0;

  for (const [dayIndex, count] of HISTORY_PER_DAY.entries()) {
    const daysAgo = HISTORY_PER_DAY.length - 1 - dayIndex;
    const dayStart = new Date(today.getTime() - daysAgo * DAY_MS);
    for (let j = 0; j < count; j++, n++) {
      const serviceId = SERVICE_TURNS[n % SERVICE_TURNS.length]!;
      const offering = approved.filter((k) => k.serviceIds.includes(serviceId));
      const turn = used.get(serviceId) ?? 0;
      used.set(serviceId, turn + 1);
      const karigor = offering[turn % offering.length]!;
      const customer = DEMO_HISTORY_CUSTOMERS[n % DEMO_HISTORY_CUSTOMERS.length]!;
      const jobs = JOBS[serviceId]!;
      const job = jobs[turn % jobs.length]!;
      const status = OUTCOMES[n % OUTCOMES.length]!;

      // booked between 9 am and 7 pm Dhaka time; today's are always in the past
      let createdAt = new Date(dayStart.getTime() + (9 + ((j * 4 + n) % 10)) * HOUR_MS);
      if (createdAt.getTime() > now.getTime() - HOUR_MS) {
        createdAt = new Date(now.getTime() - (j + 2) * HOUR_MS);
      }
      const scheduledAt = new Date(createdAt.getTime() + HOUR_MS);
      const wanted =
        status === 'completed'
          ? scheduledAt.getTime() + 45 * 60 * 1000
          : createdAt.getTime() + 20 * 60 * 1000;
      const endedAt = new Date(Math.min(wanted, now.getTime() - 60 * 1000));
      const review = status === 'completed' && n % 4 !== 3 ? REVIEWS[n % REVIEWS.length]! : null;

      bookings.push({
        customerPhone: customer.phone,
        karigorPhone: karigor.phone,
        area: customer.area,
        serviceId,
        text: job.text,
        summary: job.summary,
        status,
        estimate: { min: roundTo50(job.price * 0.8), max: roundTo50(job.price * 1.3) },
        finalPrice: status === 'completed' ? job.price : null,
        cancelReason: status === 'cancelled' ? CANCEL_REASONS[n % CANCEL_REASONS.length]! : null,
        review,
        createdAt,
        scheduledAt,
        endedAt,
      });
    }
  }
  return bookings;
}
