import { DomainError } from "../errors/domain-error.js";

export interface Room {
  readonly id: string;
  readonly name: string;
  readonly capacity: number;
}

export function createRoom(
  id: string,
  name: string,
  capacity: number,
): Room {
  if (!id.trim()) {
    throw new DomainError("El identificador de la sala es obligatorio.");
  }

  if (!name.trim()) {
    throw new DomainError("El nombre de la sala es obligatorio.");
  }

  if (!Number.isInteger(capacity) || capacity <= 0) {
    throw new DomainError(
      "La capacidad de la sala debe ser un entero mayor que cero.",
    );
  }

  return {
    id: id.trim(),
    name: name.trim(),
    capacity,
  };
}