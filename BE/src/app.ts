import express, { type Express } from 'express';
import { env } from './config/env.ts';
import routes from './routes/index.ts';
import { errorHandler } from './middlewares/error.middleware.ts';

// Builds the Express app (no listen here, so tests can import it).
const app: Express = express();

app.use(express.json());
app.use(env.apiPrefix, routes);
app.use(errorHandler);

export default app;
