import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import s3Service from '../services/s3Service';
import { buildRecipeDraftsFromPdfBuffer, RecipeDraft } from '../services/recipePdfImportService';

const prisma = new PrismaClient();

function parseOptionalInt(value: unknown): number | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const n = typeof value === 'number' ? value : parseInt(String(value), 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * GET /api/events/:eventId/recipes
 */
export const listEventRecipes = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const event = await prisma.event.findUnique({
      where: { event_id: eventId },
      select: {
        event_id: true,
        event_name: true,
        recipes_pdf_filename: true,
        recipes_pdf_s3_url: true,
        recipes_pdf_s3_key: true
      }
    });

    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    const recipes = await prisma.recipe.findMany({
      where: { event_id: eventId },
      orderBy: { created_at: 'desc' },
      include: {
        user: {
          select: {
            username: true,
            first_name: true,
            last_name: true
          }
        }
      }
    });

    res.status(200).json({
      success: true,
      data: {
        recipes,
        pdf: event.recipes_pdf_filename || event.recipes_pdf_s3_key
          ? {
              filename: event.recipes_pdf_filename,
              s3_url: event.recipes_pdf_s3_url,
              s3_key: event.recipes_pdf_s3_key,
              view_url: `/api/events/${eventId}/recipes/pdf`
            }
          : null
      }
    });
  } catch (error) {
    console.error('Error listing recipes:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /api/events/:eventId/recipes
 */
export const createEventRecipe = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    const sessionUserId = req.session?.userId;
    if (!sessionUserId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const { title, description, ingredients, instructions, category, difficulty_level } = req.body;
    if (!title || !ingredients || !instructions) {
      res.status(400).json({
        success: false,
        message: 'Title, ingredients, and instructions are required'
      });
      return;
    }

    const event = await prisma.event.findUnique({ where: { event_id: eventId } });
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    const recipe = await prisma.recipe.create({
      data: {
        event_id: eventId,
        user_id: sessionUserId,
        title: String(title).slice(0, 255),
        description: description ? String(description) : null,
        ingredients: String(ingredients),
        instructions: String(instructions),
        category: category ? String(category).slice(0, 50) : null,
        difficulty_level: difficulty_level ? String(difficulty_level).slice(0, 20) : null,
        prep_time: parseOptionalInt(req.body.prep_time),
        cook_time: parseOptionalInt(req.body.cook_time),
        servings: parseOptionalInt(req.body.servings),
        is_featured: Boolean(req.body.is_featured)
      },
      include: {
        user: {
          select: { username: true, first_name: true, last_name: true }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Recipe created successfully',
      data: recipe
    });
  } catch (error) {
    console.error('Error creating recipe:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /api/recipes/:recipeId
 */
export const getRecipe = async (req: Request, res: Response): Promise<void> => {
  try {
    const recipeId = parseInt(String(req.params['recipeId']), 10);
    if (!recipeId) {
      res.status(400).json({ success: false, message: 'Recipe ID is required' });
      return;
    }

    const recipe = await prisma.recipe.findUnique({
      where: { recipe_id: recipeId },
      include: {
        user: {
          select: { username: true, first_name: true, last_name: true }
        },
        event: {
          select: { event_id: true, event_name: true, event_date: true }
        }
      }
    });

    if (!recipe) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }

    res.status(200).json({ success: true, data: recipe });
  } catch (error) {
    console.error('Error fetching recipe:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * PUT /api/recipes/:recipeId
 */
export const updateRecipe = async (req: Request, res: Response): Promise<void> => {
  try {
    const recipeId = parseInt(String(req.params['recipeId']), 10);
    if (!req.session?.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!recipeId) {
      res.status(400).json({ success: false, message: 'Recipe ID is required' });
      return;
    }

    const existing = await prisma.recipe.findUnique({ where: { recipe_id: recipeId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }

    const { title, description, ingredients, instructions, category, difficulty_level } = req.body;
    if (!title || !ingredients || !instructions) {
      res.status(400).json({
        success: false,
        message: 'Title, ingredients, and instructions are required'
      });
      return;
    }

    const recipe = await prisma.recipe.update({
      where: { recipe_id: recipeId },
      data: {
        title: String(title).slice(0, 255),
        description: description ? String(description) : null,
        ingredients: String(ingredients),
        instructions: String(instructions),
        category: category ? String(category).slice(0, 50) : null,
        difficulty_level: difficulty_level ? String(difficulty_level).slice(0, 20) : null,
        prep_time: parseOptionalInt(req.body.prep_time),
        cook_time: parseOptionalInt(req.body.cook_time),
        servings: parseOptionalInt(req.body.servings),
        is_featured: req.body.is_featured !== undefined ? Boolean(req.body.is_featured) : existing.is_featured
      },
      include: {
        user: {
          select: { username: true, first_name: true, last_name: true }
        }
      }
    });

    res.status(200).json({
      success: true,
      message: 'Recipe updated successfully',
      data: recipe
    });
  } catch (error) {
    console.error('Error updating recipe:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * DELETE /api/recipes/:recipeId
 */
export const deleteRecipe = async (req: Request, res: Response): Promise<void> => {
  try {
    const recipeId = parseInt(String(req.params['recipeId']), 10);
    if (!req.session?.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!recipeId) {
      res.status(400).json({ success: false, message: 'Recipe ID is required' });
      return;
    }

    const existing = await prisma.recipe.findUnique({ where: { recipe_id: recipeId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Recipe not found' });
      return;
    }

    await prisma.recipe.delete({ where: { recipe_id: recipeId } });
    res.status(200).json({ success: true, message: 'Recipe deleted successfully' });
  } catch (error) {
    console.error('Error deleting recipe:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /api/events/:eventId/recipes/pdf
 */
export const uploadEventRecipePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    if (!req.session?.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No PDF file provided' });
      return;
    }

    const event = await prisma.event.findUnique({ where: { event_id: eventId } });
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    const s3Key = (req.file as any).key as string | undefined;
    const s3Url = (req.file as any).location as string | undefined;
    if (!s3Key || !s3Url) {
      res.status(500).json({ success: false, message: 'PDF upload failed - missing S3 location' });
      return;
    }

    // Best-effort cleanup of previous PDF
    if (event.recipes_pdf_s3_key && event.recipes_pdf_s3_key !== s3Key) {
      try {
        await s3Service.deleteFile(event.recipes_pdf_s3_key);
      } catch (cleanupError) {
        console.warn('Failed to delete previous recipe PDF from S3:', cleanupError);
      }
    }

    const updated = await prisma.event.update({
      where: { event_id: eventId },
      data: {
        recipes_pdf_filename: req.file.originalname,
        recipes_pdf_s3_url: s3Url,
        recipes_pdf_s3_key: s3Key
      },
      select: {
        event_id: true,
        recipes_pdf_filename: true,
        recipes_pdf_s3_url: true,
        recipes_pdf_s3_key: true
      }
    });

    res.status(200).json({
      success: true,
      message: 'Recipe PDF uploaded successfully',
      data: {
        pdf: {
          filename: updated.recipes_pdf_filename,
          s3_url: updated.recipes_pdf_s3_url,
          s3_key: updated.recipes_pdf_s3_key,
          view_url: `/api/events/${eventId}/recipes/pdf`
        }
      }
    });
  } catch (error) {
    console.error('Error uploading recipe PDF:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /api/events/:eventId/recipes/pdf
 */
export const getEventRecipePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const event = await prisma.event.findUnique({
      where: { event_id: eventId },
      select: {
        recipes_pdf_filename: true,
        recipes_pdf_s3_key: true
      }
    });

    if (!event?.recipes_pdf_s3_key) {
      res.status(404).json({ success: false, message: 'Recipe PDF not found for this event' });
      return;
    }

    const signedUrl = await s3Service.getSignedUrl(event.recipes_pdf_s3_key, 3600);
    res.redirect(signedUrl);
  } catch (error) {
    console.error('Error serving recipe PDF:', error);
    res.status(500).json({ success: false, message: 'Failed to serve recipe PDF' });
  }
};

/**
 * DELETE /api/events/:eventId/recipes/pdf
 */
export const deleteEventRecipePdf = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    if (!req.session?.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const event = await prisma.event.findUnique({ where: { event_id: eventId } });
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    if (event.recipes_pdf_s3_key) {
      try {
        await s3Service.deleteFile(event.recipes_pdf_s3_key);
      } catch (cleanupError) {
        console.warn('Failed to delete recipe PDF from S3:', cleanupError);
      }
    }

    await prisma.event.update({
      where: { event_id: eventId },
      data: {
        recipes_pdf_filename: null,
        recipes_pdf_s3_url: null,
        recipes_pdf_s3_key: null
      }
    });

    res.status(200).json({ success: true, message: 'Recipe PDF removed successfully' });
  } catch (error) {
    console.error('Error deleting recipe PDF:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /api/events/:eventId/recipes/import-preview
 * Accepts optional new PDF upload; otherwise uses stored event PDF.
 */
export const importPreviewRecipes = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    if (!req.session?.userId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const event = await prisma.event.findUnique({ where: { event_id: eventId } });
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    let pdfBuffer: Buffer | null = null;
    let pdfMeta = {
      filename: event.recipes_pdf_filename,
      s3_url: event.recipes_pdf_s3_url,
      s3_key: event.recipes_pdf_s3_key,
      view_url: `/api/events/${eventId}/recipes/pdf`
    };

    if (req.file) {
      const s3Key = (req.file as any).key as string | undefined;
      const s3Url = (req.file as any).location as string | undefined;
      if (!s3Key || !s3Url) {
        res.status(500).json({ success: false, message: 'PDF upload failed - missing S3 location' });
        return;
      }

      if (event.recipes_pdf_s3_key && event.recipes_pdf_s3_key !== s3Key) {
        try {
          await s3Service.deleteFile(event.recipes_pdf_s3_key);
        } catch (cleanupError) {
          console.warn('Failed to delete previous recipe PDF from S3:', cleanupError);
        }
      }

      const updated = await prisma.event.update({
        where: { event_id: eventId },
        data: {
          recipes_pdf_filename: req.file.originalname,
          recipes_pdf_s3_url: s3Url,
          recipes_pdf_s3_key: s3Key
        }
      });

      pdfMeta = {
        filename: updated.recipes_pdf_filename,
        s3_url: updated.recipes_pdf_s3_url,
        s3_key: updated.recipes_pdf_s3_key,
        view_url: `/api/events/${eventId}/recipes/pdf`
      };

      // Prefer in-memory buffer if multer provided it; otherwise download from S3
      if ((req.file as any).buffer) {
        pdfBuffer = (req.file as any).buffer as Buffer;
      } else {
        pdfBuffer = await s3Service.getFileBuffer(s3Key);
      }
    } else if (event.recipes_pdf_s3_key) {
      pdfBuffer = await s3Service.getFileBuffer(event.recipes_pdf_s3_key);
    } else {
      res.status(400).json({
        success: false,
        message: 'No PDF provided and no recipe PDF is stored for this event'
      });
      return;
    }

    const { textLength, drafts } = await buildRecipeDraftsFromPdfBuffer(pdfBuffer);

    if (drafts.length === 0) {
      res.status(422).json({
        success: false,
        message: 'Could not extract recipe text from this PDF. It may be image-only (scanned). Try a text-based PDF or add recipes manually.'
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: `Proposed ${drafts.length} recipe draft(s) for review`,
      data: {
        pdf: pdfMeta,
        textLength,
        drafts
      }
    });
  } catch (error) {
    console.error('Error generating recipe import preview:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to import PDF'
    });
  }
};

/**
 * POST /api/events/:eventId/recipes/import-confirm
 */
export const importConfirmRecipes = async (req: Request, res: Response): Promise<void> => {
  try {
    const eventId = parseInt(String(req.params['eventId']), 10);
    const sessionUserId = req.session?.userId;
    if (!sessionUserId) {
      res.status(401).json({ success: false, message: 'Authentication required' });
      return;
    }
    if (!eventId) {
      res.status(400).json({ success: false, message: 'Event ID is required' });
      return;
    }

    const event = await prisma.event.findUnique({ where: { event_id: eventId } });
    if (!event) {
      res.status(404).json({ success: false, message: 'Event not found' });
      return;
    }

    const drafts = (req.body?.drafts || []) as RecipeDraft[];
    if (!Array.isArray(drafts) || drafts.length === 0) {
      res.status(400).json({ success: false, message: 'At least one recipe draft is required' });
      return;
    }

    const validDrafts = drafts.filter(
      (d) => d && String(d.title || '').trim() && String(d.ingredients || '').trim() && String(d.instructions || '').trim()
    );

    if (validDrafts.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Each recipe needs a title, ingredients, and instructions'
      });
      return;
    }

    const created = await prisma.$transaction(
      validDrafts.map((draft) =>
        prisma.recipe.create({
          data: {
            event_id: eventId,
            user_id: sessionUserId,
            title: String(draft.title).slice(0, 255),
            description: draft.description ? String(draft.description) : null,
            ingredients: String(draft.ingredients),
            instructions: String(draft.instructions),
            category: draft.category ? String(draft.category).slice(0, 50) : null,
            difficulty_level: draft.difficulty_level ? String(draft.difficulty_level).slice(0, 20) : null,
            prep_time: parseOptionalInt(draft.prep_time),
            cook_time: parseOptionalInt(draft.cook_time),
            servings: parseOptionalInt(draft.servings)
          }
        })
      )
    );

    res.status(201).json({
      success: true,
      message: `Imported ${created.length} recipe(s)`,
      data: { recipes: created, count: created.length }
    });
  } catch (error) {
    console.error('Error confirming recipe import:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
