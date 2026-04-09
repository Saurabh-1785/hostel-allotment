const { pool } = require('../config/db');

// These would normally be configured via env or DB settings
const ENTRY_WINDOW_MS = 5 * 60 * 1000;
const SELECTION_WINDOW_MS = 5 * 60 * 1000;

// Advances the stream to the next student in the queue who is not 'allotted' or 'skipped'
async function advanceQueue(stream_id, io) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        
        // 1. Get current state
        const stateRes = await client.query('SELECT * FROM queue_state WHERE stream_id = $1 FOR UPDATE', [stream_id]);
        if (stateRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return;
        }

        const currentState = stateRes.rows[0];
        const nextRankQuery = `
            SELECT rank, id FROM students 
            WHERE stream_id = $1 AND rank > $2 AND status = 'pending'
            ORDER BY rank ASC LIMIT 1
        `;
        const nextStudentRes = await client.query(nextRankQuery, [stream_id, currentState.current_rank]);

        if (nextStudentRes.rows.length === 0) {
            // Queue has finished for this stream
            await client.query('UPDATE queue_state SET phase = \'finished\' WHERE stream_id = $1', [stream_id]);
            await client.query('COMMIT');
            if (io) io.to(`stream_${stream_id}`).emit('queue_finished', { stream_id });
            return;
        }

        const nextStudent = nextStudentRes.rows[0];
        const now = Date.now();
        const session_expires = now + ENTRY_WINDOW_MS;

        // 2. Update state to point to new student and entering Phase 1
        await client.query(
            `UPDATE queue_state 
             SET current_rank = $1, phase = 'entry', session_start = $2, session_expires = $3, grace_used = FALSE 
             WHERE stream_id = $4`,
            [nextStudent.rank, now, session_expires, stream_id]
        );

        // 3. Mark the new active student as 'active' optionally, but keeping them 'pending' is fine until they commit. Let's set status = 'active'.
        await client.query('UPDATE students SET status = \'active\' WHERE id = $1', [nextStudent.id]);

        await client.query('COMMIT');

        // Broadcast update to stream viewers
        if (io) {
            io.to(`stream_${stream_id}`).emit('queue_update', {
                stream_id,
                current_rank: nextStudent.rank,
                phase: 'entry',
                session_expires
            });
            // Also explicitly notify the specific user room
            io.to(`user_${nextStudent.id}`).emit('your_turn_now', { sessionExpires: session_expires });
        }

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Advance queue error:', err);
    } finally {
        client.release();
    }
}

// Check for timeouts synchronously
async function checkTimeouts(io) {
    const client = await pool.connect();
    try {
        const states = await client.query('SELECT * FROM queue_state WHERE phase != \'finished\' AND phase != \'waiting\'');
        const now = Date.now();

        for (const state of states.rows) {
            if (now > parseInt(state.session_expires)) {
                // Timeout occurred
                await handleTimeout(state, io, client);
            }
        }
    } catch (e) {
        console.error('checkTimeouts error:', e);
    } finally {
        client.release();
    }
}

async function handleTimeout(state, io, client) {
    // 1. Fetch current student
    const res = await client.query('SELECT * FROM students WHERE stream_id = $1 AND rank = $2', [state.stream_id, state.current_rank]);
    const student = res.rows[0];
    if (!student) return advanceQueue(state.stream_id, io);

    await client.query('BEGIN');
    try {
        // If they haven't used grace period yet, we give them one grace (move back to end of their stream)
        // For simplicity and per requirements: "moved to end of their stream's queue"
        // To achieve this cleanly we could temporarily change their rank to a massively high number so they are polled again at the end, 
        // OR we can just mark them skipped and they have to use auto allocation. 
        // Requirement: "moved to the end of their stream's queue". Changing rank dynamically within stream is easiest.
        
        let shouldAutoAllocate = false;
        
        if (!student.grace_used) {
            // Move to back
            // Find max rank in stream
            const maxRes = await client.query('SELECT MAX(rank) as max_rank FROM students WHERE stream_id = $1', [state.stream_id]);
            const newRank = parseInt(maxRes.rows[0].max_rank) + 1;
            
            await client.query('UPDATE students SET rank = $1, grace_used = TRUE, status = \'pending\' WHERE id = $2', [newRank, student.id]);
        } else {
            // Already used grace, now auto-allocate
            shouldAutoAllocate = true;
            await client.query('UPDATE students SET status = \'auto_allotted\' WHERE id = $1', [student.id]);
        }
        
        await client.query('COMMIT');
        
        // Let them know they timed out
        if (io) io.to(`user_${student.id}`).emit('session_timeout', { grace_used: student.grace_used });

        if (shouldAutoAllocate) {
            // Trigger auto-allocation asynchronously
            autoAllocate(student.id, io);
        }

        // Advance queue to next person
        advanceQueue(state.stream_id, io);

    } catch(err) {
        await client.query('ROLLBACK');
    }
}

async function autoAllocate(student_id, io) {
    // Logic to select highest preference available, or fallback to any room
    const client = await pool.connect();
    try {
        // ... (stub for implementation) ...
        // Look up preferences -> Try reserveSlot() logic
    } finally {
        client.release();
    }
}

module.exports = { advanceQueue, checkTimeouts };
