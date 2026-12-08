import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  CircleCheck,
  LoaderCircle,
  Sparkles,
  Star,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Alert } from '../../components/Alert';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import {
  BarList,
  DayColumns,
  MiniStat,
  Panel,
  PanelLink,
  PanelTitle,
  StatCard,
} from '../../components/admin/DashboardParts';
import { StatusTag } from '../../components/bookings/StatusTag';
import { api } from '../../lib/api';
import { dhakaDateTime, type BookingStatus } from '../../lib/bookings';
import { formErrorsFrom } from '../../lib/form-errors';
import { taka } from '../../lib/money';
import { useDocumentTitle } from '../../lib/use-document-title';

interface ServiceCount {
  serviceId: string;
  serviceName: string;
  count: number;
}

interface AdminStats {
  users: { customers: number; newCustomersThisWeek: number; technicians: number };
  technicians: {
    waiting: number;
    approved: number;
    rejected: number;
    takingJobs: number;
    byService: ServiceCount[];
  };
  bookings: {
    today: number;
    emergenciesToday: number;
    thisMonth: number;
    jobValueThisMonth: number;
    thisMonthByStatus: { status: BookingStatus; count: number }[];
    thisMonthByService: ServiceCount[];
    lastDays: { date: string; count: number }[];
    latest: {
      id: string;
      serviceName: string;
      status: BookingStatus;
      emergency: boolean;
      createdAt: string;
      finalPrice: number | null;
      customerName: string;
      technicianName: string;
    }[];
  };
  ratings: {
    average: number | null;
    reviews: number;
    topRated: {
      userId: string;
      name: string;
      photoUrl: string | null;
      services: string[];
      areaName: string;
      ratingAvg: number;
      ratingCount: number;
    }[];
  };
  problemChecksThisMonth: number;
}

// the order a job goes through, then the two ways it can stop
const STATUS_ORDER: BookingStatus[] = [
  'requested',
  'accepted',
  'on_the_way',
  'arrived',
  'completed',
  'cancelled',
  'rejected',
];

const STATUS_NAMES: Record<BookingStatus, string> = {
  requested: 'Requested',
  accepted: 'Accepted',
  on_the_way: 'On the way',
  arrived: 'Arrived',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Not accepted',
};

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const today = () =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

function WaitingBanner({ waiting }: { waiting: number }) {
  if (waiting === 0) {
    return (
      <p className="flex items-center gap-3 rounded-box border border-[#bfdcd3] bg-pond-soft px-4 py-3 font-semibold">
        <CircleCheck size={20} className="text-pond" aria-hidden="true" />
        Nobody is waiting for approval. New sign-ups will show up in Technicians.
      </p>
    );
  }
  return (
    <Link
      to="/admin/technicians"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-box border border-turmeric-dark bg-turmeric-soft px-4 py-3.5 hover:border-tea"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-turmeric">
        <UserCheck size={20} aria-hidden="true" />
      </span>
      <span className="grid min-w-0 flex-1 basis-56">
        <b className="text-lg">
          {plural(waiting, 'technician is', 'technicians are')} waiting for approval
        </b>
        <span className="text-sm text-muted">
          Check their details and NID photo so customers can book them.
        </span>
      </span>
      <span className="inline-flex items-center gap-1 font-bold">
        Review now
        <ArrowRight size={18} aria-hidden="true" />
      </span>
    </Link>
  );
}

function Dashboard({ stats }: { stats: AdminStats }) {
  const { users, technicians, bookings, ratings } = stats;
  const statusCount = (status: BookingStatus) =>
    bookings.thisMonthByStatus.find((row) => row.status === status)?.count ?? 0;
  const completed = statusCount('completed');
  // of the bookings that have ended this month, how many ended with the work done
  const ended = completed + statusCount('cancelled') + statusCount('rejected');
  const completionRate = ended > 0 ? Math.round((completed / ended) * 100) : null;

  return (
    <>
      <WaitingBanner waiting={technicians.waiting} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Users}
          label="Customers"
          value={users.customers}
          note={`+${users.newCustomersThisWeek} this week`}
        />
        <StatCard
          icon={Wrench}
          label="Approved karigors"
          value={technicians.approved}
          note={`${technicians.takingJobs} taking jobs · ${users.technicians} signed up`}
        />
        <StatCard
          icon={CalendarCheck}
          label="Bookings this month"
          value={bookings.thisMonth}
          note={`${bookings.today} today · ${plural(bookings.emergenciesToday, 'emergency', 'emergencies')}`}
        />
        <StatCard
          icon={Banknote}
          label="Job value this month"
          value={taka(bookings.jobValueThisMonth)}
          note={`From ${plural(completed, 'completed job', 'completed jobs')}`}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <DayColumns title="Bookings in the last 14 days" days={bookings.lastDays} />
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
          <MiniStat
            icon={CircleCheck}
            label="Completion rate"
            value={completionRate === null ? 'No data yet' : `${completionRate}%`}
            note={
              ended > 0
                ? `${completed} of ${ended} finished bookings this month`
                : 'No finished bookings this month'
            }
          >
            <span className="h-2 rounded-full bg-paper" aria-hidden="true">
              <span
                className="block h-full rounded-full bg-pond"
                style={{ width: `${completionRate ?? 0}%` }}
              />
            </span>
          </MiniStat>
          <MiniStat
            icon={Star}
            label="Average rating"
            value={
              ratings.average === null ? 'No reviews yet' : `${ratings.average.toFixed(1)} / 5`
            }
            note={`From ${plural(ratings.reviews, 'review', 'reviews')}`}
          />
          <MiniStat
            icon={Sparkles}
            label="AI problem checks"
            value={stats.problemChecksThisMonth}
            note="Photos and descriptions checked this month"
          />
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        <BarList
          title="Bookings by status"
          note={`${bookings.thisMonth} this month`}
          rows={[...bookings.thisMonthByStatus]
            .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
            .map((row) => ({ label: STATUS_NAMES[row.status], count: row.count }))}
        />
        <BarList
          title="Bookings by service"
          note={`${bookings.thisMonth} this month`}
          rows={bookings.thisMonthByService.map((row) => ({
            label: row.serviceName,
            count: row.count,
          }))}
        />
        <BarList
          title="Karigors by service"
          note={`${technicians.approved} approved`}
          rows={technicians.byService.map((row) => ({
            label: row.serviceName,
            count: row.count,
          }))}
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Panel>
          <PanelTitle title="Top rated karigors" />
          {ratings.topRated.length === 0 ? (
            <p className="text-muted">No reviews yet.</p>
          ) : (
            <ol className="grid divide-y divide-line" aria-label="Top rated karigors">
              {ratings.topRated.map((karigor) => (
                <li key={karigor.userId} className="flex items-center gap-3 py-2.5">
                  <Avatar
                    name={karigor.name}
                    photoUrl={karigor.photoUrl}
                    className="size-10 bg-turmeric-soft text-sm font-bold"
                  />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-semibold">{karigor.name}</span>
                    <span className="truncate text-sm text-muted">
                      {karigor.services.join(', ')} · {karigor.areaName}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-bold tabular-nums">
                    <Star
                      size={15}
                      className="fill-turmeric text-turmeric-dark"
                      aria-hidden="true"
                    />
                    {karigor.ratingAvg.toFixed(1)}
                    <span className="font-normal text-muted">({karigor.ratingCount})</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
          <PanelLink to="/admin/technicians?tab=approved">See all approved karigors</PanelLink>
        </Panel>

        <Panel>
          <PanelTitle title="Latest bookings" />
          {bookings.latest.length === 0 ? (
            <p className="text-muted">No bookings yet.</p>
          ) : (
            <ul className="grid divide-y divide-line" aria-label="Latest bookings">
              {bookings.latest.map((booking) => (
                <li
                  key={booking.id}
                  className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5"
                >
                  <span className="grid min-w-0 flex-1 basis-60">
                    <span className="font-semibold">
                      #{booking.id.slice(-6).toUpperCase()} · {booking.serviceName}
                      {booking.emergency && (
                        <span className="ml-2 rounded-full bg-alert-soft px-2 py-0.5 text-xs font-bold text-alert">
                          Emergency
                        </span>
                      )}
                    </span>
                    <span className="text-sm text-muted">
                      {booking.customerName} → {booking.technicianName} ·{' '}
                      {dhakaDateTime(booking.createdAt)}
                    </span>
                  </span>
                  <StatusTag status={booking.status} />
                </li>
              ))}
            </ul>
          )}
          <PanelLink to="/admin/bookings">See all bookings</PanelLink>
        </Panel>
      </div>
    </>
  );
}

export default function AdminDashboardPage() {
  useDocumentTitle('Dashboard');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stillHere = true;
    api<AdminStats>('/admin/stats')
      .then((data) => stillHere && setStats(data))
      .catch((err: unknown) => {
        if (stillHere) setError(formErrorsFrom(err).message || "Couldn't load the numbers.");
      });
    return () => {
      stillHere = false;
    };
  }, [attempt]);

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-4xl font-extrabold">Dashboard</h1>
        <p className="text-muted">{today()} · How Karigor is doing</p>
      </div>

      {error ? (
        <div className="grid max-w-md gap-4">
          <Alert>{error}</Alert>
          <Button
            variant="secondary"
            onClick={() => {
              setError('');
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : !stats ? (
        <div className="grid place-items-center py-16 text-muted">
          <LoaderCircle className="animate-spin" aria-label="Loading the dashboard" />
        </div>
      ) : (
        <Dashboard stats={stats} />
      )}
    </div>
  );
}
