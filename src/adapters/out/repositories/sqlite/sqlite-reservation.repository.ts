import type { DatabaseSync } from "node:sqlite";
import type {
  Reservation,
  ReservationStatus,
} from "../../../../core/domain/entities/reservation.js";
import type { ReservationRepository } from "../../../../core/ports/out/reservation.repository.js";

interface ReservationRow {
  id: string;
  room_id: string;
  requester_name: string;
  requester_email: string;
  date: string;
  start_minute: number;
  duration_minutes: number;
  status: ReservationStatus;
}

function toReservation(row: ReservationRow): Reservation {
  return {
    id: row.id,
    roomId: row.room_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    date: row.date,
    startMinute: row.start_minute,
    durationMinutes: row.duration_minutes,
    status: row.status,
  };
}

export class SQLiteReservationRepository implements ReservationRepository {
  constructor(private readonly db: DatabaseSync) {}

  async save(reservation: Reservation): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO reservations (
          id, room_id, requester_name, requester_email,
          date, start_minute, duration_minutes, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          status = excluded.status`,
      )
      .run(
        reservation.id,
        reservation.roomId,
        reservation.requesterName,
        reservation.requesterEmail,
        reservation.date,
        reservation.startMinute,
        reservation.durationMinutes,
        reservation.status,
      );
  }

  async findById(id: string): Promise<Reservation | null> {
    const row = this.db.prepare("SELECT * FROM reservations WHERE id = ?").get(id) as unknown as
      ReservationRow | undefined;

    return row ? toReservation(row) : null;
  }

  async findActiveByRoomAndDate(roomId: string, date: string): Promise<Reservation[]> {
    const rows = this.db
      .prepare(
        `SELECT * FROM reservations
         WHERE room_id = ? AND date = ? AND status = 'active'
         ORDER BY start_minute`,
      )
      .all(roomId, date) as unknown as ReservationRow[];

    return rows.map(toReservation);
  }

  async createWithValidation(
    reservation: Reservation,
    validate: (existing: readonly Reservation[]) => void,
  ): Promise<void> {
    this.db.exec("BEGIN IMMEDIATE");

    try {
      const rows = this.db
        .prepare(
          `SELECT * FROM reservations
           WHERE room_id = ? AND date = ?
           AND status = 'active'`,
        )
        .all(reservation.roomId, reservation.date) as unknown as ReservationRow[];

      validate(rows.map(toReservation));

      await this.save(reservation);

      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
}
