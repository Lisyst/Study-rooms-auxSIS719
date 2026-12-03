import { validateReservationDate, type Reservation } from "../domain/entities/reservation.js";
import { DomainError } from "../domain/errors/domain-error.js";
import type {
  GetRoomScheduleQuery,
  GetRoomScheduleUseCase,
} from "../ports/in/get-room-schedule.use-case.js";
import type { RoomRepository } from "../ports/out/room.repository.js";
import type { ReservationRepository } from "../ports/out/reservation.repository.js";

export class GetRoomScheduleService implements GetRoomScheduleUseCase {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly reservations: ReservationRepository,
  ) {}

  async execute(query: GetRoomScheduleQuery): Promise<Reservation[]> {
    validateReservationDate(query.date);

    const room = await this.rooms.findById(query.roomId);

    if (!room) {
      throw new DomainError("La sala solicitada no existe.");
    }

    const reservations = await this.reservations.findActiveByRoomAndDate(query.roomId, query.date);

    return reservations
      .filter((reservation) => reservation.status === "active")
      .sort((a, b) => a.startMinute - b.startMinute);
  }
}
