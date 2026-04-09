const { pool } = require('../config/db');

exports.submitPreferences = async (req, res) => {
    // Expected: { preferences: [ { priority: 1, room_id: '...', room_type: 'single' }, ... ] }
    const { preferences } = req.body;
    const student_id = req.user.id;
    
    if (!preferences || !Array.isArray(preferences) || preferences.length > 5) {
        return res.status(400).json({ error: 'Please provide up to 5 preferences.' });
    }

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        
        // Clear old preferences
        await client.query('DELETE FROM preferences WHERE student_id = $1', [student_id]);
        
        // Insert new
        for (const pref of preferences) {
            await client.query(
                'INSERT INTO preferences (student_id, priority, room_id, room_type) VALUES ($1, $2, $3, $4)',
                [student_id, pref.priority, pref.room_id || null, pref.room_type || null]
            );
        }

        await client.query('COMMIT');
        res.json({ message: 'Preferences saved.' });
    } catch(err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Failed to save preferences.' });
    } finally {
        client.release();
    }
};

exports.getPreferences = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM preferences WHERE student_id = $1 ORDER BY priority ASC',
            [req.user.id]
        );
        res.json({ preferences: result.rows });
    } catch(err) {
        res.status(500).json({ error: 'Failed' });
    }
};

exports.getQueueStatus = async (req, res) => {
    try {
        const stream_id = req.user.stream_id;
        const result = await pool.query('SELECT * FROM queue_state WHERE stream_id = $1', [stream_id]);
        
        res.json({ queue: result.rows[0] || null });
    } catch(err) {
        res.status(500).json({ error: 'Failed' });
    }
};
