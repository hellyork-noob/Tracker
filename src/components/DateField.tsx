import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { localDateKey } from '../features/study/studyMath';

const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
const dayLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' });
const weekdays = Array.from({ length: 7 }, (_, index) =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(2024, 0, 7 + index)),
);
const toDate = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  const result = new Date(2000, 0, 1, 12);
  result.setFullYear(year, month - 1, date);
  return result;
};
const calendarKey = (date: Date) => localDateKey(date).padStart(10, '0');
function offsetDay(date: Date, amount: number) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + amount);
  return shifted;
}

function shiftMonth(day: string, offset: number) {
  const date = toDate(day);
  const dayOfMonth = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  const last = new Date(date);
  last.setMonth(last.getMonth() + 1, 0);
  date.setDate(Math.min(dayOfMonth, last.getDate()));
  return date.getFullYear() > 0 && Number.isFinite(date.getTime()) ? calendarKey(date) : day;
}

export default function DateField({ label, ariaLabel = label, value, onChange, required, hideLabel }: {
  label: string; ariaLabel?: string; value: string; onChange: (day: string) => void; required?: boolean; hideLabel?: boolean;
}) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const focusDay = useRef(false);
  const today = localDateKey();
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(today);
  const current = toDate(cursor);
  const monthStart = new Date(current);
  monthStart.setDate(1);
  const gridStart = offsetDay(monthStart, -monthStart.getDay());

  useLayoutEffect(() => {
    const popup = dialog.current;
    if (!open || !popup) return;
    if (!popup.open) popup.showModal();
    if (focusDay.current) {
      popup.querySelector<HTMLElement>('button[data-date-cursor]')?.focus({ preventScroll: true });
      focusDay.current = false;
    }
  }, [cursor, open]);

  function show() {
    focusDay.current = true;
    setCursor(value && !Number.isNaN(toDate(value).getTime()) ? value : today);
    setOpen(true);
  }

  function close() {
    dialog.current?.close();
    setOpen(false);
  }

  function choose(day: string) {
    onChange(day);
    close();
  }

  function moveDay(event: KeyboardEvent<HTMLButtonElement>) {
    let next: string;
    const moveBy = (amount: number) => {
      const date = offsetDay(current, amount);
      return date.getFullYear() > 0 && Number.isFinite(date.getTime()) ? calendarKey(date) : cursor;
    };
    switch (event.key) {
      case 'ArrowLeft': next = moveBy(-1); break;
      case 'ArrowRight': next = moveBy(1); break;
      case 'ArrowUp': next = moveBy(-7); break;
      case 'ArrowDown': next = moveBy(7); break;
      case 'Home': next = moveBy(-current.getDay()); break;
      case 'End': next = moveBy(6 - current.getDay()); break;
      case 'PageUp': next = shiftMonth(cursor, event.shiftKey ? -12 : -1); break;
      case 'PageDown': next = shiftMonth(cursor, event.shiftKey ? 12 : 1); break;
      default: return;
    }
    event.preventDefault();
    focusDay.current = true;
    setCursor(next);
  }

  return <div className="date-field">
    {!hideLabel && <label htmlFor={id}>{label}</label>}
    <div className="date-field-control">
      <input id={id} aria-label={ariaLabel} type="date" value={value} required={required} onChange={event => onChange(event.target.value)}
        onKeyDown={event => { if (event.altKey && event.key === 'ArrowDown') { event.preventDefault(); show(); } }}/>
      <button className="date-field-trigger" type="button" aria-label={`Open calendar for ${ariaLabel}`} aria-haspopup="dialog"
        aria-expanded={open} onClick={show}><CalendarDays size={17} aria-hidden="true"/></button>
    </div>
    {open && <dialog ref={dialog} className="app-glass-dialog app-calendar" aria-label={`${ariaLabel} calendar`}
      onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation(); }}
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="app-calendar-body">
        <div className="app-calendar-heading">
          <button type="button" className="iconbtn" aria-label="Previous month" onClick={() => setCursor(day => shiftMonth(day, -1))}><ChevronLeft size={17}/></button>
          <strong aria-live="polite">{monthLabel.format(current)}</strong>
          <button type="button" className="iconbtn" aria-label="Next month" onClick={() => setCursor(day => shiftMonth(day, 1))}><ChevronRight size={17}/></button>
        </div>
        <div className="app-calendar-grid">
          {weekdays.map(day => <span key={day} aria-hidden="true">{day}</span>)}
          {Array.from({ length: 42 }, (_, index) => {
            const date = offsetDay(gridStart, index);
            if (date.getFullYear() < 1 || !Number.isFinite(date.getTime())) return <span key={index} aria-hidden="true"/>;
            const day = calendarKey(date);
            return <button key={day} type="button" aria-label={dayLabel.format(date)} aria-pressed={day === value}
              aria-current={day === today ? 'date' : undefined} tabIndex={day === cursor ? 0 : -1}
              data-date-cursor={day === cursor || undefined} data-other-month={date.getMonth() !== current.getMonth() || undefined}
              onClick={() => choose(day)} onKeyDown={moveDay}>{date.getDate()}</button>;
          })}
        </div>
        <div className="app-glass-dialog-actions">
          {!required && value && <button type="button" className="secondary" onClick={() => choose('')}>Clear</button>}
          <button type="button" className="secondary" onClick={close}>Cancel</button>
          <button type="button" className="primary" onClick={() => choose(today)}>Today</button>
        </div>
      </div>
    </dialog>}
  </div>;
}
