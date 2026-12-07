import { Router } from 'express';
import { healthRouter } from './healthRoutes.js';
import { authRouter } from './authRoutes.js';
import { athleteRouter } from './athleteRoutes.js';
import { modalidadeRouter } from './modalidadeRoutes.js';
import { userRouter } from './userRoutes.js';
import { matchRouter } from './matchRoutes.js';
import { verificationRouter } from './verificationRoutes.js';
import { opportunityRouter } from './opportunityRoutes.js';
import { postRouter } from './postRoutes.js';
import { chatRouter } from './chatRoutes.js';
import { notificationRouter } from './notificationRoutes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/athletes', athleteRouter);
apiRouter.use('/modalidades', modalidadeRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/matches', matchRouter);
apiRouter.use('/verifications', verificationRouter);
apiRouter.use('/opportunities', opportunityRouter);
apiRouter.use('/posts', postRouter);
apiRouter.use('/chat', chatRouter);
apiRouter.use('/notifications', notificationRouter);
