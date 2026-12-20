/*
 * Display formatting and parsing for the API's wire formats: decimals as strings ("12.50"),
 * dates as "YYYY-MM-DD", times as "HH:mm", and date-times as ISO strings.
 * Every formatter takes the locale explicitly; components get it from useLocale().
 */

const pad = (n: number) => String(n).padStart(2, '0')

/** "YYYY-MM-DD" as a local Date at midnight; new Date("YYYY-MM-DD") would read it as UTC. */
export function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function toDateString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "YYYY-MM-DD" for the day, or undefined if there is none such as 31 February. */
function validDate(year: number, month: number, day: number): string | undefined {
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? toDateString(date)
    : undefined
}

type DatePart = 'day' | 'month' | 'year'

/** The order the locale writes a date's parts in: day, month, year in de-AT. */
function dateOrder(locale: string): DatePart[] {
  return new Intl.DateTimeFormat(locale)
    .formatToParts(new Date(2000, 11, 31))
    .flatMap(({ type }) => (type === 'day' || type === 'month' || type === 'year' ? [type] : []))
}

/**
 * Reads a typed date in the locale's order, filling in what is left out from today: "3" is the
 * 3rd of this month, "3.11" (or "3/11", "3-11") the 3rd of November this year, and "3.11.26" the
 * same in 2026. Digits alone split in twos: "0311", "031126", "03112026". ISO dates, such as
 * "2026-11-03", read as they are. Returns "YYYY-MM-DD", or undefined for text that is no date.
 */
export function parseDateText(
  text: string,
  locale: string,
  today = new Date(),
): string | undefined {
  const typed = text.trim()
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(typed)
  if (iso) return validDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const digits = /^(\d\d)(\d\d)(\d\d|\d{4})?$/.exec(typed)
  const fields = digits
    ? digits.slice(1).filter(Boolean)
    : typed.replace(/[./-]$/, '').split(/[./-]/)
  if (fields.length > 3 || !fields.every((field) => /^\d{1,4}$/.test(field))) return undefined
  const order = dateOrder(locale)
  const parts: DatePart[] =
    fields.length === 3
      ? order
      : fields.length === 2
        ? order.filter((part) => part !== 'year')
        : ['day']
  const read: Partial<Record<DatePart, string>> = Object.fromEntries(
    parts.map((part, index) => [part, fields[index]]),
  )
  const year =
    read.year === undefined
      ? today.getFullYear()
      : read.year.length === 2
        ? 2000 + Number(read.year)
        : read.year.length === 4
          ? Number(read.year)
          : NaN
  const month = read.month === undefined ? today.getMonth() + 1 : Number(read.month)
  return validDate(year, month, Number(read.day))
}

/** A date in the locale's digits, for editing: "03.11.2026" in de-AT, which parseDateText reads. */
export function dateText(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parseDate(value))
}

/**
 * Reads a typed time on the 24-hour clock, the minutes 00 when left out: "8" is 08:00; "8:30",
 * "8.30" and "830" are 08:30; "1430" is 14:30. Returns "HH:mm", or undefined for no time.
 */
export function parseTimeText(text: string): string | undefined {
  const match = /^(\d{1,2})(?:[:.]?(\d\d))?$/.exec(text.trim())
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = Number(match[2] ?? 0)
  return hours < 24 && minutes < 60 ? `${pad(hours)}:${pad(minutes)}` : undefined
}

/** What a clock in an IANA time zone, such as "Europe/London", shows at an instant. */
function wallClock(instant: number, timeZone: string): { date: string; clock: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    clock: `${parts.hour}:${parts.minute}`,
  }
}

/** How far ahead of UTC the zone's clocks are at an instant, in milliseconds. */
function offsetAt(instant: number, timeZone: string): number {
  const minute = instant - (((instant % 60_000) + 60_000) % 60_000)
  const { date, clock } = wallClock(minute, timeZone)
  return Date.parse(`${date}T${clock}:00Z`) - minute
}

/**
 * The instant a zone's clocks show a date ("YYYY-MM-DD") and a time ("HH:mm") at. Where they show
 * it twice, as they go back, it is the first time; where they skip it, as they go forward, there
 * is none.
 */
function zonedInstant(date: string, clock: string, timeZone: string): number | undefined {
  const asUtc = Date.parse(`${date}T${clock}:00Z`)
  const day = 86_400_000
  // The offsets before and after a change of the clocks near it: one of them is in force.
  const offsets = new Set([offsetAt(asUtc - day, timeZone), offsetAt(asUtc + day, timeZone)])
  const shown = [...offsets]
    .map((offset) => asUtc - offset)
    .filter((instant) => {
      const at = wallClock(instant, timeZone)
      return at.date === date && at.clock === clock
    })
  return shown.length > 0 ? Math.min(...shown) : undefined
}

/**
 * Reads a typed date and time a space apart, each as parseDateText and parseTimeText do: "3.11 8"
 * is 08:00 on 3 November. Without a time, it is the start of the day. It is the time the clocks
 * of timeZone show, an IANA time zone such as "Europe/London", and the browser's own without one;
 * what is left out of the date is filled in from today there. Returns an ISO string, or undefined,
 * as for a time the clocks skip as they go forward. A time they show twice as they go back is the
 * first.
 */
export function parseDateTimeText(
  text: string,
  locale: string,
  today = new Date(),
  timeZone?: string,
): string | undefined {
  const [day = '', time = '0', ...rest] = text.trim().split(/[\s,]+/)
  const date = parseDateText(
    day,
    locale,
    timeZone ? parseDate(wallClock(today.getTime(), timeZone).date) : today,
  )
  const clock = parseTimeText(time)
  if (rest.length > 0 || !date || !clock) return undefined
  // Without a time zone, the text reads as local time.
  if (!timeZone) return new Date(`${date}T${clock}`).toISOString()
  const instant = zonedInstant(date, clock, timeZone)
  return instant === undefined ? undefined : new Date(instant).toISOString()
}

/**
 * A date-time in the locale's digits, for editing: "03.11.2026 08:30" in de-AT, as the clocks of
 * timeZone show it, and the browser's own without one.
 */
export function dateTimeText(iso: string, locale: string, timeZone?: string): string {
  if (timeZone) {
    const { date, clock } = wallClock(Date.parse(iso), timeZone)
    return `${dateText(date, locale)} ${clock}`
  }
  const date = new Date(iso)
  return `${dateText(toDateString(date), locale)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * Reads typed text as the locale writes numbers: "1.240,50" in de-AT, "1,240.50" in en-US. A
 * lone point or comma is the decimal separator unless it groups thousands, as in "24.000" in
 * de-AT, so "12.5" and "12,5" both work. Text mixing the conventions, such as "1,234.50" in
 * de-AT, is no number. Returns the API's form ("1240.50") or undefined.
 */
export function parseDecimal(text: string, locale: string): string | undefined {
  const decimal = decimalSeparator(locale)
  const group = decimal === ',' ? '.' : ','
  // Spaces and apostrophes group digits in some locales: "1 240,50", "1'240.50".
  const typed = text.trim().replace(/[\s'’]/g, '')
  const grouped = new RegExp(`^-?\\d{1,3}(\\${group}\\d{3})+$`)
  const at = typed.indexOf(decimal)
  let normalized: string
  if (at >= 0) {
    // Groups of three, and only before the decimal separator.
    const whole = typed.slice(0, at)
    if (whole.includes(group) && !grouped.test(whole)) return undefined
    normalized = `${whole.split(group).join('')}.${typed.slice(at + 1)}`
  } else if (grouped.test(typed)) {
    normalized = typed.split(group).join('')
  } else {
    normalized = typed.replace(group, '.')
  }
  return /^-?\d+(\.\d+)?$/.test(normalized) ? normalized : undefined
}

/** The locale's decimal separator, so editing shows "12,50" where the display does. */
export function decimalSeparator(locale: string): string {
  const parts = new Intl.NumberFormat(locale).formatToParts(1.5)
  return parts.find((part) => part.type === 'decimal')?.value ?? '.'
}

export function parseInteger(text: string): number | undefined {
  const normalized = text.trim().replace(/\s/g, '')
  return /^-?\d+$/.test(normalized) ? Number(normalized) : undefined
}

/** Without a well-formed currency code, such as one not picked yet, the amount shows alone. */
export function formatCurrency(amount: string, currency: string, locale: string): string {
  if (!/^[A-Za-z]{3}$/.test(currency)) return formatDecimal(amount, 2, locale)
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(Number(amount))
}

export function formatDecimal(value: string, fractionDigits: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(Number(value))
}

export function formatInteger(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)
}

/** A number with the digits it has, such as 1,234.5 in en. */
export function formatNumber(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value)
}

export function formatDate(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(parseDate(value))
}

// Times show on the 24-hour clock in every locale, as they are typed.

export function formatTime(value: string, locale: string): string {
  const [hours, minutes] = value.split(':').map(Number)
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short', hourCycle: 'h23' }).format(
    new Date(2000, 0, 1, hours, minutes),
  )
}

/**
 * As the clocks of timeZone show it, with the zone's name for the time of year, such as BST, so
 * an hour the clocks show twice reads as which it is. The browser's own time without one.
 */
export function formatDateTime(value: string, locale: string, timeZone?: string): string {
  if (!timeZone)
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hourCycle: 'h23',
    }).format(new Date(value))
  // dateStyle and timeStyle take no timeZoneName, so the parts are named.
  return (
    new Intl.DateTimeFormat(locale, {
      timeZone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'short',
    })
      .formatToParts(new Date(value))
      // Many locales name a zone with no offset from GMT, such as London's in winter, "GMT+0" or
      // "UTC+0", where it has the name GMT.
      .map(({ type, value: part }) =>
        type === 'timeZoneName' && /^(GMT|UTC)[+\u2212-]0$/.test(part) ? 'GMT' : part,
      )
      .join('')
  )
}
