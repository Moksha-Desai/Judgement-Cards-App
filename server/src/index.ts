import { startServer } from './server.ts';

const port = Number(process.env.PORT) || 8787;
startServer(port);
console.log(`Kachuful server listening on port ${port}`);
