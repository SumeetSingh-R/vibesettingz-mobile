import type { BirthValues } from '@/components/birth-form';

/** Birth details as the database row they are saved in. */
export function toRow(values: BirthValues) {
  return {
    name: values.name,
    birth_date: values.date,
    birth_time: values.time,
    time_unknown: values.timeUnknown,
    place_name: values.place.label,
    latitude: values.place.latitude,
    longitude: values.place.longitude,
    timezone: values.place.timezone,
  };
}

/** "12 March 1994, 8:20 AM", or the date with "time not known". */
export function whenBorn(profile: { birth_date: string; birth_time: string | null; time_unknown: boolean }, t: (text: string) => string): string {
  const date = new Date(`${profile.birth_date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  if (profile.time_unknown || !profile.birth_time) return `${date}, ${t('time not known')}`;
  const [h, m] = profile.birth_time.split(':').map(Number);
  return `${date}, ${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** A saved profile as the values the birth form starts from. */
export function toFormValues(row: { name: string; birth_date: string; birth_time: string | null; time_unknown: boolean; place_name: string; latitude: number; longitude: number; timezone: string }) {
  return { name: row.name, date: row.birth_date, time: row.birth_time ? row.birth_time.slice(0, 5) : null, timeUnknown: row.time_unknown, place: { label: row.place_name, latitude: row.latitude, longitude: row.longitude, timezone: row.timezone } };
}
