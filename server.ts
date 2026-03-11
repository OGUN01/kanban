import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const db = new Database('kanban.db');
db.pragma('journal_mode = WAL');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL,
    category TEXT NOT NULL,
    position INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Safely add new columns if they don't exist
try {
  db.exec('ALTER TABLE tasks ADD COLUMN estimated_time INTEGER');
} catch (e) {
  // Column likely exists
}
try {
  db.exec('ALTER TABLE tasks ADD COLUMN due_date TEXT');
} catch (e) {
  // Column likely exists
}
try {
  db.exec('ALTER TABLE tasks ADD COLUMN subtasks TEXT');
} catch (e) {
  // Column likely exists
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/tasks', (req, res) => {
    try {
      const tasks = db.prepare('SELECT * FROM tasks ORDER BY position ASC').all().map((t: any) => ({
        ...t,
        subtasks: t.subtasks ? JSON.parse(t.subtasks) : []
      }));
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch tasks' });
    }
  });

  app.post('/api/tasks', (req, res) => {
    try {
      const { id, title, description, status, category, position, estimated_time, due_date, subtasks } = req.body;
      const subtasksStr = subtasks ? JSON.stringify(subtasks) : '[]';
      const stmt = db.prepare('INSERT INTO tasks (id, title, description, status, category, position, estimated_time, due_date, subtasks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      stmt.run(id, title, description, status, category, position, estimated_time, due_date, subtasksStr);
      res.json({ success: true, task: req.body });
    } catch (error) {
      res.status(500).json({ error: 'Failed to create task' });
    }
  });

  app.put('/api/tasks/:id', (req, res) => {
    try {
      const { title, description, status, category, position, estimated_time, due_date, subtasks } = req.body;
      const subtasksStr = subtasks ? JSON.stringify(subtasks) : '[]';
      const stmt = db.prepare('UPDATE tasks SET title = ?, description = ?, status = ?, category = ?, position = ?, estimated_time = ?, due_date = ?, subtasks = ? WHERE id = ?');
      stmt.run(title, description, status, category, position, estimated_time, due_date, subtasksStr, req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to update task' });
    }
  });

  app.delete('/api/tasks/:id', (req, res) => {
    try {
      const stmt = db.prepare('DELETE FROM tasks WHERE id = ?');
      stmt.run(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete task' });
    }
  });

  app.delete('/api/tasks', (req, res) => {
    try {
      db.prepare('DELETE FROM tasks').run();
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete all tasks' });
    }
  });

  app.put('/api/tasks/reorder/batch', (req, res) => {
    try {
      const { tasks } = req.body; // Array of { id, status, position }
      const stmt = db.prepare('UPDATE tasks SET status = ?, position = ? WHERE id = ?');
      
      const transaction = db.transaction((tasksToUpdate) => {
        for (const task of tasksToUpdate) {
          stmt.run(task.status, task.position, task.id);
        }
      });
      
      transaction(tasks);
      res.json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to reorder tasks' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
