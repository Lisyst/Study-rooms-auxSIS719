import type { RegisterRoomUseCase } from "../../../core/ports/in/register-room.use-case.js";
import type { CreateReservationUseCase } from "../../../core/ports/in/create-reservation.use-case.js";
import type { CancelReservationUseCase } from "../../../core/ports/in/cancel-reservation.use-case.js";
import type { GetRoomScheduleUseCase } from "../../../core/ports/in/get-room-schedule.use-case.js";

import { DomainError } from "../../../core/domain/errors/domain-error.js";
import { RESERVATION_POLICY } from "../../../core/domain/rules/reservation-policy.js";
import type { Reservation } from "../../../core/domain/entities/reservation.js";

import type { CliIO } from "./terminal-io.js";

export interface CliUseCases {
  registerRoom: RegisterRoomUseCase;
  createReservation: CreateReservationUseCase;
  cancelReservation: CancelReservationUseCase;
  getRoomSchedule: GetRoomScheduleUseCase;
}

class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

function parsePositiveInteger(value: string): number {
  const normalized = value.trim();

  if (!/^\d+$/.test(normalized)) {
    throw new InputError("Debe ingresar un número entero positivo.");
  }

  const number = Number(normalized);

  if (!Number.isSafeInteger(number) || number <= 0) {
    throw new InputError("Debe ingresar un número entero positivo.");
  }

  return number;
}

function parseTime(value: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());

  if (!match) {
    throw new InputError("La hora debe tener el formato HH:MM.");
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

function formatTime(minute: number): string {
  const hours = Math.floor(minute / 60);
  const minutes = minute % 60;

  return `${String(hours).padStart(2, "0")}:` + `${String(minutes).padStart(2, "0")}`;
}

export class StudyRoomsCLI {
  constructor(
    private readonly useCases: CliUseCases,
    private readonly io: CliIO,
  ) {}

  async start(): Promise<void> {
    try {
      let running = true;

      while (running) {
        this.showMenu();

        const option = (await this.io.question("Seleccione una opción: ")).trim();

        try {
          switch (option) {
            case "1":
              await this.registerRoom();
              break;

            case "2":
              await this.createReservation();
              break;

            case "3":
              await this.cancelReservation();
              break;

            case "4":
              await this.getRoomSchedule();
              break;

            case "0":
              this.io.write("Gracias por utilizar el sistema.");
              running = false;
              break;

            default:
              this.io.write("Opción no válida. Intente nuevamente.");
          }
        } catch (error) {
          if (error instanceof DomainError || error instanceof InputError) {
            this.io.write(`Error: ${error.message}`);
          } else {
            this.io.write("Ocurrió un error inesperado. Revise la configuración o los registros.");
            throw error;
          }
        }
      }
    } finally {
      this.io.close();
    }
  }

  private showMenu(): void {
    const policy = RESERVATION_POLICY;

    this.io.write("\n======================================");
    this.io.write(" STUDY ROOMS - RESERVATION SYSTEM");
    this.io.write("======================================");
    this.io.write("Autor: Sergio Moises Apaza Caballero");
    this.io.write(
      `Horario: ${formatTime(policy.openingHour * 60)} - ` +
        `${formatTime(policy.closingHour * 60)}`,
    );
    this.io.write(`Duración máxima: ${policy.maxDurationMinutes / 60} horas`);
    this.io.write("--------------------------------------");
    this.io.write("1. Registrar sala");
    this.io.write("2. Reservar sala");
    this.io.write("3. Cancelar reserva");
    this.io.write("4. Consultar agenda");
    this.io.write("0. Salir");
    this.io.write("--------------------------------------");
  }

  private async registerRoom(): Promise<void> {
    this.io.write("\n--- REGISTRAR SALA ---");

    const name = (await this.io.question("Nombre de la sala: ")).trim();
    const capacity = parsePositiveInteger(await this.io.question("Capacidad: "));

    const room = await this.useCases.registerRoom.execute({
      name,
      capacity,
    });

    this.io.write("Sala registrada correctamente.");
    this.io.write(`ID: ${room.id}`);
    this.io.write(`Nombre: ${room.name}`);
    this.io.write(`Capacidad: ${room.capacity}`);
  }

  private async createReservation(): Promise<void> {
    this.io.write("\n--- RESERVAR SALA ---");

    const roomId = (await this.io.question("ID de la sala: ")).trim();
    const requesterName = (await this.io.question("Nombre del solicitante: ")).trim();
    const requesterEmail = (await this.io.question("Correo electrónico: ")).trim();
    const date = (await this.io.question("Fecha (YYYY-MM-DD): ")).trim();

    const startMinute = parseTime(await this.io.question("Hora de inicio (HH:MM): "));

    const durationMinutes = parsePositiveInteger(await this.io.question("Duración en minutos: "));

    const reservation = await this.useCases.createReservation.execute({
      roomId,
      requesterName,
      requesterEmail,
      date,
      startMinute,
      durationMinutes,
    });

    this.io.write("Reserva registrada correctamente.");
    this.io.write(`ID de reserva: ${reservation.id}`);
    this.io.write(`Fecha: ${reservation.date}`);
    this.io.write(`Inicio: ${formatTime(reservation.startMinute)}`);
    this.io.write(`Duración: ${reservation.durationMinutes} minutos`);
  }

  private async cancelReservation(): Promise<void> {
    this.io.write("\n--- CANCELAR RESERVA ---");

    const reservationId = (await this.io.question("ID de la reserva: ")).trim();

    const reservation = await this.useCases.cancelReservation.execute({
      reservationId,
    });

    this.io.write("Reserva cancelada correctamente.");
    this.io.write(`ID: ${reservation.id}`);
    this.io.write(`Estado: ${reservation.status}`);
  }

  private async getRoomSchedule(): Promise<void> {
    this.io.write("\n--- CONSULTAR AGENDA ---");

    const roomId = (await this.io.question("ID de la sala: ")).trim();
    const date = (await this.io.question("Fecha (YYYY-MM-DD): ")).trim();

    const reservations = await this.useCases.getRoomSchedule.execute({
      roomId,
      date,
    });

    if (reservations.length === 0) {
      this.io.write("No existen reservas activas para esta fecha.");
      return;
    }

    this.io.write(`Agenda de la sala ${roomId} para ${date}:`);

    for (const reservation of reservations) {
      this.showReservation(reservation);
    }
  }

  private showReservation(reservation: Reservation): void {
    const endMinute = reservation.startMinute + reservation.durationMinutes;

    this.io.write("--------------------------------------");
    this.io.write(`ID: ${reservation.id}`);
    this.io.write(
      `Horario: ${formatTime(reservation.startMinute)} - ` + `${formatTime(endMinute)}`,
    );
    this.io.write(`Solicitante: ${reservation.requesterName}`);
    this.io.write(`Estado: ${reservation.status}`);
  }
}
