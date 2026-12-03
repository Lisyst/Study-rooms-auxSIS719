import type { Reservation } from "../../domain/entities/reservation.js";

export interface CancelReservationCommand {
  reservationId: string;
}

export interface CancelReservationUseCase {
  execute(command: CancelReservationCommand): Promise<Reservation>;
}
