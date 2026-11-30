import { Router, Request, Response, NextFunction } from 'express';
import {
  listEventRecipes,
  createEventRecipe,
  getRecipe,
  updateRecipe,
  deleteRecipe,
  uploadEventRecipePdf,
  getEventRecipePdf,
  deleteEventRecipePdf,
  importPreviewRecipes,
  importConfirmRecipes
} from '../controllers/recipeController';
import { uploadSingleRecipePdf, handleUploadError } from '../middleware/s3Upload';
import { requireAuthApi } from '../middleware/auth';

const router = Router();

/** Run PDF multer only when the request is multipart (import-preview can reuse stored PDF). */
const optionalRecipePdfUpload = (req: Request, res: Response, next: NextFunction): void => {
  const contentType = String(req.headers['content-type'] || '');
  if (contentType.includes('multipart/form-data')) {
    uploadSingleRecipePdf(req, res, next);
    return;
  }
  next();
};

// List recipes + PDF metadata for an event
router.get('/events/:eventId/recipes', listEventRecipes);

// Create a single recipe
router.post('/events/:eventId/recipes', requireAuthApi, createEventRecipe);

// Year recipe PDF — register specific paths before any ambiguous handlers
router.post(
  '/events/:eventId/recipes/pdf',
  requireAuthApi,
  uploadSingleRecipePdf,
  handleUploadError,
  uploadEventRecipePdf
);
router.get('/events/:eventId/recipes/pdf', getEventRecipePdf);
router.delete('/events/:eventId/recipes/pdf', requireAuthApi, deleteEventRecipePdf);

// Assisted import
router.post(
  '/events/:eventId/recipes/import-preview',
  requireAuthApi,
  optionalRecipePdfUpload,
  handleUploadError,
  importPreviewRecipes
);
router.post('/events/:eventId/recipes/import-confirm', requireAuthApi, importConfirmRecipes);

// Single recipe CRUD
router.get('/recipes/:recipeId', getRecipe);
router.put('/recipes/:recipeId', requireAuthApi, updateRecipe);
router.delete('/recipes/:recipeId', requireAuthApi, deleteRecipe);

export default router;
