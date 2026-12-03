import { createReservation, type Reservation } from "../domain/entities/reservation.js";
import { DomainError } from "../domain/errors/domain-error.js";
import {
  validateDuration,
  validateBusinessHours,
  validateNoOverlap,
} from "../domain/rules/reservation-rules.js";
import type {
  CreateReservationCommand,
  CreateReservationUseCase,
} from "../ports/in/create-reservation.use-case.js";
import type { RoomRepository } from "../ports/out/room.repository.js";
import type { ReservationRepository } from "../ports/out/reservation.repository.js";
import type { Notifier } from "../ports/out/notifier.js";
import type { Clock } from "../ports/out/clock.js";
import type { IdGenerator } from "../ports/out/id-generator.js";

export class CreateReservationService implements CreateReservationUseCase {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly reservations: ReservationRepository,
    private readonly notifier: Notifier,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: CreateReservationCommand): Promise<Reservation> {
    validateDuration(command.durationMinutes);
    validateBusinessHours(command.startMinute, command.durationMinutes);

    const reservation = createReservation({
      ...command,
      id: this.ids.generate(),
    });

    const now = this.clock.now();

    if (
      reservation.date < now.date ||
      (reservation.date === now.date && reservation.startMinute < now.minuteOfDay)
    ) {
      throw new DomainError("No se puede reservar una sala en el pasado.");
    }

    const room = await this.rooms.findById(reservation.roomId);

    if (!room) {
      throw new DomainError("La sala solicitada no existe.");
    }

    await this.reservations.createWithValidation(reservation, (existing) =>
      validateNoOverlap(reservation, existing),
    );

    await this.notifier.notify({
      recipientName: reservation.requesterName,
      recipientEmail: reservation.requesterEmail,
      message:
        `Reserva confirmada en ${room.name} para el ` +
        `${reservation.date}, inicio ${formatMinute(reservation.startMinute)}, ` +
        `duración ${reservation.durationMinutes} minutos.`,
    });

    return reservation;
  }
}

function formatMinute(minute: number): string {
  const hours = Math.floor(minute / 60);
  const minutes = minute % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
