/**
 * Recipe Component - year PDF booklet + individual recipe cards + assisted import
 */

class RecipeComponent {
    constructor(eventId, containerId) {
        this.eventId = eventId;
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.recipes = [];
        this.pdf = null;
        this.importDrafts = [];
        this.init();
    }

    init() {
        this.createInterface();
        this.createModals();
        this.bindEvents();
        this.loadRecipes();
    }

    createInterface() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="recipe-component">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h3 class="mb-0">
                        <i class="fas fa-book-open me-2"></i>Recipes
                    </h3>
                    <div class="recipe-controls">
                        <button class="btn btn-outline-success me-2" id="importRecipesPdfBtn">
                            <i class="fas fa-file-import me-2"></i>Import from PDF
                        </button>
                        <button class="btn btn-success" id="addRecipeBtn">
                            <i class="fas fa-plus me-2"></i>Add Recipe
                        </button>
                    </div>
                </div>

                <div id="recipePdfBlock" class="card mb-4 border-success-subtle">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
                            <div>
                                <h5 class="card-title mb-1">
                                    <i class="fas fa-file-pdf me-2 text-danger"></i>Recipe booklet (PDF)
                                </h5>
                                <p class="card-text text-muted mb-0" id="recipePdfStatus">No PDF uploaded for this year yet.</p>
                            </div>
                            <div id="recipePdfActions" class="d-flex flex-wrap gap-2"></div>
                        </div>
                    </div>
                </div>

                <div id="recipeLoadingIndicator" class="text-center py-4" style="display: none;">
                    <div class="spinner-border text-success" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-2">Loading recipes...</p>
                </div>

                <div id="recipesList" class="row"></div>

                <div id="noRecipesMessage" class="text-center text-muted py-5" style="display: none;">
                    <i class="fas fa-book-open fa-3x mb-3" style="color: #dee2e6;"></i>
                    <h4>No recipes yet</h4>
                    <p>Import this year's PDF or add recipes one at a time.</p>
                    <button class="btn btn-outline-success me-2" id="importFirstRecipesPdfBtn">
                        <i class="fas fa-file-import me-2"></i>Import from PDF
                    </button>
                    <button class="btn btn-success" id="addFirstRecipeBtn">
                        <i class="fas fa-plus me-2"></i>Add First Recipe
                    </button>
                </div>
            </div>
        `;
    }

    createModals() {
        if (!document.getElementById('recipeFormModal')) {
            document.body.insertAdjacentHTML('beforeend', `
                <div class="modal fade" id="recipeFormModal" tabindex="-1" aria-hidden="true">
                  <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                      <div class="modal-header">
                        <h5 class="modal-title" id="recipeFormModalTitle">Add Recipe</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                      </div>
                      <form id="recipeForm">
                        <div class="modal-body">
                          <input type="hidden" id="recipeId">
                          <div class="mb-3">
                            <label class="form-label" for="recipeTitle">Title *</label>
                            <input type="text" class="form-control" id="recipeTitle" required maxlength="255">
                          </div>
                          <div class="mb-3">
                            <label class="form-label" for="recipeDescription">Description</label>
                            <textarea class="form-control" id="recipeDescription" rows="2"></textarea>
                          </div>
                          <div class="row">
                            <div class="col-md-4 mb-3">
                              <label class="form-label" for="recipeCategory">Category</label>
                              <input type="text" class="form-control" id="recipeCategory" placeholder="Side Dish">
                            </div>
                            <div class="col-md-4 mb-3">
                              <label class="form-label" for="recipeDifficulty">Difficulty</label>
                              <select class="form-select" id="recipeDifficulty">
                                <option value="">—</option>
                                <option value="Easy">Easy</option>
                                <option value="Medium">Medium</option>
                                <option value="Hard">Hard</option>
                              </select>
                            </div>
                            <div class="col-md-4 mb-3">
                              <label class="form-label" for="recipeServings">Servings</label>
                              <input type="number" class="form-control" id="recipeServings" min="1">
                            </div>
                          </div>
                          <div class="row">
                            <div class="col-md-6 mb-3">
                              <label class="form-label" for="recipePrepTime">Prep (minutes)</label>
                              <input type="number" class="form-control" id="recipePrepTime" min="0">
                            </div>
                            <div class="col-md-6 mb-3">
                              <label class="form-label" for="recipeCookTime">Cook (minutes)</label>
                              <input type="number" class="form-control" id="recipeCookTime" min="0">
                            </div>
                          </div>
                          <div class="mb-3">
                            <label class="form-label" for="recipeIngredients">Ingredients *</label>
                            <textarea class="form-control" id="recipeIngredients" rows="6" required></textarea>
                          </div>
                          <div class="mb-3">
                            <label class="form-label" for="recipeInstructions">Instructions *</label>
                            <textarea class="form-control" id="recipeInstructions" rows="6" required></textarea>
                          </div>
                        </div>
                        <div class="modal-footer">
                          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                          <button type="submit" class="btn btn-success" id="recipeSaveBtn">Save Recipe</button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
            `);
        }

        if (!document.getElementById('recipeImportModal')) {
            document.body.insertAdjacentHTML('beforeend', `
                <div class="modal fade" id="recipeImportModal" tabindex="-1" aria-hidden="true">
                  <div class="modal-dialog modal-xl modal-dialog-scrollable">
                    <div class="modal-content">
                      <div class="modal-header">
                        <h5 class="modal-title">Import Recipes from PDF</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                      </div>
                      <div class="modal-body">
                        <div id="importStepUpload">
                          <p class="text-muted">Upload a recipe booklet PDF. We'll extract text and propose individual recipes for you to review.</p>
                          <div class="mb-3">
                            <label class="form-label" for="importPdfInput">PDF file</label>
                            <input type="file" class="form-control" id="importPdfInput" accept="application/pdf,.pdf">
                          </div>
                          <div class="form-check mb-3" id="reusePdfOption" style="display:none;">
                            <input class="form-check-input" type="checkbox" id="reuseExistingPdf">
                            <label class="form-check-label" for="reuseExistingPdf">
                              Use the PDF already uploaded for this year
                            </label>
                          </div>
                          <button type="button" class="btn btn-success" id="importPreviewBtn">
                            <i class="fas fa-magic me-2"></i>Extract &amp; Preview
                          </button>
                        </div>
                        <div id="importStepReview" style="display:none;">
                          <div class="d-flex justify-content-between align-items-center mb-3">
                            <p class="mb-0 text-muted" id="importDraftSummary"></p>
                            <button type="button" class="btn btn-outline-secondary btn-sm" id="addBlankDraftBtn">
                              <i class="fas fa-plus me-1"></i>Add blank draft
                            </button>
                          </div>
                          <div id="importDraftsContainer"></div>
                        </div>
                      </div>
                      <div class="modal-footer" id="importModalFooter">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                        <button type="button" class="btn btn-outline-secondary" id="importBackBtn" style="display:none;">Back</button>
                        <button type="button" class="btn btn-success" id="importConfirmBtn" style="display:none;">
                          Save Recipes
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
            `);
        }

        if (!document.getElementById('recipePdfUploadInput')) {
            document.body.insertAdjacentHTML('beforeend', `
                <input type="file" id="recipePdfUploadInput" accept="application/pdf,.pdf" style="display:none;">
            `);
        }
    }

    bindEvents() {
        this.container?.querySelector('#addRecipeBtn')?.addEventListener('click', () => this.openRecipeForm());
        this.container?.querySelector('#addFirstRecipeBtn')?.addEventListener('click', () => this.openRecipeForm());
        this.container?.querySelector('#importRecipesPdfBtn')?.addEventListener('click', () => this.openImportWizard());
        this.container?.querySelector('#importFirstRecipesPdfBtn')?.addEventListener('click', () => this.openImportWizard());

        document.getElementById('recipeForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveRecipe();
        });

        document.getElementById('importPreviewBtn')?.addEventListener('click', () => this.runImportPreview());
        document.getElementById('importConfirmBtn')?.addEventListener('click', () => this.confirmImport());
        document.getElementById('importBackBtn')?.addEventListener('click', () => this.showImportStep('upload'));
        document.getElementById('addBlankDraftBtn')?.addEventListener('click', () => {
            this.importDrafts.push({
                title: '',
                description: '',
                ingredients: '',
                instructions: '',
                category: '',
                prep_time: null,
                cook_time: null,
                servings: null,
                difficulty_level: ''
            });
            this.renderImportDrafts();
        });

        document.getElementById('recipePdfUploadInput')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (file) this.uploadPdf(file);
            e.target.value = '';
        });
    }

    async loadRecipes() {
        const loading = document.getElementById('recipeLoadingIndicator');
        if (loading) loading.style.display = 'block';

        try {
            const response = await fetch(`/api/events/${this.eventId}/recipes`, {
                credentials: 'include'
            });
            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message || 'Failed to load recipes');
            }
            this.recipes = result.data.recipes || [];
            this.pdf = result.data.pdf || null;
            this.renderPdfBlock();
            this.renderRecipes();
            if (typeof updateRecipeCount === 'function') {
                updateRecipeCount(this.recipes.length);
            }
        } catch (error) {
            console.error(error);
            this.showError(error.message || 'Failed to load recipes');
        } finally {
            if (loading) loading.style.display = 'none';
        }
    }

    renderPdfBlock() {
        const status = document.getElementById('recipePdfStatus');
        const actions = document.getElementById('recipePdfActions');
        if (!status || !actions) return;

        if (this.pdf?.filename || this.pdf?.view_url) {
            status.textContent = this.pdf.filename || 'Recipe booklet available';
            actions.innerHTML = `
                <a class="btn btn-sm btn-outline-primary" href="${this.pdf.view_url}" target="_blank" rel="noopener">
                  <i class="fas fa-eye me-1"></i>View
                </a>
                <a class="btn btn-sm btn-outline-secondary" href="${this.pdf.view_url}" download>
                  <i class="fas fa-download me-1"></i>Download
                </a>
                <button class="btn btn-sm btn-outline-success" id="replaceRecipePdfBtn">
                  <i class="fas fa-upload me-1"></i>Replace
                </button>
                <button class="btn btn-sm btn-outline-danger" id="removeRecipePdfBtn">
                  <i class="fas fa-trash me-1"></i>Remove
                </button>
            `;
            actions.querySelector('#replaceRecipePdfBtn')?.addEventListener('click', () => {
                document.getElementById('recipePdfUploadInput')?.click();
            });
            actions.querySelector('#removeRecipePdfBtn')?.addEventListener('click', () => this.removePdf());
        } else {
            status.textContent = 'No PDF uploaded for this year yet.';
            actions.innerHTML = `
                <button class="btn btn-sm btn-success" id="uploadRecipePdfBtn">
                  <i class="fas fa-upload me-1"></i>Upload PDF
                </button>
            `;
            actions.querySelector('#uploadRecipePdfBtn')?.addEventListener('click', () => {
                document.getElementById('recipePdfUploadInput')?.click();
            });
        }
    }

    renderRecipes() {
        const list = document.getElementById('recipesList');
        const empty = document.getElementById('noRecipesMessage');
        if (!list || !empty) return;

        if (!this.recipes.length) {
            list.innerHTML = '';
            empty.style.display = 'block';
            return;
        }

        empty.style.display = 'none';
        list.innerHTML = this.recipes.map((recipe) => {
            const preview = (recipe.ingredients || '').slice(0, 140);
            const category = recipe.category
                ? `<span class="badge bg-success-subtle text-success-emphasis">${this.escapeHtml(recipe.category)}</span>`
                : '';
            return `
                <div class="col-md-6 col-lg-4 mb-3">
                  <div class="card h-100 shadow-sm">
                    <div class="card-body d-flex flex-column">
                      <div class="d-flex justify-content-between align-items-start mb-2">
                        <h5 class="card-title mb-0">${this.escapeHtml(recipe.title)}</h5>
                        ${category}
                      </div>
                      <p class="card-text text-muted small flex-grow-1">${this.escapeHtml(preview)}${preview.length >= 140 ? '…' : ''}</p>
                      <div class="d-flex gap-2 mt-2">
                        <button class="btn btn-sm btn-outline-primary" data-view-recipe="${recipe.recipe_id}">View / Edit</button>
                        <button class="btn btn-sm btn-outline-danger" data-delete-recipe="${recipe.recipe_id}">Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
            `;
        }).join('');

        list.querySelectorAll('[data-view-recipe]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.getAttribute('data-view-recipe'), 10);
                const recipe = this.recipes.find((r) => r.recipe_id === id);
                if (recipe) this.openRecipeForm(recipe);
            });
        });
        list.querySelectorAll('[data-delete-recipe]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = parseInt(btn.getAttribute('data-delete-recipe'), 10);
                this.deleteRecipe(id);
            });
        });
    }

    openRecipeForm(recipe = null) {
        document.getElementById('recipeFormModalTitle').textContent = recipe ? 'Edit Recipe' : 'Add Recipe';
        document.getElementById('recipeId').value = recipe?.recipe_id || '';
        document.getElementById('recipeTitle').value = recipe?.title || '';
        document.getElementById('recipeDescription').value = recipe?.description || '';
        document.getElementById('recipeCategory').value = recipe?.category || '';
        document.getElementById('recipeDifficulty').value = recipe?.difficulty_level || '';
        document.getElementById('recipeServings').value = recipe?.servings ?? '';
        document.getElementById('recipePrepTime').value = recipe?.prep_time ?? '';
        document.getElementById('recipeCookTime').value = recipe?.cook_time ?? '';
        document.getElementById('recipeIngredients').value = recipe?.ingredients || '';
        document.getElementById('recipeInstructions').value = recipe?.instructions || '';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('recipeFormModal')).show();
    }

    collectRecipeForm() {
        return {
            title: document.getElementById('recipeTitle').value.trim(),
            description: document.getElementById('recipeDescription').value.trim() || null,
            category: document.getElementById('recipeCategory').value.trim() || null,
            difficulty_level: document.getElementById('recipeDifficulty').value || null,
            servings: document.getElementById('recipeServings').value || null,
            prep_time: document.getElementById('recipePrepTime').value || null,
            cook_time: document.getElementById('recipeCookTime').value || null,
            ingredients: document.getElementById('recipeIngredients').value.trim(),
            instructions: document.getElementById('recipeInstructions').value.trim()
        };
    }

    async saveRecipe() {
        const recipeId = document.getElementById('recipeId').value;
        const payload = this.collectRecipeForm();
        const saveBtn = document.getElementById('recipeSaveBtn');
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';
        }

        try {
            const url = recipeId
                ? `/api/recipes/${recipeId}`
                : `/api/events/${this.eventId}/recipes`;
            const response = await fetch(url, {
                method: recipeId ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message || 'Save failed');
            }
            bootstrap.Modal.getInstance(document.getElementById('recipeFormModal'))?.hide();
            this.showSuccess(recipeId ? 'Recipe updated' : 'Recipe created');
            await this.loadRecipes();
        } catch (error) {
            this.showError(error.message || 'Failed to save recipe');
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = 'Save Recipe';
            }
        }
    }

    async deleteRecipe(recipeId) {
        if (!confirm('Delete this recipe?')) return;
        try {
            const response = await fetch(`/api/recipes/${recipeId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Delete failed');
            this.showSuccess('Recipe deleted');
            await this.loadRecipes();
        } catch (error) {
            this.showError(error.message || 'Failed to delete recipe');
        }
    }

    async uploadPdf(file) {
        const formData = new FormData();
        formData.append('recipe_pdf', file);
        try {
            const response = await fetch(`/api/events/${this.eventId}/recipes/pdf`, {
                method: 'POST',
                body: formData,
                credentials: 'include'
            });
            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Upload failed');
            this.pdf = result.data.pdf;
            this.renderPdfBlock();
            this.showSuccess('Recipe PDF uploaded');
        } catch (error) {
            this.showError(error.message || 'Failed to upload PDF');
        }
    }

    async removePdf() {
        if (!confirm('Remove the recipe PDF for this year?')) return;
        try {
            const response = await fetch(`/api/events/${this.eventId}/recipes/pdf`, {
                method: 'DELETE',
                credentials: 'include'
            });
            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Remove failed');
            this.pdf = null;
            this.renderPdfBlock();
            this.showSuccess('Recipe PDF removed');
        } catch (error) {
            this.showError(error.message || 'Failed to remove PDF');
        }
    }

    openImportWizard() {
        this.importDrafts = [];
        this.showImportStep('upload');
        const reuseWrap = document.getElementById('reusePdfOption');
        const reuseCheck = document.getElementById('reuseExistingPdf');
        if (this.pdf?.view_url) {
            reuseWrap.style.display = 'block';
            reuseCheck.checked = true;
        } else {
            reuseWrap.style.display = 'none';
            reuseCheck.checked = false;
        }
        document.getElementById('importPdfInput').value = '';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('recipeImportModal')).show();
    }

    showImportStep(step) {
        const upload = document.getElementById('importStepUpload');
        const review = document.getElementById('importStepReview');
        const backBtn = document.getElementById('importBackBtn');
        const confirmBtn = document.getElementById('importConfirmBtn');
        if (step === 'upload') {
            upload.style.display = 'block';
            review.style.display = 'none';
            backBtn.style.display = 'none';
            confirmBtn.style.display = 'none';
        } else {
            upload.style.display = 'none';
            review.style.display = 'block';
            backBtn.style.display = 'inline-block';
            confirmBtn.style.display = 'inline-block';
        }
    }

    async runImportPreview() {
        const reuse = document.getElementById('reuseExistingPdf')?.checked;
        const fileInput = document.getElementById('importPdfInput');
        const file = fileInput?.files?.[0];
        const previewBtn = document.getElementById('importPreviewBtn');

        if (!reuse && !file) {
            this.showError('Choose a PDF or reuse the existing year PDF');
            return;
        }

        if (previewBtn) {
            previewBtn.disabled = true;
            previewBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Extracting...';
        }

        try {
            let response;
            if (file) {
                const formData = new FormData();
                formData.append('recipe_pdf', file);
                response = await fetch(`/api/events/${this.eventId}/recipes/import-preview`, {
                    method: 'POST',
                    body: formData,
                    credentials: 'include'
                });
            } else {
                response = await fetch(`/api/events/${this.eventId}/recipes/import-preview`, {
                    method: 'POST',
                    credentials: 'include'
                });
            }

            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Import preview failed');

            this.pdf = result.data.pdf || this.pdf;
            this.renderPdfBlock();
            this.importDrafts = (result.data.drafts || []).map((d) => ({
                title: d.title || '',
                description: d.description || '',
                ingredients: d.ingredients || '',
                instructions: d.instructions || '',
                category: d.category || '',
                prep_time: d.prep_time,
                cook_time: d.cook_time,
                servings: d.servings,
                difficulty_level: d.difficulty_level || ''
            }));
            this.renderImportDrafts();
            this.showImportStep('review');
        } catch (error) {
            this.showError(error.message || 'Failed to extract recipes from PDF');
        } finally {
            if (previewBtn) {
                previewBtn.disabled = false;
                previewBtn.innerHTML = '<i class="fas fa-magic me-2"></i>Extract & Preview';
            }
        }
    }

    renderImportDrafts() {
        const container = document.getElementById('importDraftsContainer');
        const summary = document.getElementById('importDraftSummary');
        if (!container) return;
        summary.textContent = `${this.importDrafts.length} draft recipe(s) — edit before saving`;

        container.innerHTML = this.importDrafts.map((draft, index) => `
            <div class="card mb-3" data-draft-index="${index}">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h6 class="mb-0">Draft ${index + 1}</h6>
                  <button type="button" class="btn btn-sm btn-outline-danger" data-remove-draft="${index}">
                    <i class="fas fa-times"></i> Remove
                  </button>
                </div>
                <div class="mb-2">
                  <label class="form-label">Title *</label>
                  <input class="form-control draft-title" value="${this.escapeAttr(draft.title)}">
                </div>
                <div class="mb-2">
                  <label class="form-label">Category</label>
                  <input class="form-control draft-category" value="${this.escapeAttr(draft.category || '')}">
                </div>
                <div class="mb-2">
                  <label class="form-label">Ingredients *</label>
                  <textarea class="form-control draft-ingredients" rows="4">${this.escapeHtml(draft.ingredients || '')}</textarea>
                </div>
                <div class="mb-0">
                  <label class="form-label">Instructions *</label>
                  <textarea class="form-control draft-instructions" rows="4">${this.escapeHtml(draft.instructions || '')}</textarea>
                </div>
              </div>
            </div>
        `).join('');

        container.querySelectorAll('[data-remove-draft]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-remove-draft'), 10);
                this.collectDraftsFromDom();
                this.importDrafts.splice(idx, 1);
                this.renderImportDrafts();
            });
        });
    }

    collectDraftsFromDom() {
        const cards = document.querySelectorAll('#importDraftsContainer [data-draft-index]');
        const drafts = [];
        cards.forEach((card) => {
            drafts.push({
                title: card.querySelector('.draft-title')?.value.trim() || '',
                description: null,
                category: card.querySelector('.draft-category')?.value.trim() || null,
                ingredients: card.querySelector('.draft-ingredients')?.value.trim() || '',
                instructions: card.querySelector('.draft-instructions')?.value.trim() || '',
                prep_time: null,
                cook_time: null,
                servings: null,
                difficulty_level: null
            });
        });
        this.importDrafts = drafts;
        return drafts;
    }

    async confirmImport() {
        const drafts = this.collectDraftsFromDom().filter(
            (d) => d.title && d.ingredients && d.instructions
        );
        if (!drafts.length) {
            this.showError('Add at least one complete draft (title, ingredients, instructions)');
            return;
        }

        const confirmBtn = document.getElementById('importConfirmBtn');
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';
        }

        try {
            const response = await fetch(`/api/events/${this.eventId}/recipes/import-confirm`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ drafts })
            });
            const result = await response.json();
            if (!result.success) throw new Error(result.message || 'Import failed');
            bootstrap.Modal.getInstance(document.getElementById('recipeImportModal'))?.hide();
            this.showSuccess(`Imported ${result.data.count} recipe(s)`);
            await this.loadRecipes();
        } catch (error) {
            this.showError(error.message || 'Failed to save imported recipes');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.innerHTML = 'Save Recipes';
            }
        }
    }

    escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    escapeAttr(text) {
        return this.escapeHtml(text).replace(/'/g, '&#39;');
    }

    showSuccess(message) {
        this.showToast(message, 'success');
    }

    showError(message) {
        this.showToast(message, 'danger');
    }

    showToast(message, type) {
        const toast = document.createElement('div');
        toast.className = `alert alert-${type} position-fixed top-0 end-0 m-3`;
        toast.style.zIndex = '2000';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    }
}

window.RecipeComponent = RecipeComponent;
