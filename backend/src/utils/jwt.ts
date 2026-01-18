// import jsonwebtoken
import jwt from 'jsonwebtoken';
import 'dotenv/config';

function generateToken(id: number): string {
  return jwt.sign({ id }, String(process.env.JWT_SECRET), {
    expiresIn: '30m',
  });
}

function verifyToken(token: string): any {
  try {
    return jwt.verify(token, String(process.env.JWT_SECRET));
  } catch (e) {
    return null;
  }
}

export { generateToken, verifyToken };
