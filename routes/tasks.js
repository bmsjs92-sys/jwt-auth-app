const express = require('express');
const db = require('../database');
const authenticateToken = require('../middleware/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/profile', (req, res) => {
  res.json({
    message: 'Protected profile accessed successfully.',
    user: req.user
  });
});

router.get('/', (req, res) => {
  db.all(
    'SELECT id, title, completed, created_at FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to fetch tasks.' });
      }
      res.json({ tasks: rows });
    }
  );
});

router.post('/', (req, res) => {
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Task title is required.' });
  }

  db.run(
    'INSERT INTO tasks (user_id, title) VALUES (?, ?)',
    [req.user.id, title.trim()],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create task.' });
      }
      res.status(201).json({
        id: this.lastID,
        title: title.trim(),
        completed: 0
      });
    }
  );
});

router.patch('/:id', (req, res) => {
  const { id } = req.params;
  db.run(
    'UPDATE tasks SET completed = CASE WHEN completed = 1 THEN 0 ELSE 1 END WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update task.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Task not found.' });
      }
      res.json({ message: 'Task updated.' });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run(
    'DELETE FROM tasks WHERE id = ? AND user_id = ?',
    [id, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to delete task.' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Task not found.' });
      }
      res.json({ message: 'Task deleted.' });
    }
  );
});

module.exports = router;
