import { DomainError } from "../errors/domain-error.js";

export type ReservationStatus = "active" | "cancelled";

export interface Reservation {
  readonly id: string;
  readonly roomId: string;
  readonly requesterName: string;
  readonly requesterEmail: string;
  readonly date: string;
  readonly startMinute: number;
  readonly durationMinutes: number;
  readonly status: ReservationStatus;
}

export type ReservationInput = Omit<Reservation, "status">;

export function createReservation(
  input: ReservationInput,
): Reservation {
  if (!input.id.trim() || !input.roomId.trim()) {
    throw new DomainError(
      "La reserva y la sala deben tener identificadores.",
    );
  }

  if (!input.requesterName.trim()) {
    throw new DomainError(
      "El nombre del solicitante es obligatorio.",
    );
  }

  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      input.requesterEmail.trim(),
    )
  ) {
    throw new DomainError(
      "El correo electrónico del solicitante no es válido.",
    );
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    throw new DomainError(
      "La fecha debe tener el formato YYYY-MM-DD.",
    );
  }

  const [year, month, day] = input.date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  if (
    year < 100 ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() + 1 !== month ||
    parsed.getUTCDate() !== day
  ) {
    throw new DomainError("La fecha indicada no es válida.");
  }

  return {
    ...input,
    id: input.id.trim(),
    roomId: input.roomId.trim(),
    requesterName: input.requesterName.trim(),
    requesterEmail: input.requesterEmail.trim(),
    status: "active",
  };
}

export function cancelReservation(
  reservation: Reservation,
): Reservation {
  if (reservation.status === "cancelled") {
    throw new DomainError("La reserva ya está cancelada.");
  }

  return {
    ...reservation,
    status: "cancelled",
  };
}