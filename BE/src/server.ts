import app from './app.ts';
import { env } from './config/env.ts';

// Entry point: starts the HTTP server.
app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}${env.apiPrefix}`);
});
