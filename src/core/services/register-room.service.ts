import { createRoom, type Room } from "../domain/entities/room.js";
import { DomainError } from "../domain/errors/domain-error.js";
import type {
  RegisterRoomCommand,
  RegisterRoomUseCase,
} from "../ports/in/register-room.use-case.js";
import type { RoomRepository } from "../ports/out/room.repository.js";
import type { IdGenerator } from "../ports/out/id-generator.js";

export class RegisterRoomService implements RegisterRoomUseCase {
  constructor(
    private readonly rooms: RoomRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: RegisterRoomCommand): Promise<Room> {
    const name = command.name.trim();

    // Valida los datos sin generar todavía un ID definitivo.
    const room = createRoom(this.ids.generate(), name, command.capacity);

    const existingRooms = await this.rooms.findAll();

    const duplicated = existingRooms.some(
      (existing) => existing.name.toLowerCase() === name.toLowerCase(),
    );

    if (duplicated) {
      throw new DomainError(`Ya existe una sala con el nombre "${name}".`);
    }

    await this.rooms.save(room);

    return room;
  }
}
