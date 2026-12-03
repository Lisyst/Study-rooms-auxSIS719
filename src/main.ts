import { loadConfig } from "./config/app-config.js";
import { createApplication } from "./config/composition-root.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const app = await createApplication(config);

  try {
    console.log("\n======================================");
    console.log(" CONFIGURACIÓN DEL SISTEMA");
    console.log("======================================");
    console.log(`Repositorio: ${config.repositoryType}`);
    console.log(`Notificador: ${config.notifierType}`);
    console.log(`Reloj: ${config.clockType}`);

    console.log("\nSalas disponibles:");

    const rooms = await app.rooms.findAll();

    for (const room of rooms) {
      console.log(`- ${room.name} | ID: ${room.id} | Capacidad: ${room.capacity}`);
    }

    await app.cli.start();
  } finally {
    app.close();
  }
}

main().catch((error: unknown) => {
  console.error("Error al iniciar o ejecutar el sistema:", error);
  process.exitCode = 1;
});
