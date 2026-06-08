import type { Request, Response, NextFunction } from 'express';
import expressAsyncHandler from 'express-async-handler';
import { verifyToken } from '../utils/jwt';
import { admin, user } from '../db/schema';
import { db } from '../db/db';
import { eq } from 'drizzle-orm';

const jwtStrategy = expressAsyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const token = req.cookies.token;
    const decoded = verifyToken(token || '');

    // @ts-ignore
    req.user = {};

    if (!decoded) {
      req.isAuthenticated = false;
    } else {
      req.isAuthenticated = true;
      req.user.id = decoded.id;
      req.user.zone = (
        await db.select().from(user).where(eq(user.id, decoded.id))
      )[0].zone_id!;
      req.user.sldcAdmin =
        (await db.select().from(admin).where(eq(admin.id, decoded.id))).length >
        0
          ? true
          : false;
    }

    next();
  },
);

const protectedRoute = (req: Request, res: Response, next: NextFunction) => {
  if (!req.isAuthenticated) {
    res.status(401).send({
      message: 'unauthenticated',
    });

    return;
  }

  next();
};

const sldcAdminRoute = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user.sldcAdmin) {
    res.status(403).send({
      message: 'unauthorized',
    });

    return;
  }

  next();
};

export { jwtStrategy, protectedRoute, sldcAdminRoute };
