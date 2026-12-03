import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

export async function ensureDefaultAdmin() {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = (process.env.ADMIN_NAME || 'Portal Admin').trim();

  if (!adminEmail || !adminPassword) {
    return null;
  }

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      fullName: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
    });
    console.log(`Default admin account ensured for ${adminEmail}`);
  }
  return admin;
}
