const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { env, validateEnv } = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');

/**
 * One-command idempotent seed script.
 * Creates or updates the 3 demo users required by INT-03.
 * Uses dummy non-personal data only.
 */
const DEMO_USERS = [
  {
    name: 'Astha Geda',
    email: 'astha@demo.local',
    password: 'password123',
  },
  {
    name: 'Ayushi Geda',
    email: 'ayu@demo.local',
    password: 'password123',
  },
  {
    name: 'Utkarsh Shukla',
    email: 'uttu@demo.local',
    password: 'password123',
  },
];

async function seed() {
  validateEnv({ requireJwt: false });
  await connectDB(env.mongoUri);

  console.log('Seeding 3 demo users...');

  const keepEmails = DEMO_USERS.map((u) => u.email.toLowerCase());
  await User.deleteMany({ email: { $nin: keepEmails } });

  for (const demo of DEMO_USERS) {
    const email = demo.email.toLowerCase();
    const passwordHash = await bcrypt.hash(demo.password, 10);
    await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: demo.name,
          email,
          passwordHash,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    );
    console.log(`  ✔ ${demo.name} <${email}>`);
  }

  console.log('\nSeed completed successfully!');
  console.log('Demo password for all 3 accounts: password123');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
