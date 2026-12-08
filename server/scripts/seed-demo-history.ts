// Past bookings for the demo, so the admin dashboard has numbers to show:
// npm run seed:demo-history -w server
// Run "npm run seed -w server" and "npm run seed:demo -w server" first.
// Safe to run again: the old history of the background customers is replaced.
// Only the background customers (01810000003 to 01810000008) are touched.
import mongoose, { type Types } from 'mongoose';
import { z } from 'zod';
import { connectDb } from '../src/config/db';
import { env } from '../src/config/env';
import areas from '../src/data/areas.json' with { type: 'json' };
import { BookingModel } from '../src/models/booking.model';
import { MessageModel } from '../src/models/message.model';
import { ProblemReportModel } from '../src/models/problem-report.model';
import { ReviewModel } from '../src/models/review.model';
import { ServiceModel } from '../src/models/service.model';
import { UserModel } from '../src/models/user.model';
import { demoSpot } from '../src/seed/demo-data';
import {
  DEMO_HISTORY_CUSTOMERS,
  demoHistory,
  type DemoHistoryBooking,
} from '../src/seed/demo-history';
import { upsertUser } from '../src/seed/seed';
import { hashPassword } from '../src/utils/password';
import { copyAvatar, DEMO_PHOTO } from './copy-avatar';

const DAY_MS = 24 * 60 * 60 * 1000;
const MISSING = 'is missing in server/.env (see .env.example)';
const demoEnv = z.object({
  TEST_USER_PASSWORD: z.string({ error: MISSING }).min(8, 'must be at least 8 characters'),
});

// the steps a booking went through, with who moved it on
function historyOf(
  booking: DemoHistoryBooking,
  customerId: Types.ObjectId,
  karigorId: Types.ObjectId,
) {
  const at = (ms: number) => new Date(Math.min(ms, booking.endedAt.getTime()));
  const created = booking.createdAt.getTime();
  const visit = booking.scheduledAt.getTime();
  const steps = [{ status: 'requested', at: booking.createdAt, byUserId: customerId }];
  if (booking.status === 'cancelled') {
    steps.push({ status: 'cancelled', at: booking.endedAt, byUserId: customerId });
  } else if (booking.status === 'rejected') {
    steps.push({ status: 'rejected', at: booking.endedAt, byUserId: karigorId });
  } else {
    steps.push(
      { status: 'accepted', at: at(created + 5 * 60 * 1000), byUserId: karigorId },
      { status: 'on_the_way', at: at(visit - 30 * 60 * 1000), byUserId: karigorId },
      { status: 'arrived', at: at(visit), byUserId: karigorId },
      { status: 'completed', at: booking.endedAt, byUserId: karigorId },
    );
  }
  return steps;
}

async function main() {
  const parsed = demoEnv.safeParse(process.env);
  if (!parsed.success) {
    for (const issue of parsed.error.issues)
      console.error(`${issue.path.join('.')} ${issue.message}`);
    process.exit(1);
  }

  await connectDb(env.MONGODB_URI);
  try {
    const now = new Date();
    const plan = demoHistory(now);

    const karigors = await UserModel.find({
      phone: { $in: [...new Set(plan.map((b) => b.karigorPhone))] },
      role: 'technician',
    });
    const karigorByPhone = new Map(karigors.map((k) => [k.phone, k]));
    if (karigorByPhone.size !== new Set(plan.map((b) => b.karigorPhone)).size) {
      throw new Error('Some demo karigors are missing. Run "npm run seed:demo -w server" first.');
    }
    const services = await ServiceModel.find({}, 'name');
    const serviceName = new Map(services.map((s) => [s.id as string, s.name]));

    // the background customers' numbers must not belong to anyone else
    const taken = await UserModel.find({
      phone: { $in: DEMO_HISTORY_CUSTOMERS.map((c) => c.phone) },
    });
    const clashes = taken.filter(
      (user) => user.role !== 'customer' || !user.photoUrl?.includes(DEMO_PHOTO),
    );
    if (clashes.length > 0) {
      const list = clashes.map((u) => `${u.phone} (${u.name})`).join(', ');
      throw new Error(`These phone numbers already belong to other accounts: ${list}`);
    }

    const passwordHash = await hashPassword(parsed.data.TEST_USER_PASSWORD);
    const customerByPhone = new Map<string, Types.ObjectId>();
    for (const [index, person] of DEMO_HISTORY_CUSTOMERS.entries()) {
      const photoUrl = await copyAvatar(person, 80 + index);
      const user = await upsertUser({
        name: person.name,
        phone: person.phone,
        role: 'customer',
        passwordHash,
        photoUrl,
      });
      // they joined a few weeks ago, so they don't count as new customers this week
      await UserModel.collection.updateOne(
        { _id: user._id },
        { $set: { createdAt: new Date(now.getTime() - (20 + index) * DAY_MS) } },
      );
      customerByPhone.set(person.phone, user._id);
    }

    // throw away the history from an earlier run
    const customerIds = [...customerByPhone.values()];
    const old = await BookingModel.find({ customerId: { $in: customerIds } }, '_id');
    await Promise.all([
      MessageModel.deleteMany({ bookingId: { $in: old.map((b) => b._id) } }),
      ReviewModel.deleteMany({ customerId: { $in: customerIds } }),
      BookingModel.deleteMany({ customerId: { $in: customerIds } }),
      ProblemReportModel.deleteMany({ customerId: { $in: customerIds } }),
    ]);

    for (const [index, booking] of plan.entries()) {
      const customerId = customerByPhone.get(booking.customerPhone)!;
      const karigorId = karigorByPhone.get(booking.karigorPhone)!._id;
      const area = areas.find((a) => a.name === booking.area);
      if (!area) throw new Error(`Unknown area: ${booking.area}`);
      const spot = demoSpot(area, index);

      const report = await ProblemReportModel.create({
        customerId,
        mode: 'describe',
        text: booking.text,
        finalServiceId: booking.serviceId,
        ai: {
          understood: true,
          serviceId: booking.serviceId,
          serviceName: serviceName.get(booking.serviceId) ?? booking.serviceId,
          skillIds: [],
          summary: booking.summary,
          urgency: 'normal',
          confidence: 'high',
          safetyTips: [],
          priceLines: [],
          estimate: booking.estimate,
          matchesChosenService: true,
        },
      });
      const saved = await BookingModel.create({
        customerId,
        technicianId: karigorId,
        problemReportId: report._id,
        serviceId: booking.serviceId,
        scheduledAt: booking.scheduledAt,
        location: { type: 'Point', coordinates: [spot.lng, spot.lat] },
        addressText: `House ${12 + (index % 30)}, Road ${1 + (index % 7)}, ${area.name}`,
        status: booking.status,
        statusHistory: historyOf(booking, customerId, karigorId),
        estimate: booking.estimate,
        ...(booking.finalPrice !== null ? { finalPrice: booking.finalPrice } : {}),
        ...(booking.cancelReason ? { cancelReason: booking.cancelReason } : {}),
      });
      // put the dates back in the past, where the booking really happened
      await Promise.all([
        BookingModel.collection.updateOne(
          { _id: saved._id },
          { $set: { createdAt: booking.createdAt, updatedAt: booking.endedAt } },
        ),
        ProblemReportModel.collection.updateOne(
          { _id: report._id },
          { $set: { createdAt: booking.createdAt, updatedAt: booking.createdAt } },
        ),
      ]);
      if (booking.review) {
        const review = await ReviewModel.create({
          bookingId: saved._id,
          customerId,
          technicianId: karigorId,
          serviceId: booking.serviceId,
          ...booking.review,
        });
        await ReviewModel.collection.updateOne(
          { _id: review._id },
          {
            $set: {
              createdAt: new Date(
                Math.min(booking.endedAt.getTime() + 60 * 60 * 1000, now.getTime()),
              ),
            },
          },
        );
      }
    }

    const count = (status: string) => plan.filter((b) => b.status === status).length;
    console.log(
      `\nDemo history is ready: ${plan.length} bookings for ${DEMO_HISTORY_CUSTOMERS.length} background customers ` +
        `(${count('completed')} completed, ${count('cancelled')} cancelled, ${count('rejected')} not accepted, ` +
        `${plan.filter((b) => b.review).length} reviews).`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
