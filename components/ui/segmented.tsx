'use client';

/** Two or three choices that change what is shown, e.g. the scheme of a grid method. */
export function Segmented<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: Array<{ value: Value; label: string }>;
  onChange: (value: Value) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="no-print inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-line bg-bg-2 p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`rounded-md px-3 py-1.5 text-[13.5px] font-semibold transition-colors ${
            option.value === value ? 'bg-ink text-panel' : 'text-muted hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
