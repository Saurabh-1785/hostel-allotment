require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');

const { pool } = require('./config/db');
const { redisClient } = require('./config/redis');

// Initialize Express App
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // We will restrict this in production
    methods: ['GET', 'POST']
  }
});

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const studentRoutes = require('./routes/studentRoutes');
const inviteRoutes = require('./routes/inviteRoutes');
const actionRoutes = require('./routes/actionRoutes');

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/student', studentRoutes);
app.use('/api/v1/invite', inviteRoutes);
app.use('/api/v1/actions', actionRoutes);

// Basic health route
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Initialize Socket.io Handling
require('./services/socket')(io);
const { checkTimeouts } = require('./services/queueManager');

// Start Server
const PORT = process.env.PORT || 4000;
server.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  
  try {
    // Test DB connections on boot
    const dbRes = await pool.query('SELECT NOW()');
    console.log('PostgreSQL connected', dbRes.rows[0].now);
    
    await redisClient.connect();
    console.log('Redis connected');

    // Start background queue poller
    setInterval(() => {
        checkTimeouts(io);
    }, 1000 * 5); // Check every 5 seconds

  } catch(error) {
    console.error('Initial Connection Error', error);
  }
});
