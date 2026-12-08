import { describe, expect, it } from 'vitest';
import areas from '../../src/data/areas.json' with { type: 'json' };
import { DEMO_CUSTOMERS, DEMO_KARIGORS } from '../../src/seed/demo-data';
import { DEMO_HISTORY_CUSTOMERS, HISTORY_PER_DAY, demoHistory } from '../../src/seed/demo-history';
import { startOfDhakaDay } from '../../src/utils/dhaka-time';

// Wednesday 9 December 2026, 10:00 in Dhaka
const NOW = new Date('2026-12-09T04:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;

describe('demo booking history', () => {
  const plan = demoHistory(NOW);

  it('spreads the bookings over the last 14 Dhaka days, all in the past', () => {
    expect(plan).toHaveLength(HISTORY_PER_DAY.reduce((a, b) => a + b, 0));
    const firstDay = startOfDhakaDay(NOW).getTime() - 13 * DAY_MS;
    for (const booking of plan) {
      expect(booking.createdAt.getTime()).toBeGreaterThanOrEqual(firstDay);
      expect(booking.createdAt.getTime()).toBeLessThan(NOW.getTime());
      expect(booking.endedAt.getTime()).toBeLessThan(NOW.getTime());
      expect(booking.endedAt.getTime()).toBeGreaterThan(booking.createdAt.getTime());
    }
    const today = plan.filter((b) => b.createdAt >= startOfDhakaDay(NOW));
    expect(today).toHaveLength(HISTORY_PER_DAY.at(-1)!);
  });

  it('keeps today in the past even early in the morning', () => {
    const early = new Date('2026-12-08T19:30:00Z'); // 01:30 in Dhaka
    for (const booking of demoHistory(early)) {
      expect(booking.endedAt.getTime()).toBeLessThan(early.getTime());
    }
  });

  it('books approved demo karigors for a service they offer', () => {
    const karigors = new Map(DEMO_KARIGORS.map((k) => [k.phone, k]));
    for (const booking of plan) {
      const karigor = karigors.get(booking.karigorPhone)!;
      expect(karigor.approved).toBe(true);
      expect(karigor.serviceIds).toContain(booking.serviceId);
    }
    expect(new Set(plan.map((b) => b.serviceId)).size).toBe(7);
  });

  it('gives finished jobs a price and most of them a review', () => {
    const completed = plan.filter((b) => b.status === 'completed');
    expect(completed.length).toBeGreaterThan(plan.length * 0.7);
    for (const booking of completed) {
      expect(booking.finalPrice).toBeGreaterThan(0);
      expect(booking.cancelReason).toBeNull();
    }
    expect(completed.filter((b) => b.review).length).toBeGreaterThan(completed.length / 2);
    for (const booking of plan.filter((b) => b.status !== 'completed')) {
      expect(booking.finalPrice).toBeNull();
      expect(booking.review).toBeNull();
    }
    expect(plan.filter((b) => b.status === 'cancelled').every((b) => b.cancelReason)).toBe(true);
    expect(plan.some((b) => b.status === 'rejected')).toBe(true);
  });

  it('never uses the live demo customers', () => {
    const live = new Set(DEMO_CUSTOMERS.map((c) => c.phone));
    expect(plan.some((b) => live.has(b.customerPhone))).toBe(false);
    const names = new Set(areas.map((a) => a.name));
    for (const customer of DEMO_HISTORY_CUSTOMERS) expect(names).toContain(customer.area);
  });

  it('is the same every time for the same moment', () => {
    expect(demoHistory(NOW)).toEqual(plan);
  });
});
