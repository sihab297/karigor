import { useId } from 'react';

export interface SortOption<T extends string> {
  value: T;
  label: string;
}

export function SortSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: SortOption<T>[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <span className="flex items-center gap-2">
      <label htmlFor={id} className="whitespace-nowrap text-sm font-semibold text-muted">
        Sort by
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="h-10 rounded-box border-[1.5px] border-line bg-white px-2.5 text-sm font-semibold focus:border-tea focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
