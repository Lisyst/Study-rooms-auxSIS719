import type { Reservation } from "../entities/reservation.js";
import { DomainError } from "../errors/domain-error.js";
import { RESERVATION_POLICY } from "./reservation-policy.js";

export function validateDuration(durationMinutes: number): void {
  const { maxDurationMinutes, durationStepMinutes } =
    RESERVATION_POLICY;

  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new DomainError(
      "La duración debe ser un número entero mayor que cero.",
    );
  }

  if (durationMinutes % durationStepMinutes !== 0) {
    throw new DomainError(
      "La duración debe ser múltiplo de 30 minutos.",
    );
  }

  if (durationMinutes > maxDurationMinutes) {
    throw new DomainError(
      `La duración máxima permitida es ${maxDurationMinutes / 60} horas.`,
    );
  }
}

export function validateBusinessHours(
  startMinute: number,
  durationMinutes: number,
): void {
  const { openingHour, closingHour } = RESERVATION_POLICY;

  const openingMinute = openingHour * 60;
  const closingMinute = closingHour * 60;

  if (
    !Number.isInteger(startMinute) ||
    startMinute < openingMinute ||
    startMinute + durationMinutes > closingMinute
  ) {
    throw new DomainError(
      `La reserva debe estar dentro del horario ` +
      `${openingHour}:00–${closingHour}:00.`,
    );
  }
}

export function reservationsOverlap(
  first: Reservation,
  second: Reservation,
): boolean {
  if (
    first.roomId !== second.roomId ||
    first.date !== second.date ||
    first.status !== "active" ||
    second.status !== "active"
  ) {
    return false;
  }

  const firstEnd = first.startMinute + first.durationMinutes;
  const secondEnd = second.startMinute + second.durationMinutes;

  return (
    first.startMinute < secondEnd &&
    second.startMinute < firstEnd
  );
}

export function validateNoOverlap(
  candidate: Reservation,
  existingReservations: readonly Reservation[],
): void {
  const hasOverlap = existingReservations.some((existing) =>
    reservationsOverlap(candidate, existing),
  );

  if (hasOverlap) {
    throw new DomainError(
      "La sala ya tiene una reserva activa en ese horario.",
    );
  }
}