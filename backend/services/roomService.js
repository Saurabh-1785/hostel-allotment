const { pool } = require('../config/db');

async function reserveSlot(studentId, roomId, method = 'self') {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Lock the room row to prevent race conditions
        const roomRes = await client.query('SELECT * FROM rooms WHERE id = $1 FOR UPDATE', [roomId]);
        if (roomRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return { success: false, reason: 'Room not found' };
        }

        const room = roomRes.rows[0];

        // 2. Check if slots are available
        if (room.confirmed_slots >= room.capacity) {
            await client.query('ROLLBACK');
            return { success: false, reason: 'Room is already full' };
        }

        const newSlotNumber = room.confirmed_slots + 1;
        const newStatus = (newSlotNumber === room.capacity) ? 'full' : 'partial';

        // 3. Increment slots
        await client.query(
            'UPDATE rooms SET confirmed_slots = $1, status = $2 WHERE id = $3',
            [newSlotNumber, newStatus, roomId]
        );

        // 4. Create allotment record
        await client.query(
            'INSERT INTO allotments (student_id, room_id, slot_number, method) VALUES ($1, $2, $3, $4)',
            [studentId, roomId, newSlotNumber, method]
        );

        // 5. Update user status to 'allotted' and release them from the queue
        await client.query('UPDATE students SET status = \'allotted\' WHERE id = $1', [studentId]);

        await client.query('COMMIT');
        return { success: true, roomDetails: room, slotNumber: newSlotNumber, newStatus };

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('reserveSlot Error:', err);
        return { success: false, reason: 'Transaction failed' };
    } finally {
        client.release();
    }
}

module.exports = { reserveSlot };
