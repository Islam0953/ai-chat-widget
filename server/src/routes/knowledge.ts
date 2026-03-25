import { Router } from 'express';
import multer from 'multer';
import { authenticateApiKey, AuthenticatedRequest } from '../middleware/auth';
import {
  getKnowledgeBase,
  addKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
} from '../services/database';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

/**
 * GET /api/knowledge
 * List all knowledge base entries for the authenticated client.
 */
router.get('/', authenticateApiKey, (req: AuthenticatedRequest, res) => {
  const entries = getKnowledgeBase(req.clientId!);
  res.json({ entries, total: entries.length });
});

/**
 * POST /api/knowledge
 * Add a new knowledge base entry.
 * Body: { title: string, content: string, category?: string }
 */
router.post('/', authenticateApiKey, (req: AuthenticatedRequest, res) => {
  const { title, content, category } = req.body;

  if (!title || !content) {
    res.status(400).json({ error: 'Title and content are required.' });
    return;
  }

  if (title.length > 200) {
    res.status(400).json({ error: 'Title must be under 200 characters.' });
    return;
  }

  if (content.length > 10000) {
    res.status(400).json({ error: 'Content must be under 10,000 characters.' });
    return;
  }

  const entry = addKnowledgeEntry(req.clientId!, title, content, category);
  res.status(201).json(entry);
});

/**
 * PUT /api/knowledge/:id
 * Update a knowledge base entry.
 */
router.put('/:id', authenticateApiKey, (req: AuthenticatedRequest, res) => {
  const { title, content, category } = req.body;
  const updated = updateKnowledgeEntry(req.params.id, req.clientId!, {
    title,
    content,
    category,
  });

  if (!updated) {
    res.status(404).json({ error: 'Entry not found.' });
    return;
  }

  res.json({ success: true });
});

/**
 * DELETE /api/knowledge/:id
 * Delete a knowledge base entry.
 */
router.delete('/:id', authenticateApiKey, (req: AuthenticatedRequest, res) => {
  const deleted = deleteKnowledgeEntry(req.params.id, req.clientId!);

  if (!deleted) {
    res.status(404).json({ error: 'Entry not found.' });
    return;
  }

  res.json({ success: true });
});

/**
 * POST /api/knowledge/upload
 * Upload a text file to the knowledge base.
 * The file content becomes a knowledge base entry.
 */
router.post(
  '/upload',
  authenticateApiKey,
  upload.single('file'),
  (req: AuthenticatedRequest, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded.' });
      return;
    }

    const allowedTypes = [
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
    ];

    if (!allowedTypes.includes(req.file.mimetype)) {
      res.status(400).json({
        error: 'Unsupported file type. Upload .txt, .md, .csv, or .json files.',
      });
      return;
    }

    const content = req.file.buffer.toString('utf-8');
    const title = req.body.title || req.file.originalname;
    const category = req.body.category || 'uploaded';

    if (content.length > 50000) {
      res.status(400).json({ error: 'File too large. Maximum 50KB of text.' });
      return;
    }

    // Split large documents into chunks of ~2000 chars
    const chunks = splitIntoChunks(content, 2000);
    const entries = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunkTitle =
        chunks.length > 1 ? `${title} (Part ${i + 1})` : title;
      const entry = addKnowledgeEntry(
        req.clientId!,
        chunkTitle,
        chunks[i],
        category
      );
      entries.push(entry);
    }

    res.status(201).json({
      message: `Uploaded ${entries.length} knowledge base ${entries.length === 1 ? 'entry' : 'entries'}.`,
      entries,
    });
  }
);

function splitIntoChunks(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];

  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/);
  let current = '';

  for (const para of paragraphs) {
    if (current.length + para.length + 2 > maxLen && current.length > 0) {
      chunks.push(current.trim());
      current = '';
    }
    current += (current ? '\n\n' : '') + para;
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export default router;
