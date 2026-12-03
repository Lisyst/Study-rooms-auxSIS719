const forbidden = [
  {
    name: "core-must-not-import-infrastructure",
    severity: "error",
    comment: "El nucleo no puede importar adaptadores ni configuracion.",
    from: {
      path: "^src/core/",
    },
    to: {
      path: "^src/(adapters|config)/",
    },
  },
  {
    name: "core-must-not-import-node-or-npm",
    severity: "error",
    comment: "El nucleo no debe depender de modulos externos.",
    from: {
      path: "^src/core/",
    },
    to: {
      dependencyTypes: [
        "core",
        "npm",
        "npm-dev",
        "npm-optional",
        "npm-peer",
        "npm-bundled",
        "npm-no-pkg",
        "npm-unknown",
      ],
    },
  },
  {
    name: "adapters-must-not-import-config",
    severity: "error",
    from: {
      path: "^src/adapters/",
    },
    to: {
      path: "^src/config/",
    },
  },
  {
    name: "input-must-not-import-output",
    severity: "error",
    from: {
      path: "^src/adapters/in/",
    },
    to: {
      path: "^src/adapters/out/",
    },
  },
  {
    name: "output-must-not-import-input",
    severity: "error",
    from: {
      path: "^src/adapters/out/",
    },
    to: {
      path: "^src/adapters/in/",
    },
  },
  {
    name: "no-unresolved-imports",
    severity: "error",
    from: {
      path: "^src/",
    },
    to: {
      couldNotResolve: true,
    },
  },
];

// Cada implementacion de salida debe ser independiente.
const outputAdapters = [
  {
    name: "memory-room",
    path: "src/adapters/out/repositories/memory/in-memory-room.repository.ts",
  },
  {
    name: "memory-reservation",
    path: "src/adapters/out/repositories/memory/in-memory-reservation.repository.ts",
  },
  {
    name: "sqlite-room",
    path: "src/adapters/out/repositories/sqlite/sqlite-room.repository.ts",
  },
  {
    name: "sqlite-reservation",
    path: "src/adapters/out/repositories/sqlite/sqlite-reservation.repository.ts",
  },
  {
    name: "fixed-clock",
    path: "src/adapters/out/clocks/fixed-clock.ts",
  },
  {
    name: "system-clock",
    path: "src/adapters/out/clocks/system-clock.ts",
  },
  {
    name: "console-notifier",
    path: "src/adapters/out/notifiers/console-notifier.ts",
  },
  {
    name: "file-notifier",
    path: "src/adapters/out/notifiers/file-notifier.ts",
  },
  {
    name: "sequential-id",
    path: "src/adapters/out/id-generators/sequential-id-generator.ts",
  },
  {
    name: "uuid",
    path: "src/adapters/out/id-generators/uuid-generator.ts",
  },
];

for (const adapter of outputAdapters) {
  forbidden.push({
    name: `independent-${adapter.name}`,
    severity: "error",
    comment: "Un adaptador no debe importar otro adaptador.",
    from: {
      path: `^${adapter.path.replaceAll(".", "\\.")}$`,
    },
    to: {
      path: "^src/adapters/",
    },
  });
}

module.exports = {
  forbidden,
  options: {
    tsConfig: {
      fileName: "tsconfig.json",
    },
    doNotFollow: {
      path: "node_modules",
    },
    exclude: "node_modules|dist|coverage",
  },
};
