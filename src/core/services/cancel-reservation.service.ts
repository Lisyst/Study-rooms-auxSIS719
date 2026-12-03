import { cancelReservation, type Reservation } from "../domain/entities/reservation.js";
import { DomainError } from "../domain/errors/domain-error.js";
import type {
  CancelReservationCommand,
  CancelReservationUseCase,
} from "../ports/in/cancel-reservation.use-case.js";
import type { ReservationRepository } from "../ports/out/reservation.repository.js";
import type { Notifier } from "../ports/out/notifier.js";

export class CancelReservationService implements CancelReservationUseCase {
  constructor(
    private readonly reservations: ReservationRepository,
    private readonly notifier: Notifier,
  ) {}

  async execute(command: CancelReservationCommand): Promise<Reservation> {
    const reservation = await this.reservations.findById(command.reservationId);

    if (!reservation) {
      throw new DomainError("La reserva solicitada no existe.");
    }

    const cancelled = cancelReservation(reservation);

    await this.reservations.save(cancelled);

    await this.notifier.notify({
      recipientName: cancelled.requesterName,
      recipientEmail: cancelled.requesterEmail,
      message:
        `La reserva ${cancelled.id} del día ` + `${cancelled.date} fue cancelada correctamente.`,
    });

    return cancelled;
  }
}
