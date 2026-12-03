import type { Room } from "../../../../core/domain/entities/room.js";
import type { RoomRepository } from "../../../../core/ports/out/room.repository.js";

export class InMemoryRoomRepository implements RoomRepository {
  private readonly rooms = new Map<string, Room>();

  async save(room: Room): Promise<void> {
    this.rooms.set(room.id, { ...room });
  }

  async findById(id: string): Promise<Room | null> {
    const room = this.rooms.get(id);

    return room ? { ...room } : null;
  }

  async findByName(name: string): Promise<Room | null> {
    const normalizedName = name.trim().toLowerCase();

    const room = [...this.rooms.values()].find(
      (item) => item.name.toLowerCase() === normalizedName,
    );

    return room ? { ...room } : null;
  }

  async findAll(): Promise<Room[]> {
    return [...this.rooms.values()].map((room) => ({ ...room }));
  }
}