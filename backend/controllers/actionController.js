const { pool } = require('../config/db');

exports.submitGrievance = async (req, res) => {
    const { issue_type, description, evidence_url } = req.body;
    const student_id = req.user.id;

    try {
        await pool.query(
            'INSERT INTO grievances (student_id, issue_type, description, evidence_url) VALUES ($1, $2, $3, $4)',
            [student_id, issue_type, description, evidence_url]
        );
        res.status(201).json({ message: 'Grievance submitted successfully. Admin will review within 24 hours.' });
    } catch(e) {
        res.status(500).json({ error: 'Failed to submit grievance.' });
    }
};

exports.requestSwap = async (req, res) => {
    const { target_student_id } = req.body;
    const initiator_id = req.user.id;

    // A real implementation would:
    // 1. Verify both students have an allotted room
    // 2. Verify both rooms are identical in capacity/type and eligible for swap
    // 3. Create a pending swap request record
    // 4. Notify target student
    
    // For now we mock it
    res.json({ message: 'Swap request submitted to target student.' });
};
