import { Router } from 'express';
import {
  getEventPhotos,
  uploadEventPhoto,
  getPhoto,
  updatePhoto,
  deletePhoto,
  searchPhotos,
  servePhotoFile,
  uploadEventPhotos,
  handleUploadError
} from '../controllers/photoController';
// import { validatePhotoUpload } from '../middleware/validation'; // Temporarily disabled for file uploads

const router = Router();

// Get all photos for a specific event
router.get('/events/:eventId/photos', getEventPhotos);

// Upload one or more photos for an event (field: photo and/or photos)
router.post('/events/:eventId/photos', uploadEventPhotos, handleUploadError, uploadEventPhoto);

// Get a specific photo by ID
router.get('/photos/:photoId', getPhoto);

// Update a photo
router.put('/photos/:photoId', updatePhoto);

// Delete a photo
router.delete('/photos/:photoId', deletePhoto);

// Search photos across all events
router.get('/photos/search', searchPhotos);

// Serve photo file
router.get('/photos/:photoId/file', servePhotoFile);

export default router;
