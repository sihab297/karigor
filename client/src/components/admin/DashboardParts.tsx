import type { LucideIcon } from 'lucide-react';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

const panelClass = 'grid content-start gap-4 rounded-box border border-line bg-white p-4 sm:p-5';

export function Panel({ children }: { children: ReactNode }) {
  return <section className={panelClass}>{children}</section>;
}

export function PanelTitle({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <h2 className="flex items-baseline justify-between gap-3 text-lg font-bold">
      {title}
      {note !== undefined && (
        <span className="shrink-0 whitespace-nowrap text-sm font-normal text-muted">{note}</span>
      )}
    </h2>
  );
}

export function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-0.5 justify-self-start text-sm font-semibold text-pond underline-offset-2 hover:underline"
    >
      {children}
      <ChevronRight size={15} aria-hidden="true" />
    </Link>
  );
}

// one headline number with a short note under it
export function StatCard({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  note: ReactNode;
}) {
  return (
    <div className="grid content-start gap-2.5 rounded-box border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-semibold text-muted">{label}</span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pond-soft text-pond">
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <span className="font-heading text-3xl font-extrabold leading-none tabular-nums sm:text-4xl">
        {value}
      </span>
      <span className="text-sm text-muted">{note}</span>
    </div>
  );
}

// one series of counts as horizontal bars: same colour for every bar, value in text beside it
export function BarList({
  title,
  rows,
  note,
}: {
  title: string;
  rows: { label: string; count: number }[];
  // beside the title; the total when left out
  note?: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <section className={panelClass}>
      <PanelTitle title={title} note={note ?? `${total} in total`} />
      <ul className="grid gap-2.5" aria-label={title}>
        {rows.map((row) => (
          <li
            key={row.label}
            className="grid grid-cols-[7rem_minmax(0,1fr)_2.25rem] items-center gap-3 text-sm"
          >
            <span className="truncate">{row.label}</span>
            <span className="h-2.5 rounded-r-[4px] bg-paper" aria-hidden="true">
              {row.count > 0 && (
                <span
                  className="block h-full rounded-r-[4px] bg-pond"
                  style={{ width: `${(row.count / max) * 100}%` }}
                />
              )}
            </span>
            <span className="text-right font-bold tabular-nums">
              <span className="sr-only">{row.label}: </span>
              {row.count}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const dayName = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const dayNumber = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dhaka', day: 'numeric' });
const atDhakaNoon = (date: string) => new Date(`${date}T12:00:00+06:00`);

// bookings per day as columns; hover or focus a day to see its number
export function DayColumns({
  title,
  days,
}: {
  title: string;
  days: { date: string; count: number }[];
}) {
  const max = Math.max(1, ...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const last = days.length - 1;
  return (
    <section className={panelClass}>
      <PanelTitle title={title} note={`${total} in total`} />
      <div className="grid gap-2">
        <div className="relative pt-3">
          <span
            className="absolute inset-x-0 top-3 border-t border-dashed border-line"
            aria-hidden="true"
          >
            <span className="absolute -top-2.5 right-0 bg-white pl-1 text-xs text-muted">
              {max}
            </span>
          </span>
          <ul
            aria-label={title}
            className="grid h-44 items-end gap-1 border-b border-line sm:gap-1.5 lg:h-60"
            style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          >
            {days.map((day, i) => {
              const name = dayName.format(atDhakaNoon(day.date));
              const count = `${day.count} ${day.count === 1 ? 'booking' : 'bookings'}`;
              // keep the tooltips at the two ends inside the card
              const place =
                i < 3 ? 'left-0' : i > last - 3 ? 'right-0' : 'left-1/2 -translate-x-1/2';
              return (
                <li
                  key={day.date}
                  tabIndex={0}
                  className="group flex h-full flex-col justify-end rounded-t-[4px] outline-none focus-visible:ring-2 focus-visible:ring-tea"
                >
                  <span className="sr-only">{`${name}: ${count}`}</span>
                  <span
                    className="relative block"
                    style={{ height: `${(day.count / max) * 100}%` }}
                    aria-hidden="true"
                  >
                    <span className="block h-full rounded-t-[4px] bg-pond group-hover:bg-tea" />
                    <span
                      className={`pointer-events-none absolute bottom-full z-10 mb-1.5 grid whitespace-nowrap rounded-md bg-tea px-2.5 py-1.5 text-xs text-white opacity-0 shadow group-hover:opacity-100 group-focus-visible:opacity-100 ${place}`}
                    >
                      <span className="opacity-80">{name}</span>
                      <b>{count}</b>
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div
          className="grid gap-1 text-center text-[11px] text-muted sm:gap-1.5 sm:text-xs"
          style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {days.map((day, i) => (
            <span key={day.date} className={i === last ? 'font-bold text-tea' : ''}>
              {dayNumber.format(atDhakaNoon(day.date))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// a small figure with a label, for the column beside the chart
export function MiniStat({
  icon: Icon,
  label,
  value,
  note,
  children,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  note: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid content-start gap-1.5 rounded-box border border-line bg-white p-4">
      <span className="flex items-center gap-2 text-sm font-semibold text-muted">
        <Icon size={16} className="text-pond" aria-hidden="true" />
        {label}
      </span>
      <span className="font-heading text-2xl font-extrabold leading-none tabular-nums">
        {value}
      </span>
      {children}
      <span className="text-sm text-muted">{note}</span>
    </div>
  );
}
