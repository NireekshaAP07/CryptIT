/**
 * Zynex - Admin Seed Script
 * ===========================
 * Creates the first admin user in the database.
 * Run: node seed-admin.js
 *
 * Usage:
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=Admin@1234 node seed-admin.js
 *   or just: node seed-admin.js   (uses defaults below)
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ADMIN_NAME     = process.env.ADMIN_NAME     || 'Zynex Admin';
const ADMIN_EMAIL    = process.env.ADMIN_EMAIL    || 'admin@zynex.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@12345';
const ADMIN_ORG      = process.env.ADMIN_ORG      || 'Zynex Certificate Authority';

async function seed() {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zynex_cert_db');
    console.log('[SEED] Connected to MongoDB');

    // Import User model
    const User = require('./src/models/User');

    const existing = await User.findOne({ email: ADMIN_EMAIL });
    if (existing) {
      console.log(`[SEED] Admin user already exists: ${ADMIN_EMAIL}`);
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        await existing.save();
        console.log('[SEED] Upgraded existing user to admin role.');
      }
      return;
    }

    const admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin',
      organization: ADMIN_ORG
    });

    console.log('\n  ╔══════════════════════════════════════════════╗');
    console.log('  ║   ZYNEX Admin User Created                    ║');
    console.log('  ╠══════════════════════════════════════════════╣');
    console.log(`  ║  Email    : ${ADMIN_EMAIL.padEnd(33)}║`);
    console.log(`  ║  Password : ${ADMIN_PASSWORD.padEnd(33)}║`);
    console.log(`  ║  Role     : admin                             ║`);
    console.log('  ╚══════════════════════════════════════════════╝\n');
    console.log('[SEED] ✅ Admin user created successfully!');

  } catch (err) {
    console.error('[SEED] Error:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
