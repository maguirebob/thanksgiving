import { Request, Response } from 'express';

jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    event: {
      findUnique: jest.fn(),
      update: jest.fn()
    },
    recipe: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    },
    $transaction: jest.fn()
  }))
}));

jest.mock('../../src/services/s3Service', () => ({
  __esModule: true,
  default: {
    getSignedUrl: jest.fn(),
    deleteFile: jest.fn(),
    getFileBuffer: jest.fn()
  }
}));

import {
  listEventRecipes,
  createEventRecipe,
  importConfirmRecipes
} from '../../src/controllers/recipeController';

describe('Recipe Controller', () => {
  let prisma: any;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    const { PrismaClient } = require('@prisma/client');
    prisma = (PrismaClient as jest.Mock).mock.instances[0] || new PrismaClient();

    mockRequest = {
      params: {},
      body: {},
      session: { userId: 10 } as any
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      redirect: jest.fn()
    };
    jest.clearAllMocks();
  });

  it('lists recipes and PDF metadata for an event', async () => {
    mockRequest.params = { eventId: '43' };
    prisma.event.findUnique.mockResolvedValue({
      event_id: 43,
      event_name: 'Thanksgiving 2026',
      recipes_pdf_filename: 'recipes.pdf',
      recipes_pdf_s3_url: 'https://example.com/recipes.pdf',
      recipes_pdf_s3_key: 'recipe-pdfs/abc.pdf'
    });
    prisma.recipe.findMany.mockResolvedValue([
      { recipe_id: 1, title: 'Turkey', ingredients: '1 bird', instructions: 'Roast' }
    ]);

    await listEventRecipes(mockRequest as Request, mockResponse as Response);

    expect(mockResponse.status).toHaveBeenCalledWith(200);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({
          recipes: expect.any(Array),
          pdf: expect.objectContaining({ filename: 'recipes.pdf' })
        })
      })
    );
  });

  it('requires auth to create a recipe', async () => {
    mockRequest.params = { eventId: '43' };
    mockRequest.session = {} as any;
    mockRequest.body = {
      title: 'Pie',
      ingredients: 'apples',
      instructions: 'bake'
    };

    await createEventRecipe(mockRequest as Request, mockResponse as Response);

    expect(mockResponse.status).toHaveBeenCalledWith(401);
  });

  it('creates a recipe for the session user', async () => {
    mockRequest.params = { eventId: '43' };
    mockRequest.body = {
      title: 'Pie',
      ingredients: 'apples',
      instructions: 'bake',
      category: 'Dessert'
    };
    prisma.event.findUnique.mockResolvedValue({ event_id: 43 });
    prisma.recipe.create.mockResolvedValue({
      recipe_id: 9,
      title: 'Pie',
      user_id: 10
    });

    await createEventRecipe(mockRequest as Request, mockResponse as Response);

    expect(prisma.recipe.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          event_id: 43,
          user_id: 10,
          title: 'Pie'
        })
      })
    );
    expect(mockResponse.status).toHaveBeenCalledWith(201);
  });

  it('imports confirmed drafts in a transaction', async () => {
    mockRequest.params = { eventId: '43' };
    mockRequest.body = {
      drafts: [
        { title: 'A', ingredients: 'x', instructions: 'y' },
        { title: 'B', ingredients: 'x', instructions: 'y' }
      ]
    };
    prisma.event.findUnique.mockResolvedValue({ event_id: 43 });
    prisma.$transaction.mockResolvedValue([{ recipe_id: 1 }, { recipe_id: 2 }]);

    await importConfirmRecipes(mockRequest as Request, mockResponse as Response);

    expect(prisma.$transaction).toHaveBeenCalled();
    expect(mockResponse.status).toHaveBeenCalledWith(201);
    expect(mockResponse.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ count: 2 })
      })
    );
  });
});
