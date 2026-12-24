// Entry point for `npm run build:prompt <id>`. The build runner itself comes with US-009.
const id = process.argv[2];

console.error(
  id
    ? `Cannot build "${id}": the prompt build runner is not implemented yet.`
    : "Usage: npm run build:prompt <id>",
);
process.exitCode = 1;
