import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/utils/cn';

/** Search box that updates the address bar a moment after typing stops. */
export function SearchBox({
  value,
  onChange,
  placeholder = 'Search',
  label = placeholder,
  className,
}) {
  const [text, setText] = useState(value);
  const [synced, setSynced] = useState(value);
  if (value !== synced) {
    // Back/forward changed the address: show what it says.
    setSynced(value);
    setText(value);
  }
  useEffect(() => {
    if (text === value) return undefined;
    const timer = setTimeout(() => onChange(text), 250);
    return () => clearTimeout(timer);
  }, [text, value, onChange]);

  return (
    <div className={cn('relative min-w-0 flex-1 sm:max-w-sm', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" />
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-12 w-full border border-line bg-white pr-4 pl-10 text-[0.9375rem] text-ink outline-none placeholder:text-muted/70 hover:border-muted/50 focus:border-primary"
      />
    </div>
  );
}
