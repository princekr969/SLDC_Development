import asyncHandler from 'express-async-handler';
import { Request, Response } from 'express';
import { db } from '../db/db';
import { admin, user, zone } from '../db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { checkExistingUser, insertUser } from '../utils/user';

const getAllUsers = asyncHandler(async (req: Request, res: Response) => {
  try {
    const users = await db.select().from(user);
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const createUser = asyncHandler(async (req: Request, res: Response) => {
  const email: string = req.body.email || '';
  const password: string = req.body.password || '';
  const firstName: string = req.body.first_name || '';
  const lastName: string = req.body.last_name || '';
  let zoneId: string = req.body.zone_id || '';
  const isStaff: boolean = req.body.is_staff || false;
  const isSupervisor: boolean = req.body.is_supervisor || false;
  const isAdmin: boolean = req.body.is_admin || false;

  if (
    email.length === 0 ||
    password.length === 0 ||
    firstName.length === 0 ||
    zoneId.length === 0
  ) {
    res.status(400);
    res.send('Invalid form values');
    return;
  }

  if (
    typeof isStaff !== 'boolean' ||
    typeof isSupervisor !== 'boolean' ||
    typeof isAdmin !== 'boolean'
  ) {
    res.status(400);
    res.send('Invalid roles');
    return;
  }

  if (await checkExistingUser(email)) {
    res.status(400);
    res.send('User already exists');
    return;
  }

  if (
    (
      await db
        .select()
        .from(zone)
        .where(eq(zone.id, parseInt(zoneId)))
    ).length !== 1 &&
    !isAdmin
  ) {
    res.status(400);
    res.send('Zone not found');
    return;
  }

  const hash: string = await bcrypt.hash(password, 10);

  await insertUser(
    email,
    hash,
    firstName,
    lastName,
    parseInt(zoneId),
    isStaff,
    isSupervisor,
  );

  await db.insert(admin).values({
    id: (
      await db.select({ id: user.id }).from(user).where(eq(user.email, email))
    )[0].id,
  });

  res.send('ok');
});

const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const email = req.body.email || '';

  if (email.length === 0) {
    res.status(400);
    res.send('Invalid email');
    return;
  }

  if (!(await checkExistingUser(email))) {
    res.status(400);
    res.send('User does not exist');
    return;
  }

  await db.delete(user).where(eq(user.email, email));

  res.send('ok');
});

const editUser = asyncHandler(async (req: Request, res: Response) => {
  const userId: number = Number(req.params.id);
  const isStaff = req.body.is_staff;
  const isSupervisor = req.body.is_supervisor;
  const isActive = req.body.is_active;

  if (!userId) {
    res.status(400).send('User ID is missing');
    return;
  }

  const existingUser = await db.select().from(user).where(eq(user.id, userId));

  if (existingUser.length !== 1) {
    res.status(404).send('User not found');
    return;
  }

  await db
    .update(user)
    .set({
      is_staff: isStaff,
      is_supervisor: isSupervisor,
      is_active: isActive,
    })
    .where(eq(user.id, userId));

  res.status(200).send('User updated successfully');
});

const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const userId = Number(req.body.user_id);
  const password = req.body.password;

  const existingUser = await db.select().from(user).where(eq(user.id, userId));

  if (existingUser.length !== 1) {
    res.status(404).send('User not found');
    return;
  }

  const hash: string = await bcrypt.hash(password, 10);

  await db.update(user).set({ password: hash }).where(eq(user.id, userId));

  res.status(200).send('Password updated successfully');
});

export { createUser, deleteUser, editUser, getAllUsers, changePassword };
