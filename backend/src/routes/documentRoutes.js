import { Router } from 'express';
import {
  clearActiveDocument,
  getActiveDocument,
  getDocumentInsights,
  uploadDocument,
} from '../controllers/documentController.js';
import { uploadMiddleware } from '../middleware/upload.js';

const router = Router();

router.post('/upload', uploadMiddleware.single('file'), uploadDocument);
router.get('/active', getActiveDocument);
router.post('/insights', getDocumentInsights);
router.delete('/active', clearActiveDocument);
router.delete('/:documentId', clearActiveDocument);

export default router;
