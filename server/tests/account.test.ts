import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { UserModel, type UserRole } from '../src/models/user.model';
import { deleteAvatar, uploadAvatar } from '../src/services/avatar-storage';
import { createToken } from '../src/utils/jwt';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { useTestDatabase } from './helpers/test-db';

// stand-in for Cloudinary, so tests never upload real photos
vi.mock('../src/services/avatar-storage', () => ({
  uploadAvatar: vi.fn(
    async (_photo: Buffer, userId: string) =>
      `https://res.cloudinary.com/demo/image/upload/v2/karigor/avatars/${userId}.jpg`,
  ),
  deleteAvatar: vi.fn(async () => undefined),
}));

useTestDatabase();

const PASSWORD = 'secret-pass-1';
// 21 bcrypt checks in a row can pass Vitest's 5 s default when every test file runs at once
const GUESSING_TIMEOUT_MS = 20_000;
const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]);

let app: ReturnType<typeof createApp>;
let passwordHash: string;

async function makeUser(role: UserRole, phone: string, extra: object = {}) {
  passwordHash ??= await hashPassword(PASSWORD);
  const user = await UserModel.create({
    name: `Test ${role}`,
    phone,
    passwordHash,
    role,
    ...extra,
  });
  return { id: user.id as string, token: createToken(user.id, role) };
}

const update = (token: string, body: object) =>
  request(app).patch('/api/v1/users/me').set('Authorization', `Bearer ${token}`).send(body);

const uploadPhoto = (token: string, file = jpg, filename = 'me.jpg', type = 'image/jpeg') =>
  request(app)
    .put('/api/v1/users/me/photo')
    .set('Authorization', `Bearer ${token}`)
    .attach('photo', file, { filename, contentType: type });

const removePhoto = (token: string) =>
  request(app).delete('/api/v1/users/me/photo').set('Authorization', `Bearer ${token}`);

beforeEach(() => {
  app = createApp();
  vi.clearAllMocks();
});

describe('PATCH /users/me', () => {
  it.each<UserRole>(['customer', 'technician', 'admin'])(
    'lets a %s change their name',
    async (role) => {
      const me = await makeUser(role, '01712345678');

      const res = await update(me.token, { name: '  Rahima Begum  ' });

      expect(res.status).toBe(200);
      expect(res.body.data.user).toMatchObject({ name: 'Rahima Begum', role });
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect((await UserModel.findById(me.id))!.name).toBe('Rahima Begum');
    },
  );

  it('changes the phone number when the password is right', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await update(me.token, { phone: '+880 1898-765432', currentPassword: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.data.user.phone).toBe('01898765432');
    // the new number works for logging in
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ phoneOrEmail: '01898765432', password: PASSWORD });
    expect(login.status).toBe(200);
  });

  it('needs the current password for a new phone number', async () => {
    const me = await makeUser('technician', '01712345678');

    const res = await update(me.token, { phone: '01898765432' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PASSWORD_NEEDED');
    expect(res.body.error.details).toEqual([
      { field: 'currentPassword', message: expect.any(String) },
    ]);
    expect((await UserModel.findById(me.id))!.phone).toBe('01712345678');
  });

  it('refuses a wrong password and keeps the old details', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await update(me.token, {
      name: 'New Name',
      phone: '01898765432',
      currentPassword: 'wrong-pass-1',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
    const saved = await UserModel.findById(me.id);
    expect(saved).toMatchObject({ name: 'Test customer', phone: '01712345678' });
  });

  it('does not ask for the password when the phone stays the same', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await update(me.token, { name: 'Same Phone', phone: '017-1234-5678' });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ name: 'Same Phone', phone: '01712345678' });
  });

  it('refuses a phone number that another account uses', async () => {
    const me = await makeUser('customer', '01712345678');
    await makeUser('technician', '01898765432');

    const res = await update(me.token, { phone: '01898765432', currentPassword: PASSWORD });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PHONE_TAKEN');
    expect(res.body.error.details[0].field).toBe('phone');
  });

  it('checks the name and phone like sign-up does', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await update(me.token, { name: 'A', phone: '12345' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { field: string }) => d.field).sort()).toEqual([
      'name',
      'phone',
    ]);
  });

  it('cannot change the role or status', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await update(me.token, { name: 'Sneaky', role: 'admin', status: 'blocked' });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({ role: 'customer', status: 'active' });
  });

  it('needs a login', async () => {
    const res = await request(app).patch('/api/v1/users/me').send({ name: 'Nobody' });
    expect(res.status).toBe(401);
  });

  it(
    'slows down password guessing after 20 wrong tries',
    async () => {
      const me = await makeUser('customer', '01712345678');
      const guess = { phone: '01898765432', currentPassword: 'guess-123' };
      for (let i = 0; i < 20; i++) {
        expect((await update(me.token, guess)).status).toBe(400);
      }

      const res = await update(me.token, guess);

      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    },
    GUESSING_TIMEOUT_MS,
  );
});

describe('PUT /users/me/password', () => {
  const changePassword = (token: string, body: object) =>
    request(app)
      .put('/api/v1/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const savedHash = async (id: string) =>
    (await UserModel.findById(id).select('+passwordHash'))!.passwordHash;

  it.each<UserRole>(['customer', 'technician', 'admin'])(
    'lets a %s change their password',
    async (role) => {
      const me = await makeUser(role, '01712345678');

      const res = await changePassword(me.token, {
        currentPassword: PASSWORD,
        newPassword: 'new-secret-2',
      });

      expect(res.status).toBe(200);
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(await verifyPassword('new-secret-2', await savedHash(me.id))).toBe(true);
      // the old password no longer logs in, the new one does
      const login = (password: string) =>
        request(app).post('/api/v1/auth/login').send({ phoneOrEmail: '01712345678', password });
      expect((await login(PASSWORD)).status).toBe(401);
      expect((await login('new-secret-2')).status).toBe(200);
    },
  );

  it('refuses a wrong current password and keeps the old one', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await changePassword(me.token, {
      currentPassword: 'wrong-pass-1',
      newPassword: 'new-secret-2',
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
    expect(res.body.error.details[0].field).toBe('currentPassword');
    expect(await verifyPassword(PASSWORD, await savedHash(me.id))).toBe(true);
  });

  it('checks the new password like sign-up does', async () => {
    const me = await makeUser('customer', '01712345678');

    const short = await changePassword(me.token, {
      currentPassword: PASSWORD,
      newPassword: 'short',
    });
    const empty = await changePassword(me.token, {});

    expect(short.status).toBe(400);
    expect(short.body.error.details).toEqual([
      { field: 'newPassword', message: 'Password must be at least 8 characters' },
    ]);
    expect(empty.body.error.details.map((d: { field: string }) => d.field).sort()).toEqual([
      'currentPassword',
      'newPassword',
    ]);
  });

  it('asks for a password different from the current one', async () => {
    const me = await makeUser('technician', '01712345678');

    const res = await changePassword(me.token, {
      currentPassword: PASSWORD,
      newPassword: PASSWORD,
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SAME_PASSWORD');
    expect(res.body.error.details[0].field).toBe('newPassword');
  });

  it('needs a login', async () => {
    const res = await request(app)
      .put('/api/v1/users/me/password')
      .send({ currentPassword: PASSWORD, newPassword: 'new-secret-2' });
    expect(res.status).toBe(401);
  });

  it(
    'slows down password guessing after 20 wrong tries',
    async () => {
      const me = await makeUser('customer', '01712345678');
      const guess = { currentPassword: 'guess-123', newPassword: 'new-secret-2' };
      for (let i = 0; i < 20; i++) {
        expect((await changePassword(me.token, guess)).status).toBe(400);
      }

      const res = await changePassword(me.token, guess);

      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    },
    GUESSING_TIMEOUT_MS,
  );
});

describe('PUT /users/me/photo', () => {
  it('saves the photo link on the account', async () => {
    const me = await makeUser('technician', '01712345678');

    const res = await uploadPhoto(me.token);

    expect(res.status).toBe(200);
    expect(uploadAvatar).toHaveBeenCalledWith(expect.any(Buffer), me.id);
    expect(res.body.data.user.photoUrl).toBe(
      `https://res.cloudinary.com/demo/image/upload/v2/karigor/avatars/${me.id}.jpg`,
    );
    expect((await UserModel.findById(me.id))!.photoUrl).toContain(me.id);
  });

  it('refuses a file that is not really a photo', async () => {
    const me = await makeUser('customer', '01712345678');

    const res = await uploadPhoto(me.token, Buffer.from('not an image at all'));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_FILE_TYPE');
    expect(uploadAvatar).not.toHaveBeenCalled();
  });

  it('asks for a photo when none is sent', async () => {
    const me = await makeUser('admin', '01712345678');

    const res = await request(app)
      .put('/api/v1/users/me/photo')
      .set('Authorization', `Bearer ${me.token}`);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('NO_PHOTO');
  });

  it('needs a login', async () => {
    const res = await request(app)
      .put('/api/v1/users/me/photo')
      .attach('photo', jpg, { filename: 'me.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(401);
    expect(uploadAvatar).not.toHaveBeenCalled();
  });
});

describe('DELETE /users/me/photo', () => {
  it('takes the photo off the account and deletes the copy', async () => {
    const me = await makeUser('customer', '01712345678', {
      photoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/karigor/avatars/x.jpg',
    });

    const res = await removePhoto(me.token);

    expect(res.status).toBe(200);
    expect(res.body.data.user.photoUrl).toBeUndefined();
    expect(deleteAvatar).toHaveBeenCalledWith(me.id);
    expect((await UserModel.findById(me.id))!.photoUrl).toBeUndefined();
  });

  it('still removes the photo when deleting the copy fails', async () => {
    vi.mocked(deleteAvatar).mockRejectedValueOnce(new Error('Cloudinary is down'));
    const me = await makeUser('technician', '01712345678', {
      photoUrl: 'https://res.cloudinary.com/demo/image/upload/v1/karigor/avatars/x.jpg',
    });

    const res = await removePhoto(me.token);

    expect(res.status).toBe(200);
    expect((await UserModel.findById(me.id))!.photoUrl).toBeUndefined();
  });

  it('does nothing on Cloudinary when there is no photo', async () => {
    const me = await makeUser('admin', '01712345678');

    const res = await removePhoto(me.token);

    expect(res.status).toBe(200);
    expect(deleteAvatar).not.toHaveBeenCalled();
  });
});
