import { UserModel } from '../src/models/user.model';
import { verifyPassword } from '../src/utils/password';

interface DemoAccount {
  name: string;
  phone: string;
  role: 'customer' | 'technician';
}

// Stops if a demo phone number belongs to someone else. An earlier demo account has the same
// role and still has the demo name or the demo password (names can be changed in the app).
export async function checkDemoPhonesAreFree(wanted: DemoAccount[], demoPassword: string) {
  const taken = await UserModel.find({ phone: { $in: wanted.map((p) => p.phone) } }).select(
    '+passwordHash',
  );
  const clashes = [];
  for (const user of taken) {
    const demo = wanted.find((p) => p.phone === user.phone);
    const earlierDemo =
      user.role === demo?.role &&
      (user.name === demo.name || (await verifyPassword(demoPassword, user.passwordHash)));
    if (!earlierDemo) clashes.push(user);
  }
  if (clashes.length > 0) {
    const list = clashes.map((u) => `${u.phone} (${u.name})`).join(', ');
    throw new Error(`These phone numbers already belong to other accounts: ${list}`);
  }
}
