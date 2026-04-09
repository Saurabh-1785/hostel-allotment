const { pool } = require('../config/db');
const { reserveSlot } = require('../services/roomService');

exports.sendInvite = async (req, res) => {
    const { secret_code, room_id } = req.body;
    const leader_id = req.user.id; // From JWT

    try {
        // 1. Resolve secret code to student
        const resolveRes = await pool.query('SELECT id, name, rank, status FROM students WHERE secret_code = $1', [secret_code]);
        if (resolveRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invalid secret code.' });
        }
        
        const invitee = resolveRes.rows[0];

        if (invitee.id === leader_id) {
            return res.status(400).json({ error: 'You cannot invite yourself.' });
        }
        if (invitee.status === 'allotted') {
            return res.status(400).json({ error: 'This student already has a room allotted.' });
        }

        // 2. Insert Invite record
        const insertRes = await pool.query(
            'INSERT INTO invites (leader_student_id, invitee_student_id, room_id, status) VALUES ($1, $2, $3, $4) RETURNING id',
            [leader_id, invitee.id, room_id, 'pending']
        );
        const inviteId = insertRes.rows[0].id;

        // Note: Socket/Email notification to Invitee would be fired here in a real service 
        // e.g. req.app.get('io').to(`user_${invitee.id}`).emit('invite_received', ...)

        res.json({ message: 'Invite sent successfully', invite_id: inviteId, invitee: { name: invitee.name, rank: invitee.rank } });

    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to send invite' });
    }
};

exports.respondToInvite = async (req, res) => {
    const { invite_id, accept } = req.body;
    const invitee_id = req.user.id;

    try {
        const inviteRes = await pool.query('SELECT * FROM invites WHERE id = $1 AND invitee_student_id = $2', [invite_id, invitee_id]);
        if (inviteRes.rows.length === 0) return res.status(404).json({ error: 'Invite not found' });
        
        const invite = inviteRes.rows[0];
        if (invite.status !== 'pending') {
            return res.status(400).json({ error: `Invite is already ${invite.status}` });
        }

        if (!accept) {
            await pool.query('UPDATE invites SET status = \'declined\', responded_at = NOW() WHERE id = $1', [invite_id]);
            return res.json({ message: 'Invite declined' });
        }

        // Wait to actually reserve the slot
        const result = await reserveSlot(invitee_id, invite.room_id, 'roommate');
        if (!result.success) {
            await pool.query('UPDATE invites SET status = \'failed\' WHERE id = $1', [invite_id]);
            return res.status(400).json({ error: result.reason });
        }

        await pool.query('UPDATE invites SET status = \'accepted\', responded_at = NOW() WHERE id = $1', [invite_id]);
        res.json({ message: 'Invite accepted. Room allotted.' });

        // Again, Socket notification to leader would go here.

    } catch(err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to process invite' });
    }
}
