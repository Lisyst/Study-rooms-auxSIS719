import type { DatabaseSync } from "node:sqlite";
import type { Room } from "../../../../core/domain/entities/room.js";
import type { RoomRepository } from "../../../../core/ports/out/room.repository.js";

interface RoomRow {
  id: string;
  name: string;
  capacity: number;
}

function toRoom(row: RoomRow): Room {
  return {
    id: row.id,
    name: row.name,
    capacity: row.capacity,
  };
}

export class SQLiteRoomRepository implements RoomRepository {
  constructor(private readonly db: DatabaseSync) {}

  async save(room: Room): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO rooms (id, name, capacity)
         VALUES (?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           capacity = excluded.capacity`,
      )
      .run(room.id, room.name, room.capacity);
  }

  async findById(id: string): Promise<Room | null> {
    const row = this.db.prepare("SELECT * FROM rooms WHERE id = ?").get(id) as unknown as
      RoomRow | undefined;

    return row ? toRoom(row) : null;
  }

  async findByName(name: string): Promise<Room | null> {
    const row = this.db
      .prepare("SELECT * FROM rooms WHERE name = ? COLLATE NOCASE")
      .get(name.trim()) as unknown as RoomRow | undefined;

    return row ? toRoom(row) : null;
  }

  async findAll(): Promise<Room[]> {
    const rows = this.db.prepare("SELECT * FROM rooms ORDER BY name").all() as unknown as RoomRow[];

    return rows.map(toRoom);
  }
}
