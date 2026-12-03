import type { Room } from "../../domain/entities/room.js";

export interface RegisterRoomCommand {
  name: string;
  capacity: number;
}

export interface RegisterRoomUseCase {
  execute(command: RegisterRoomCommand): Promise<Room>;
}
