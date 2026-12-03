import type { Reservation } from "../../domain/entities/reservation.js";

export interface ReservationRepository {
  save(reservation: Reservation): Promise<void>;

  findById(id: string): Promise<Reservation | null>;

  findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]>;

  createWithValidation(
    reservation: Reservation,
    validate: (existing: readonly Reservation[]) => void,
  ): Promise<void>;
}
