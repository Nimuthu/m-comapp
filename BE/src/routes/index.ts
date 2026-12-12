import { Router, type Request, type Response } from 'express';

// Root API router: mount each module's router here, e.g.
// router.use('/products', productRoutes);
const router: Router = Router();

router.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok' });
});

export default router;
