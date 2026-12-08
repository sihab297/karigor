import { BOOKING_STATUSES, BookingModel } from '../models/booking.model';
import { ProblemReportModel } from '../models/problem-report.model';
import { ServiceModel } from '../models/service.model';
import { TechnicianProfileModel } from '../models/technician-profile.model';
import { UserModel, type UserDocument } from '../models/user.model';
import { startOfDhakaDay, startOfDhakaMonth } from '../utils/dhaka-time';
import { buildBookingViews } from './booking-view';

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
// the column chart on the dashboard shows this many days, today included
export const TREND_DAYS = 14;
const TOP_RATED = 5;
const RECENT_BOOKINGS = 5;

// "2026-11-17" for the Dhaka day a moment falls on
function dhakaDate(date: Date) {
  return new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// the numbers on the admin dashboard; "today" and "this month" are in Dhaka time
export async function getAdminStats(now = new Date()) {
  const today = startOfDhakaDay(now);
  const month = startOfDhakaMonth(now);
  const weekAgo = new Date(now.getTime() - WEEK_MS);
  const trendStart = new Date(today.getTime() - (TREND_DAYS - 1) * DAY_MS);
  const thisMonth = { createdAt: { $gte: month } };

  const [
    customers,
    newCustomers,
    technicians,
    approval,
    takingJobs,
    bookingsToday,
    emergenciesToday,
    byStatus,
    byService,
    services,
    problemChecks,
    completed,
    perDay,
    perService,
    ratings,
    topRated,
    recent,
  ] = await Promise.all([
    UserModel.countDocuments({ role: 'customer' }),
    UserModel.countDocuments({ role: 'customer', createdAt: { $gte: weekAgo } }),
    UserModel.countDocuments({ role: 'technician' }),
    TechnicianProfileModel.aggregate<{ _id: string; count: number }>([
      { $group: { _id: '$approvalStatus', count: { $sum: 1 } } },
    ]),
    TechnicianProfileModel.countDocuments({ approvalStatus: 'approved', acceptingJobs: true }),
    BookingModel.countDocuments({ createdAt: { $gte: today } }),
    BookingModel.countDocuments({ createdAt: { $gte: today }, emergency: true }),
    BookingModel.aggregate<{ _id: string; count: number }>([
      { $match: thisMonth },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    BookingModel.aggregate<{ _id: string; count: number }>([
      { $match: thisMonth },
      { $group: { _id: '$serviceId', count: { $sum: 1 } } },
    ]),
    ServiceModel.find({}, 'name'),
    ProblemReportModel.countDocuments(thisMonth),
    // what customers paid for the jobs finished this month
    BookingModel.aggregate<{ value: number }>([
      { $match: { ...thisMonth, status: 'completed' } },
      { $group: { _id: null, value: { $sum: '$finalPrice' } } },
    ]),
    BookingModel.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: trendStart } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+06:00' } },
          count: { $sum: 1 },
        },
      },
    ]),
    TechnicianProfileModel.aggregate<{ _id: string; count: number }>([
      { $match: { approvalStatus: 'approved' } },
      { $unwind: '$serviceIds' },
      { $group: { _id: '$serviceIds', count: { $sum: 1 } } },
    ]),
    // every review counts once, so a karigor with many reviews weighs more
    TechnicianProfileModel.aggregate<{ reviews: number; stars: number }>([
      { $match: { approvalStatus: 'approved', ratingCount: { $gt: 0 } } },
      {
        $group: {
          _id: null,
          reviews: { $sum: '$ratingCount' },
          stars: { $sum: { $multiply: ['$ratingAvg', '$ratingCount'] } },
        },
      },
    ]),
    TechnicianProfileModel.find({ approvalStatus: 'approved', ratingCount: { $gt: 0 } })
      .sort({ ratingAvg: -1, ratingCount: -1 })
      .limit(TOP_RATED)
      .populate<{ userId: UserDocument | null }>('userId', 'name photoUrl'),
    BookingModel.find().sort({ createdAt: -1, _id: -1 }).limit(RECENT_BOOKINGS),
  ]);

  const approvalCount = (status: string) => approval.find((a) => a._id === status)?.count ?? 0;
  const statusCount = new Map(byStatus.map((s) => [s._id, s.count]));
  const serviceCount = new Map(byService.map((s) => [s._id, s.count]));
  const technicianCount = new Map(perService.map((s) => [s._id, s.count]));
  const dayCount = new Map(perDay.map((d) => [d._id, d.count]));
  const serviceName = new Map(services.map((s) => [s.id as string, s.name]));
  const byCount = <T extends { count: number; serviceName: string }>(a: T, b: T) =>
    b.count - a.count || a.serviceName.localeCompare(b.serviceName);
  const rating = ratings[0];
  const recentViews = await buildBookingViews(recent, () => 'admin');

  return {
    users: { customers, newCustomersThisWeek: newCustomers, technicians },
    technicians: {
      waiting: approvalCount('pending'),
      approved: approvalCount('approved'),
      rejected: approvalCount('rejected'),
      takingJobs,
      // approved karigors who offer each service, most first
      byService: services
        .map((service) => ({
          serviceId: service.id as string,
          serviceName: service.name,
          count: technicianCount.get(service.id as string) ?? 0,
        }))
        .sort(byCount),
    },
    bookings: {
      today: bookingsToday,
      emergenciesToday,
      thisMonth: byStatus.reduce((sum, s) => sum + s.count, 0),
      jobValueThisMonth: completed[0]?.value ?? 0,
      // every status, even with 0, so the chart always has the same rows
      thisMonthByStatus: BOOKING_STATUSES.map((status) => ({
        status,
        count: statusCount.get(status) ?? 0,
      })),
      // every service, most booked first
      thisMonthByService: services
        .map((service) => ({
          serviceId: service.id as string,
          serviceName: service.name,
          count: serviceCount.get(service.id as string) ?? 0,
        }))
        .sort(byCount),
      // one row per Dhaka day, oldest first, days without bookings included
      lastDays: Array.from({ length: TREND_DAYS }, (_, i) => {
        const date = dhakaDate(new Date(trendStart.getTime() + i * DAY_MS));
        return { date, count: dayCount.get(date) ?? 0 };
      }),
      latest: recentViews.map((booking) => ({
        id: booking.id,
        serviceName: booking.serviceName,
        status: booking.status,
        emergency: booking.emergency,
        createdAt: booking.createdAt,
        finalPrice: booking.finalPrice,
        customerName: booking.customer.name,
        technicianName: booking.technician.name,
      })),
    },
    ratings: {
      average:
        rating && rating.reviews > 0 ? Math.round((rating.stars / rating.reviews) * 10) / 10 : null,
      reviews: rating?.reviews ?? 0,
      topRated: topRated
        .filter((profile) => profile.userId)
        .map((profile) => ({
          userId: profile.userId!.id as string,
          name: profile.userId!.name,
          photoUrl: profile.userId!.photoUrl ?? null,
          services: profile.serviceIds.map((id) => serviceName.get(id) ?? id),
          areaName: profile.areaName,
          ratingAvg: profile.ratingAvg,
          ratingCount: profile.ratingCount,
        })),
    },
    problemChecksThisMonth: problemChecks,
  };
}
