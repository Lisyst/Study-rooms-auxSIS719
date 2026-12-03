import type { Room } from "../../domain/entities/room.js";

export interface RoomRepository {
  save(room: Room): Promise<void>;

  findById(id: string): Promise<Room | null>;

  findByName(name: string): Promise<Room | null>;

  findAll(): Promise<Room[]>;
}
