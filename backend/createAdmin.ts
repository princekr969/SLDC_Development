import { db } from './src/db/db';
import { admin, user } from './src/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

const createAdmin = async (email: string, password: string) => {
  const hash = await bcrypt.hash(password, 10);

  await db.insert(user).values({
    email: email,
    password: hash,
    first_name: 'admin',
  });

  const q = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email));

  const adminId = q[0].id;

  await db.insert(admin).values({
    id: adminId,
  });
};

createAdmin('admin@sldc.com', 'admin')
  .then(() => process.exit(0))
  .catch((e) => console.log(e));
