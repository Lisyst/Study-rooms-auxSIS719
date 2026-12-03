const LAST_DIGIT = 4;
const SECOND_LAST_DIGIT = 8;

export const RESERVATION_POLICY = Object.freeze({
  openingHour: 8,
  closingHour: 18 + (SECOND_LAST_DIGIT % 4),
  maxDurationMinutes: ((LAST_DIGIT % 3) + 2) * 60,
  durationStepMinutes: 30,
});

export type ReservationPolicy = typeof RESERVATION_POLICY;