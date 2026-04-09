const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { pool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-for-dev';

// Function to generate unique 8-10 char code
function generateSecretCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
}

exports.register = async (req, res) => {
  const { email, password, phone } = req.body;

  try {
    // 1. Verify email exists in pre-uploaded student base
    const userCheck = await pool.query('SELECT * FROM students WHERE email = $1', [email]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Email not found in the verified rank list.' });
    }

    const user = userCheck.rows[0];

    // 2. Check if already registered
    if (user.password_hash) {
      return res.status(400).json({ error: 'User already registered.' });
    }

    // 3. Hash password
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // 4. Generate single-use secret code
    const secret_code = generateSecretCode();

    // 5. Update user
    await pool.query(
      'UPDATE students SET password_hash = $1, phone = $2, secret_code = $3 WHERE email = $4',
      [password_hash, phone, secret_code, email]
    );

    // TODO: Send Email / SMS containing the secret code
    console.log(`[MOCK EMAIL/SMS] Registration successful. Your secret code is: ${secret_code}`);

    res.status(200).json({ 
      message: 'Registration successful. Secret code sent to email/SMS.',
      // Only returning code for local development, remove in prod
      debug_code: secret_code 
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during registration.' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  try {
    // 1. Try to find in students
    let result = await pool.query('SELECT * FROM students WHERE email = $1', [email]);
    let user = result.rows[0];
    let role = 'student';

    // 2. If not found in students, check admins
    if (!user) {
      result = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
      user = result.rows[0];
      role = 'admin';
    }
    
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 3. Check password logic for students (must have registered)
    if (role === 'student' && !user.password_hash) {
      return res.status(403).json({ error: 'User registration not completed.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 4. Create JWT
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: role, 
        rank: role === 'student' ? user.rank : null, 
        stream_id: role === 'student' ? user.stream_id : null 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name || 'Admin',
        email: user.email,
        role: role,
        rank: user.rank,
        stream_id: user.stream_id,
        status: user.status
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error during login.' });
  }
};
