const { pool } = require('../config/db');
const fs = require('fs');
const csv = require('csv-parser');

exports.uploadStudentsCsv = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Please upload a CSV file.' });
  }

  const results = [];
  try {
    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', async () => {
        // Assume CSV has headers: rank, name, roll_number, email
        
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          
          for (const row of results) {
            // Check if student exists
            const exists = await client.query('SELECT id FROM students WHERE email = $1 OR roll_number = $2 OR rank = $3', 
              [row.email, row.roll_number, parseInt(row.rank)]);
            
            if (exists.rows.length === 0) {
                await client.query(
                'INSERT INTO students (rank, name, roll_number, email) VALUES ($1, $2, $3, $4)',
                [parseInt(row.rank), row.name, row.roll_number, row.email]
                );
            }
          }
          
          await client.query('COMMIT');
          res.status(200).json({ message: `Successfully processed ${results.length} records.` });
        } catch (dbError) {
          await client.query('ROLLBACK');
          console.error(dbError);
          res.status(500).json({ error: 'Database error during upload.' });
        } finally {
          client.release();
          // Remove temp file
          fs.unlinkSync(req.file.path);
        }
      });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process CSV file.' });
  }
};

exports.createRoom = async (req, res) => {
    const { block, floor, room_number, capacity, type, features, status } = req.body;
    
    try {
        const insertQuery = `
            INSERT INTO rooms (block, floor, room_number, capacity, type, features, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `;
        const result = await pool.query(insertQuery, [block, floor, room_number, capacity, type, features, status || 'available']);
        
        // Log action
        await pool.query('INSERT INTO audit_log (actor_type, actor_id, action, target_type, target_id) VALUES ($1, $2, $3, $4, $5)', 
            ['admin', req.user.id, 'create_room', 'room', result.rows[0].id]);
            
        res.status(201).json({ message: 'Room created successfully', room: result.rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create room.' });
    }
};

exports.getStats = async (req, res) => {
   try {
       const studentsCount = await pool.query('SELECT COUNT(*) FROM students');
       const roomsCount = await pool.query('SELECT COUNT(*) FROM rooms');
       res.json({
           students: parseInt(studentsCount.rows[0].count),
           rooms: parseInt(roomsCount.rows[0].count)
       });
   } catch(e) {
       res.status(500).json({error: 'Stats fail'});
   }
};
