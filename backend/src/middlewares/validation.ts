import { z, ZodError } from 'zod';
import type { Request, Response, NextFunction } from 'express';

const emailErr = 'Invalid email';
const emptyErr = 'can not be empty';

const loginSchema = z.object({
  email: z.string().trim().email(emailErr),
  password: z.string().trim().min(1, `Password ${emptyErr}`),
  captchaToken: z.string().trim().min(1, `Captcha Token ${emptyErr}`),
});

const validateLogin = (req: Request, res: Response, next: NextFunction) => {
  try {
    req.body = loginSchema.parse(req.body);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).send({
        message: 'Validation error',
        errors: err,
      });
    }

    next(err);
  }
};

export { validateLogin };
