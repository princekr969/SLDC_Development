import { DateTime } from 'luxon';

function dayStart(start: DateTime): DateTime {
    return start.set({ hour: 0, minute: 0, second: 0, millisecond: 0 });
}

function dayEnd(end: DateTime): DateTime {
    return end.set({ hour: 23, minute: 59, second: 59, millisecond: 0 });
}

export { dayStart, dayEnd };