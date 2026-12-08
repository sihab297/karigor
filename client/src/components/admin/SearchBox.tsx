import { Search } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '../Button';

// searches when the admin presses Search or Enter
export function SearchBox({ label, onSearch }: { label: string; onSearch: (q: string) => void }) {
  const id = useId();
  const [text, setText] = useState('');
  return (
    <form
      className="flex min-w-0 gap-2"
      role="search"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
    >
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-box border-[1.5px] border-line bg-white px-3 focus-within:border-tea">
        <Search size={18} className="text-muted" aria-hidden="true" />
        <input
          id={id}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={label}
          // w-0: the input takes its width from flex-1, so its default size can't widen the page on phones
          className="w-0 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted/70"
        />
      </span>
      <Button type="submit" variant="secondary">
        Search
      </Button>
    </form>
  );
}
