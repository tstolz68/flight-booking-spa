import { createApp } from './app.js';
import { createPool } from './db/pool.js';
import { createRepository } from './repository.js';

const port = Number(process.env.API_PORT ?? 3001);
const pool = createPool();
const app = createApp({ repository: createRepository(pool) });

const server = app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});

function shutDown() {
  server.close(() => pool.end().finally(() => process.exit(0)));
}
process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
