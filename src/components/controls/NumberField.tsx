import { useId, type ReactNode } from 'react';

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  hint?: string;
  error?: string;
  unit?: string;
  disabled?: boolean;
  /** "numeric" for integers, "decimal" for fractions, "text" for lists like "8, 6". */
  inputMode?: 'numeric' | 'decimal' | 'text';
  className?: string;
  /** Control shown on the same row as the input, e.g. a button that fills the field. */
  action?: ReactNode;
}

/**
 * Text input with numeric keyboard: lets the user type freely (e.g. "0." on the
 * way to "0.3") and shows validation inline instead of silently rejecting keys.
 */
export function NumberField({ label, value, onChange, placeholder, hint, error, unit, disabled, inputMode = 'numeric', className = '', action }: NumberFieldProps) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-700">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <input
            id={id}
            type="text"
            inputMode={inputMode}
            autoComplete="off"
            value={value}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
            className={`w-full rounded-md border bg-white px-2.5 py-1.5 text-sm tabular-nums shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
              unit ? 'pr-10' : ''
            } ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : 'border-slate-300 focus:border-sky-500 focus:ring-sky-100'}`}
          />
          {unit && <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-slate-400">{unit}</span>}
        </div>
        {action}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-[11px] text-red-600">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-[11px] leading-snug text-slate-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
