import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import s3Service from '../services/s3Service';
import { uploadSinglePhoto, uploadEventPhotos, handleUploadError } from '../middleware/s3Upload';
import path from 'path';
import fs from 'fs';

const prisma = new PrismaClient();

// Export S3 upload middleware
export { uploadSinglePhoto, uploadEventPhotos, handleUploadError };

function getUploadedPhotoFiles(req: Request): Express.Multer.File[] {
  const files: Express.Multer.File[] = [];

  if (req.files && !Array.isArray(req.files)) {
    const byField = req.files as { [fieldname: string]: Express.Multer.File[] };
    if (byField['photo']?.length) {
      files.push(...byField['photo']);
    }
    if (byField['photos']?.length) {
      files.push(...byField['photos']);
    }
  } else if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.file) {
    files.push(req.file);
  }

  return files;
}

/**
 * Get all photos for a specific event
 * GET /api/events/:eventId/photos
 */
export const getEventPhotos = async (req: Request, res: Response): Promise<void> => {
  try {
    const { eventId } = req.params;
    if (!eventId) {
      res.status(400).json({
        success: false,
        message: 'Event ID is required'
      });
      return;
    }
    const { page = '1', limit = '20', search } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    // Validate event exists
    const event = await prisma.event.findUnique({
      where: { event_id: parseInt(eventId, 10) }
    });

    if (!event) {
      res.status(404).json({
        success: false,
        message: 'Event not found'
      });
      return;
    }

    // Build search conditions
    const whereConditions: any = {
      event_id: parseInt(eventId, 10)
    };

    if (search) {
      whereConditions.OR = [
        { description: { contains: search as string, mode: 'insensitive' as any } },
        { caption: { contains: search as string, mode: 'insensitive' as any } },
        { original_filename: { contains: search as string, mode: 'insensitive' as any } }
      ];
    }

    // Get photos with pagination
    const [photos, totalCount] = await Promise.all([
      prisma.photo.findMany({
        where: whereConditions,
        orderBy: { taken_date: 'desc' },
        skip: offset,
        take: limitNum,
        select: {
          photo_id: true,
          filename: true,
          original_filename: true,
          description: true,
          caption: true,
          taken_date: true,
          photo_type: true,
          file_size: true,
          mime_type: true,
          s3_url: true,
          created_at: true,
          updated_at: true
        }
      }),
      prisma.photo.count({ where: whereConditions })
    ]);

    res.json({
      success: true,
      data: {
        photos,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          pages: Math.ceil(totalCount / limitNum)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching event photos:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Upload one or more photos for an event
 * POST /api/events/:eventId/photos
 * Accepts field `photo` (single) and/or `photos` (multiple)
 */
export const uploadEventPhoto = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('=== PHOTO UPLOAD DEBUG START ===');
    console.log('Request params:', req.params);
    console.log('Request body:', req.body);

    const { eventId } = req.params;
    if (!eventId) {
      console.log('ERROR: Event ID is missing');
      res.status(400).json({
        success: false,
        message: 'Event ID is required',
        debug: { eventId: req.params["eventId"] }
      });
      return;
    }

    const { description, caption, photo_type } = req.body;
    console.log('Parsed data:', { eventId, description, caption, photo_type });

    // Validate photo_type if provided
    if (photo_type && !['individual', 'page'].includes(photo_type)) {
      res.status(400).json({
        success: false,
        message: 'Photo type must be either "individual" or "page"'
      });
      return;
    }

    // Validate event exists
    console.log('Checking if event exists...');
    const event = await prisma.event.findUnique({
      where: { event_id: parseInt(eventId, 10) }
    });

    if (!event) {
      console.log('ERROR: Event not found for ID:', eventId);
      res.status(404).json({
        success: false,
        message: 'Event not found',
        debug: { eventId: parseInt(eventId, 10) }
      });
      return;
    }
    console.log('Event found:', { event_id: event.event_id, event_name: event.event_name });

    const uploadedFiles = getUploadedPhotoFiles(req);
    if (uploadedFiles.length === 0) {
      console.log('ERROR: No file in request');
      console.log('Request body keys:', Object.keys(req.body));
      console.log('Request files:', req.files);
      res.status(400).json({
        success: false,
        message: 'No photo file provided',
        debug: {
          hasFile: !!req.file,
          bodyKeys: Object.keys(req.body),
          files: req.files
        }
      });
      return;
    }

    console.log(`File validation passed, processing ${uploadedFiles.length} upload(s)...`);

    const photoSelect = {
      photo_id: true,
      filename: true,
      original_filename: true,
      description: true,
      caption: true,
      photo_type: true,
      taken_date: true,
      file_size: true,
      mime_type: true,
      s3_url: true,
      created_at: true
    } as const;

    const createdPhotos = [];
    for (const file of uploadedFiles) {
      const s3Key = (file as any).key as string | undefined;
      const s3Url = (file as any).location as string | undefined;
      const filename = s3Key ? s3Key.split('/').pop() : file.originalname;

      if (!s3Key || !s3Url || !filename) {
        console.log('ERROR: Missing S3 key/location for uploaded file', {
          originalname: file.originalname,
          s3Key,
          s3Url
        });
        res.status(500).json({
          success: false,
          message: 'File upload failed - missing S3 location',
          debug: { file: { originalname: file.originalname, s3Key, s3Url } }
        });
        return;
      }

      const photo = await prisma.photo.create({
        data: {
          event_id: parseInt(eventId, 10),
          filename,
          original_filename: file.originalname,
          description: description || null,
          caption: caption || null,
          photo_type: photo_type || 'individual',
          file_size: file.size,
          mime_type: file.mimetype,
          s3_url: s3Url,
          file_data: null
        },
        select: photoSelect
      });

      createdPhotos.push(photo);
    }

    console.log(`Created ${createdPhotos.length} photo record(s)`);
    console.log('=== PHOTO UPLOAD DEBUG END ===');

    const isSingle = createdPhotos.length === 1;
    res.status(201).json({
      success: true,
      data: isSingle
        ? { photo: createdPhotos[0], photos: createdPhotos }
        : { photos: createdPhotos },
      message: isSingle
        ? 'Photo uploaded successfully'
        : `${createdPhotos.length} photos uploaded successfully`
    });
  } catch (error) {
    console.error('=== PHOTO UPLOAD ERROR ===');
    console.error('Error type:', (error as Error).constructor.name);
    console.error('Error message:', (error as Error).message);
    console.error('Error stack:', (error as Error).stack);
    console.error('Request details:', {
      params: req.params,
      body: req.body,
      fileCount: getUploadedPhotoFiles(req).length
    });
    console.error('=== END PHOTO UPLOAD ERROR ===');

    res.status(500).json({
      success: false,
      message: 'Internal server error',
      debug: {
        errorType: (error as Error).constructor.name,
        errorMessage: (error as Error).message,
        hasFile: !!req.file,
        eventId: req.params["eventId"]
      }
    });
  }
};

/**
 * Get a specific photo by ID
 * GET /api/photos/:photoId
 */
export const getPhoto = async (req: Request, res: Response): Promise<void> => {
  try {
    const { photoId } = req.params;
    if (!photoId) {
      res.status(400).json({
        success: false,
        message: 'Photo ID is required'
      });
      return;
    }

    const photo = await prisma.photo.findUnique({
      where: { photo_id: parseInt(photoId, 10) },
      select: {
        photo_id: true,
        event_id: true,
        filename: true,
        original_filename: true,
        description: true,
        caption: true,
        taken_date: true,
        photo_type: true,
        file_size: true,
        mime_type: true,
        created_at: true,
        updated_at: true,
        event: {
          select: {
            event_name: true,
            event_date: true
          }
        }
      }
    });

    if (!photo) {
      res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
      return;
    }

    res.json({
      success: true,
      data: { photo }
    });
  } catch (error) {
    console.error('Error fetching photo:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Update a photo
 * PUT /api/photos/:photoId
 */
export const updatePhoto = async (req: Request, res: Response): Promise<void> => {
  try {
    const { photoId } = req.params;
    if (!photoId) {
      res.status(400).json({
        success: false,
        message: 'Photo ID is required'
      });
      return;
    }
    const { description, caption, taken_date, photo_type } = req.body;

    // Validate photo_type if provided
    if (photo_type !== undefined && !['individual', 'page'].includes(photo_type)) {
      res.status(400).json({
        success: false,
        message: 'Photo type must be either "individual" or "page"'
      });
      return;
    }

    // Check if photo exists
    const existingPhoto = await prisma.photo.findUnique({
      where: { photo_id: parseInt(photoId, 10) }
    });

    if (!existingPhoto) {
      res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
      return;
    }

    // Update photo
    const updatedPhoto = await prisma.photo.update({
      where: { photo_id: parseInt(photoId, 10) },
      data: {
        description: description !== undefined ? description : existingPhoto.description,
        caption: caption !== undefined ? caption : existingPhoto.caption,
        taken_date: taken_date !== undefined ? new Date(taken_date) : existingPhoto.taken_date,
        photo_type: photo_type !== undefined ? photo_type : existingPhoto.photo_type
      },
      select: {
        photo_id: true,
        filename: true,
        original_filename: true,
        description: true,
        caption: true,
        taken_date: true,
        photo_type: true,
        file_size: true,
        mime_type: true,
        created_at: true,
        updated_at: true
      }
    });

    res.json({
      success: true,
      data: { photo: updatedPhoto },
      message: 'Photo updated successfully'
    });
  } catch (error) {
    console.error('Error updating photo:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Delete a photo
 * DELETE /api/photos/:photoId
 */
export const deletePhoto = async (req: Request, res: Response): Promise<void> => {
  try {
    const { photoId } = req.params;
    if (!photoId) {
      res.status(400).json({
        success: false,
        message: 'Photo ID is required'
      });
      return;
    }

    // Check if photo exists
    const existingPhoto = await prisma.photo.findUnique({
      where: { photo_id: parseInt(photoId, 10) }
    });

    if (!existingPhoto) {
      res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
      return;
    }

    // If photo has S3 URL, delete from S3
    if (existingPhoto.s3_url) {
      try {
        const s3Key = `photos/${existingPhoto.filename}`;
        await s3Service.deleteFile(s3Key);
        console.log(`Deleted photo from S3: ${s3Key}`);
      } catch (s3Error) {
        console.error('Error deleting photo from S3:', s3Error);
        // Continue with database deletion even if S3 deletion fails
      }
    } else {
      // Fallback: try to delete from local filesystem (for backward compatibility)
      const filePath = path.join('public/uploads/photos', existingPhoto.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted photo from local filesystem: ${filePath}`);
      }
    }

    // Delete photo record from database
    await prisma.photo.delete({
      where: { photo_id: parseInt(photoId, 10) }
    });

    res.json({
      success: true,
      message: 'Photo deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting photo:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Search photos across all events
 * GET /api/photos/search
 */
export const searchPhotos = async (req: Request, res: Response): Promise<void> => {
  try {
    const { q, page = '1', limit = '20' } = req.query;

    if (!q || (q as string).trim().length === 0) {
      res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
      return;
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    const searchTerm = (q as string).trim();

    // Build search conditions
    const whereConditions: any = {
      OR: [
        { description: { contains: searchTerm, mode: 'insensitive' as any } },
        { caption: { contains: searchTerm, mode: 'insensitive' as any } },
        { original_filename: { contains: searchTerm, mode: 'insensitive' as any } },
        { event: { event_name: { contains: searchTerm, mode: 'insensitive' as any } } }
      ]
    };

    // Get photos with pagination
    const [photos, totalCount] = await Promise.all([
      prisma.photo.findMany({
        where: whereConditions,
        orderBy: { taken_date: 'desc' },
        skip: offset,
        take: limitNum,
        select: {
          photo_id: true,
          filename: true,
          original_filename: true,
          description: true,
          caption: true,
          taken_date: true,
          file_size: true,
          mime_type: true,
          created_at: true,
          event: {
            select: {
              event_id: true,
              event_name: true,
              event_date: true
            }
          }
        }
      }),
      prisma.photo.count({ where: whereConditions })
    ]);

    res.json({
      success: true,
      data: {
        photos,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          pages: Math.ceil(totalCount / limitNum)
        },
        searchTerm
      }
    });
  } catch (error) {
    console.error('Error searching photos:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Derive an S3 object key from a stored URL, falling back to photos/<filename>.
 * Handles legacy multi-uploads that landed under uploads/ instead of photos/.
 */
function resolvePhotoS3Key(photo: { filename: string; s3_url: string | null }): string {
  if (photo.s3_url) {
    try {
      const pathname = new URL(photo.s3_url).pathname.replace(/^\/+/, '');
      if (pathname) {
        return decodeURIComponent(pathname);
      }
    } catch {
      // Fall through to filename-based key
    }
  }
  return `photos/${photo.filename}`;
}

/**
 * Serve photo file
 * GET /api/photos/:photoId/file
 */
export const servePhotoFile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { photoId } = req.params;
    if (!photoId) {
      res.status(400).json({
        success: false,
        message: 'Photo ID is required'
      });
      return;
    }

    const photo = await prisma.photo.findUnique({
      where: { photo_id: parseInt(photoId, 10) },
      select: {
        filename: true,
        mime_type: true,
        original_filename: true,
        s3_url: true
      }
    });

    if (!photo) {
      res.status(404).json({
        success: false,
        message: 'Photo not found'
      });
      return;
    }

    // Prefer the key from s3_url so misplaced uploads (e.g. uploads/) still display
    try {
      const s3Key = resolvePhotoS3Key(photo);
      const signedUrl = await s3Service.getSignedUrl(s3Key, 3600); // 1 hour expiry
      res.redirect(signedUrl);
    } catch (s3Error) {
      console.error('Error generating S3 signed URL:', s3Error);
      res.status(404).json({
        success: false,
        message: 'Photo file not available'
      });
    }
  } catch (error) {
    console.error('Error serving photo file:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};
