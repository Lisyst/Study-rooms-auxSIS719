import type { Reservation } from "../../domain/entities/reservation.js";

export interface CreateReservationCommand {
  roomId: string;
  requesterName: string;
  requesterEmail: string;
  date: string;
  startMinute: number;
  durationMinutes: number;
}

export interface CreateReservationUseCase {
  execute(command: CreateReservationCommand): Promise<Reservation>;
}
