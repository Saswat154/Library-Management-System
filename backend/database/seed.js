const bcrypt = require('bcrypt');
const pool = require('../config/db');
require('dotenv').config();

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const adminEmail = process.env.ADMIN_SEED_EMAIL || 'admin@library.local';
    const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'Admin@12345';
    const hashedAdminPassword = await bcrypt.hash(adminPassword, 12);

    const [existingAdmins] = await conn.query('SELECT id FROM users WHERE email = ?', [adminEmail]);
    if (existingAdmins.length === 0) {
      await conn.query(
        'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
        ['Library Administrator', adminEmail, hashedAdminPassword, 'admin', 'active']
      );
      console.log(`Seeded admin account: ${adminEmail}`);
    } else {
      console.log(`Admin account already exists: ${adminEmail}`);
    }

    const sampleStudents = [
      {
        name: 'Aarav Sharma',
        email: 'aarav.sharma@student.local',
        password: 'Student@123',
        student_code: 'STU2026001',
        phone: '9876543210',
        department: 'Computer Science',
        course: 'B.Tech CSE',
        academic_year: '3rd Year',
        address: 'Bengaluru, Karnataka'
      },
      {
        name: 'Priya Nair',
        email: 'priya.nair@student.local',
        password: 'Student@123',
        student_code: 'STU2026002',
        phone: '9876543211',
        department: 'Data Science',
        course: 'M.Sc Data Science',
        academic_year: '1st Year',
        address: 'Kochi, Kerala'
      }
    ];

    for (const s of sampleStudents) {
      const [existing] = await conn.query('SELECT id FROM users WHERE email = ?', [s.email]);
      if (existing.length === 0) {
        const hashed = await bcrypt.hash(s.password, 12);
        const [userRes] = await conn.query(
          'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, ?)',
          [s.name, s.email, hashed, 'student', 'active']
        );
        await conn.query(
          'INSERT INTO students (user_id, student_code, phone, department, course, academic_year, address) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [userRes.insertId, s.student_code, s.phone, s.department, s.course, s.academic_year, s.address]
        );
        console.log(`Seeded student account: ${s.email}`);
      }
    }

    await conn.commit();
    console.log('Database seeding completed successfully.');
  } catch (err) {
    await conn.rollback();
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed();
