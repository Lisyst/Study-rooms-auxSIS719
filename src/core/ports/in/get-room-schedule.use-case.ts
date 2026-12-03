import type { Reservation } from "../../domain/entities/reservation.js";

export interface GetRoomScheduleQuery {
  roomId: string;
  date: string;
}

export interface GetRoomScheduleUseCase {
  execute(query: GetRoomScheduleQuery): Promise<Reservation[]>;
}
