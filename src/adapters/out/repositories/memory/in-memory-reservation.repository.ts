import type { Reservation } from "../../../../core/domain/entities/reservation.js";
import type { ReservationRepository } from "../../../../core/ports/out/reservation.repository.js";

export class InMemoryReservationRepository implements ReservationRepository {
  private readonly reservations = new Map<string, Reservation>();

  async save(reservation: Reservation): Promise<void> {
    this.reservations.set(reservation.id, { ...reservation });
  }

  async findById(id: string): Promise<Reservation | null> {
    const reservation = this.reservations.get(id);

    return reservation ? { ...reservation } : null;
  }

  async findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]> {
    return [...this.reservations.values()]
      .filter(
        (reservation) =>
          reservation.roomId === roomId &&
          reservation.date === date &&
          reservation.status === "active",
      )
      .map((reservation) => ({ ...reservation }));
  }

  async createWithValidation(
    reservation: Reservation,
    validate: (existing: readonly Reservation[]) => void,
  ): Promise<void> {
    const existing = await this.findActiveByRoomAndDate(reservation.roomId, reservation.date);

    validate(existing);

    await this.save(reservation);
  }
}
