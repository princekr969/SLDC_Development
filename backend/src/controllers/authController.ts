import asyncHandler from 'express-async-handler';
import { db } from '../db/db';
import { user } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { generateToken, verifyToken as verifyJWTToken } from '../utils/jwt';
import { Request, Response } from 'express';
import { updateLastLogin } from '../utils/user';
import { checkAdmin } from '../utils/admin';
import { verifyCaptcha } from '../utils/captcha';

const login = asyncHandler(async (req: Request, res: Response) => {
  const email: string = req.body.email;
  const password: string = req.body.password;
  const captchaToken: string = req.body.captchaToken;

  // const captcha = await verifyCaptcha(captchaToken);

  // if (!captcha.success) {
  //   res.status(400);
  //   res.send({
  //     error: 'captcha verification failed',
  //   });

  //   return;
  // }

  const q = await db.select().from(user).where(eq(user.email, email));

  if (q.length === 0) {
    res.status(404);
    res.send('User not found');
    return;
  }

  if (!(await bcrypt.compare(password, q[0].password))) {
    res.status(401);
    res.send('Invalid password');
    return;
  }

  await updateLastLogin(q[0].id);
  res.cookie('token', generateToken(q[0].id));

  const isAdmin = await checkAdmin(q[0].id);

  res.send(
    JSON.stringify({
      admin: isAdmin,
      zone_id: isAdmin ? -1 : q[0].zone_id || -2,
    }),
  );
});

const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.split('=')[1] || '';
  const decoded = verifyJWTToken(token);

  if (decoded === null) {
    res.status(401);
    res.send('Invalid token');
    return;
  }

  res.cookie('token', generateToken(decoded.id));
  res.send('ok');
});

const verifyToken = asyncHandler(async (req: Request, res: Response) => {
  const token = req.headers.authorization?.split('=')[1] || '';
  const decoded = verifyJWTToken(token);

  if (decoded === null) {
    res.status(401);
    res.send('Invalid token');
    return;
  }

  const q = await db
    .select({ email: user.email, zone_id: user.zone_id })
    .from(user)
    .where(eq(user.id, decoded.id));

  const isAdmin = await checkAdmin(decoded.id);

  res.send(
    JSON.stringify({
      email: q[0].email,
      isAdmin: isAdmin,
      zone_id: isAdmin ? -1 : q[0].zone_id || -2,
    }),
  );
});

const logout = asyncHandler(async (req: Request, res: Response) => {
  res.clearCookie('token');
  res.send('ok');
});

export { login, refreshToken, verifyToken, logout };
