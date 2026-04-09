const { pool } = require('../config/db');
const bcrypt = require('bcrypt');
require('dotenv').config();

async function bootstrap() {
  console.log('Bootstrapping database...');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Create an Admin
    const adminEmail = 'admin@college.edu';
    const adminPass = await bcrypt.hash('admin123', 12);
    await client.query(
      'INSERT INTO admins (email, password_hash, role) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
      [adminEmail, adminPass, 'admin']
    );
    console.log(`- Created Admin: ${adminEmail} (password: admin123)`);

    // 2. Create some test students for registration testing
    const testStudents = [
      { name: 'Saurabh Chauhan', roll: '2026001', email: 'saurabh@college.edu', rank: 1, stream: 1 },
      { name: 'Student Two', roll: '2026002', email: 'student2@college.edu', rank: 2, stream: 1 },
      { name: 'Student Three', roll: '2026003', email: 'student3@college.edu', rank: 3, stream: 1 },
    ];

    for (const s of testStudents) {
      await client.query(
        'INSERT INTO students (name, roll_number, email, rank, stream_id) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (email) DO NOTHING',
        [s.name, s.roll, s.email, s.rank, s.stream]
      );
    }
    console.log(`- Inserted ${testStudents.length} test students into the rank list.`);

    // 3. Initialize queue state for Stream 1
    await client.query(
      'INSERT INTO queue_state (stream_id, current_rank, phase) VALUES ($1, $2, $3) ON CONFLICT (stream_id) DO NOTHING',
      [1, 0, 'waiting']
    );
    console.log('- Initialized Queue Stream 1');

    await client.query('COMMIT');
    console.log('\n✅ Bootstrap complete!');
    console.log('You can now register with: saurabh@college.edu');
    console.log('Or login as admin with: admin@college.edu / admin123');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Bootstrap failed:', err);
  } finally {
    client.release();
    process.exit();
  }
}

bootstrap();
