module.exports = {
  forbidden: [
    {
      name: "core-must-not-import-infrastructure",
      severity: "error",
      from: {
        path: "^src/core/",
      },
      to: {
        path: "^src/(adapters|config)/",
      },
    },
    {
      name: "core-must-not-import-frameworks",
      severity: "error",
      from: {
        path: "^src/core/",
      },
      to: {
        dependencyTypes: ["npm"],
      },
    },
    {
      name: "adapters-must-be-independent",
      severity: "error",
      from: {
        path: "^src/adapters/([^/]+/[^/]+)/",
      },
      to: {
        path: "^src/adapters/([^/]+/[^/]+)/",
      },
    },
  ],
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
