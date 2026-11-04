import { Injectable } from '@angular/core';

export interface CalendarDateValue {
  dateKey: string;
  timestamp: number;
  timeLabel: string;
}

@Injectable({ providedIn: 'root' })
export class CalendarDateService {
  private readonly timeZone = 'Africa/Cairo';

  private readonly partsFormatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: this.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });

  private readonly timeFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: this.timeZone,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  todayKey(): string {
    return this.getDateKey(Date.now());
  }

  getDateKey(timestamp: number): string {
    const parts = this.getParts(timestamp);

    return [parts.year, this.pad(parts.month), this.pad(parts.day)].join('-');
  }

  parse(value: string | null): CalendarDateValue | null {
    if (!value) return null;

    const match = value.match(
      /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/i,
    );

    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6] ?? '0');

    const testDate = new Date(Date.UTC(year, month - 1, day));

    if (
      testDate.getUTCFullYear() !== year ||
      testDate.getUTCMonth() !== month - 1 ||
      testDate.getUTCDate() !== day ||
      hour > 23 ||
      minute > 59 ||
      second > 59
    ) {
      return null;
    }

    let timestamp: number;

    if (match[7]) {
      // UTC or explicit offset.
      timestamp = Date.parse(value);
    } else {
      // The API date has no offset.
      // Interpret the supplied clock time as Cairo local time.
      const cairoTimestamp = this.fromCairoTime(year, month, day, hour, minute, second);

      if (cairoTimestamp === null) return null;

      timestamp = cairoTimestamp;
    }

    if (!Number.isFinite(timestamp)) return null;

    return {
      dateKey: this.getDateKey(timestamp),
      timestamp,
      timeLabel: this.timeFormatter.format(new Date(timestamp)),
    };
  }

  formatDate(value: string | null): string {
    const parsed = this.parse(value);

    if (!parsed) return 'Date unavailable';

    const [year, month, day] = parsed.dateKey.split('-').map(Number);

    return new Date(Date.UTC(year, month - 1, day, 12)).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  formatTime(value: string | null): string {
    return this.parse(value)?.timeLabel ?? '';
  }

  private fromCairoTime(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
  ): number | null {
    const base = Date.UTC(year, month - 1, day, hour, minute, second);

    // Cairo uses UTC+2 or UTC+3 for the supported dates.
    // Validate both against the IANA timezone database.
    // An ambiguous repeated time uses the earlier occurrence.
    const candidates = [base - 3 * 60 * 60 * 1000, base - 2 * 60 * 60 * 1000];

    for (const candidate of candidates) {
      const parts = this.getParts(candidate);

      if (
        parts.year === year &&
        parts.month === month &&
        parts.day === day &&
        parts.hour === hour &&
        parts.minute === minute &&
        parts.second === second
      ) {
        return candidate;
      }
    }

    // This can happen during the skipped hour at DST start.
    return null;
  }

  private getParts(timestamp: number): {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
  } {
    const formatted = this.partsFormatter.formatToParts(new Date(timestamp));

    const part = (type: string): number =>
      Number(formatted.find((value) => value.type === type)?.value);

    return {
      year: part('year'),
      month: part('month'),
      day: part('day'),
      hour: part('hour'),
      minute: part('minute'),
      second: part('second'),
    };
  }

  private pad(value: number): string {
    return String(value).padStart(2, '0');
  }
}
