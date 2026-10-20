/**
 * MediGuide AI — Admin Account Seeder
 *
 * Creates or updates an administrative user account in MongoDB Atlas.
 *
 * Usage:
 *   node src/scripts/seedAdmin.js
 *   node src/scripts/seedAdmin.js <email> <password> <displayName>
 */

import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const hasCustomEmail = Boolean(process.argv[2]);
const adminEmail = (process.argv[2] || process.env.DEFAULT_ADMIN_EMAIL || 'admin@mediguide.ai').toLowerCase().trim();
const customPassword = process.argv[3];
const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'Admin@12345';
const adminDisplayName = process.argv[4] || 'MediGuide Admin';

async function seedAdmin() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  console.log(`📡 Connecting to MongoDB Atlas...`);
  await mongoose.connect(uri);
  console.log(`✅ Connected to database.`);

  const usersCollection = mongoose.connection.collection('users');
  const existing = await usersCollection.findOne({ email: adminEmail });

  let effectivePassword = customPassword || defaultPassword;

  if (existing) {
    const updateFields = {
      role: 'admin',
      updatedAt: new Date(),
    };

    if (customPassword) {
      const salt = await bcrypt.genSalt(12);
      updateFields.passwordHash = await bcrypt.hash(customPassword, salt);
      console.log(`ℹ️  User "${adminEmail}" password has been updated.`);
    } else if (!hasCustomEmail) {
      // Default admin account update
      const salt = await bcrypt.genSalt(12);
      updateFields.passwordHash = await bcrypt.hash(defaultPassword, salt);
    } else {
      console.log(`ℹ️  Preserving existing password for "${adminEmail}".`);
      effectivePassword = '[Unchanged — Use your existing account password]';
    }

    if (process.argv[4]) {
      updateFields.displayName = adminDisplayName;
    }

    await usersCollection.updateOne({ _id: existing._id }, { $set: updateFields });
    console.log(`🎉 User "${adminEmail}" is now configured with role "admin"!`);
  } else {
    console.log(`👤 Creating new admin account for "${adminEmail}"...`);
    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(effectivePassword, salt);
    const newAdmin = {
      authProvider: 'local',
      authProviderId: new mongoose.Types.ObjectId().toString(),
      email: adminEmail,
      displayName: adminDisplayName,
      role: 'admin',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await usersCollection.insertOne(newAdmin);
    console.log(`🎉 Admin user created successfully!`);
  }

  console.log('\n=======================================');
  console.log('  MediGuide AI — Admin Login Details');
  console.log('=======================================');
  console.log(`  Email:    ${adminEmail}`);
  console.log(`  Password: ${effectivePassword}`);
  console.log(`  Role:     admin`);
  console.log('=======================================\n');

  await mongoose.disconnect();
  console.log('🔒 Disconnected from database.');
}

seedAdmin().catch((err) => {
  console.error('❌ Failed to seed admin:', err);
  process.exit(1);
});
