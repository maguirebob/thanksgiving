/**
 * Photo Component - Handles photo management functionality
 * Provides reusable components for photo upload, display, and management
 */

class PhotoComponent {
    constructor(eventId, containerId) {
        this.eventId = eventId;
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.photos = [];
        this.currentPage = 1;
        this.pageSize = 12;
        this.isLoading = false;
        this.eventsBound = false; // Flag to prevent duplicate event binding
        
        this.init();
    }

    init() {
        
        this.createPhotoGrid();
        this.createUploadModal();
        
        // Wait for DOM to be ready before binding events
        setTimeout(() => {
            this.bindEvents();
        }, 100);
        
        this.loadPhotos();
    }

    createPhotoGrid() {
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="photo-component">
                <!-- Photo Header -->
                <div class="photo-header mb-4">
                    <div class="d-flex justify-content-between align-items-center">
                        <h3 class="mb-0">
                            <i class="fas fa-images me-2"></i>Photos
                        </h3>
                        <div class="photo-controls">
                            <button class="btn btn-primary me-2" id="uploadPhotoBtn">
                                <i class="fas fa-upload me-2"></i>Upload Photos
                            </button>
                            <button class="btn btn-success" id="takePhotoBtn">
                                <i class="fas fa-camera me-2"></i>Take Photo
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Search and Filter -->
                <div class="photo-search mb-3">
                    <div class="row">
                        <div class="col-md-4">
                            <input type="text" class="form-control" id="photoSearchInput" 
                                   placeholder="Search photos by caption or description...">
                        </div>
                        <div class="col-md-2">
                            <select class="form-select" id="photoTypeFilter">
                                <option value="all">All Types</option>
                                <option value="individual">Individual Photos</option>
                                <option value="page">Page Photos</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <select class="form-select" id="photoSortSelect">
                                <option value="newest">Newest First</option>
                                <option value="oldest">Oldest First</option>
                                <option value="filename">Filename A-Z</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <button class="btn btn-outline-secondary" id="clearFiltersBtn">
                                <i class="fas fa-times me-2"></i>Clear Filters
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Loading Indicator -->
                <div id="photoLoadingIndicator" class="text-center py-4" style="display: none;">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Loading...</span>
                    </div>
                    <p class="mt-2">Loading photos...</p>
                </div>

                <!-- Photos Grid -->
                <div id="photosGrid" class="row">
                    <!-- Photos will be dynamically loaded here -->
                </div>

                <!-- No Photos Message -->
                <div id="noPhotosMessage" class="text-center text-muted py-5" style="display: none;">
                    <i class="fas fa-images fa-3x mb-3" style="color: #dee2e6;"></i>
                    <h4>No photos yet</h4>
                    <p>Upload some memories from this Thanksgiving!</p>
                    <button class="btn btn-primary" id="uploadFirstPhotoBtn">
                        <i class="fas fa-upload me-2"></i>Upload First Photo
                    </button>
                </div>

                <!-- Pagination -->
                <div id="photoPagination" class="d-flex justify-content-center mt-4" style="display: none;">
                    <nav aria-label="Photo pagination">
                        <ul class="pagination" id="photoPaginationList">
                            <!-- Pagination buttons will be generated here -->
                        </ul>
                    </nav>
                </div>
            </div>
        `;
    }

    createUploadModal() {
        // Create modal if it doesn't exist
        if (document.getElementById('photoUploadModal')) return;

        const modalHTML = `
            <div id="photoUploadModal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); z-index: 10000; align-items: center; justify-content: center;">
                <div style="background: white; padding: 2rem; border-radius: 8px; max-width: 600px; width: 90%; box-shadow: 0 4px 20px rgba(0,0,0,0.3);">
                    <h3 style="color: var(--primary-black); margin-bottom: 1rem; font-family: 'Playfair Display', Georgia, serif;">
                        <i class="fas fa-upload me-2"></i>Upload Photos
                    </h3>
                    
                    <form id="photoUploadForm" enctype="multipart/form-data">
                        <div class="mb-3">
                            <label for="photoFile" class="form-label">Select Photos</label>
                            <input type="file" class="form-control" id="photoFile" name="photos" accept="image/*" multiple required>
                            <div class="form-text">Select one or more images. JPEG, PNG, GIF, WebP — max 10MB each, up to 25 files.</div>
                        </div>
                        
                        <div class="mb-3">
                            <label for="photoCaption" class="form-label">Caption</label>
                            <input type="text" class="form-control" id="photoCaption" 
                                   placeholder="Optional caption applied to all selected photos">
                        </div>
                        
                        <div class="mb-3">
                            <label for="photoDescription" class="form-label">Description</label>
                            <textarea class="form-control" id="photoDescription" rows="3" 
                                      placeholder="Optional description applied to all selected photos"></textarea>
                        </div>
                        
                        <div class="mb-3">
                            <label for="photoType" class="form-label">Photo Type</label>
                            <select class="form-select" id="photoType" required>
                                <option value="individual">Individual Photo</option>
                                <option value="page">Page Photo</option>
                            </select>
                            <div class="form-text">Applied to all photos in this upload</div>
                        </div>

                        <!-- Image Previews -->
                        <div id="photoPreview" class="mb-3" style="display: none;">
                            <label class="form-label" id="photoPreviewLabel">Preview</label>
                            <div id="photoPreviewGrid" class="d-flex flex-wrap gap-2"></div>
                        </div>
                        
                        <div class="d-flex gap-2 justify-content-end">
                            <button type="button" class="btn-view-details" style="background-color: var(--secondary-gray);" onclick="photoComponent.closeUploadModal()">
                                <i class="fas fa-times me-2"></i>
                                Cancel
                            </button>
                            <button type="submit" class="btn-view-details" id="uploadPhotoSubmitBtn">
                                <i class="fas fa-upload me-2"></i>
                                Upload Photos
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    bindEvents() {
        if (this.eventsBound) {
            return;
        }
        
        
        // Upload button events - find buttons created by this component
        const uploadBtn = document.getElementById('uploadPhotoBtn');
        const uploadFirstBtn = document.getElementById('uploadFirstPhotoBtn');
        const takePhotoBtn = document.getElementById('takePhotoBtn');
        
        console.log('Photo component buttons found:', {
            uploadBtn: !!uploadBtn,
            uploadFirstBtn: !!uploadFirstBtn,
            takePhotoBtn: !!takePhotoBtn
        });
        
        if (uploadBtn) {
            uploadBtn.addEventListener('click', () => this.openUploadModal());
        }
        if (uploadFirstBtn) {
            uploadFirstBtn.addEventListener('click', () => this.openUploadModal());
        }
        if (takePhotoBtn) {
            takePhotoBtn.addEventListener('click', () => this.openCameraCapture());
        }

        // Form submission handling
        const uploadForm = document.getElementById('photoUploadForm');
        if (uploadForm) {
            uploadForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                await this.handleUpload();
            });
        }

        // Search and filter events
        const searchInput = document.getElementById('photoSearchInput');
        const sortSelect = document.getElementById('photoSortSelect');
        const photoTypeFilter = document.getElementById('photoTypeFilter');
        const clearFiltersBtn = document.getElementById('clearFiltersBtn');

        if (searchInput) {
            searchInput.addEventListener('input', debounce(() => this.handleSearch(), 300));
        }
        if (sortSelect) {
            sortSelect.addEventListener('change', () => this.handleSort());
        }
        if (photoTypeFilter) {
            photoTypeFilter.addEventListener('change', () => this.handleTypeFilter());
        }
        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', () => this.clearFilters());
        }

        // Upload form events
        const photoFile = document.getElementById('photoFile');

        if (photoFile) {
            photoFile.addEventListener('change', (e) => this.handleFilePreview(e));
        }
        
        this.eventsBound = true;
    }

    async loadPhotos(page = 1) {
        if (this.isLoading) return;
        
        this.isLoading = true;
        this.showLoading(true);

        try {
            const searchTerm = document.getElementById('photoSearchInput')?.value || '';
            const sortBy = document.getElementById('photoSortSelect')?.value || 'newest';
            
            let url = `/api/events/${this.eventId}/photos?page=${page}&limit=${this.pageSize}`;
            if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;

            const response = await fetch(url);
            const result = await response.json();

            if (result.success) {
                this.photos = result.data.photos;
                this.currentPage = page;
                this.displayPhotos();
                this.updatePagination(result.data.pagination);
                this.updatePhotoCount(result.data.photos.length);
                // Events are already bound during initialization - no need to rebind
            } else {
                this.showError('Failed to load photos: ' + result.message);
            }
        } catch (error) {
            console.error('Error loading photos:', error);
            this.showError('Error loading photos: ' + error.message);
        } finally {
            this.isLoading = false;
            this.showLoading(false);
        }
    }

    displayPhotos() {
        const photosGrid = document.getElementById('photosGrid');
        const noPhotosMessage = document.getElementById('noPhotosMessage');
        
        if (!photosGrid) return;

        if (this.photos.length === 0) {
            photosGrid.innerHTML = '';
            if (noPhotosMessage) noPhotosMessage.style.display = 'block';
            return;
        }

        if (noPhotosMessage) noPhotosMessage.style.display = 'none';

        let filteredPhotos = this.filterPhotos([...this.photos]);
        const sortedPhotos = this.sortPhotos(filteredPhotos);
        
        photosGrid.innerHTML = sortedPhotos.map(photo => this.createPhotoCard(photo)).join('');
    }

    createPhotoCard(photo) {
        const caption = photo.caption || photo.original_filename || 'Photo';
        const description = photo.description || '';
        const takenDate = new Date(photo.taken_date || photo.created_at).toLocaleDateString();
        
        // Escape single quotes and double quotes for JavaScript onclick handlers
        const escapedCaption = caption.replace(/'/g, "\\'").replace(/"/g, '\\"');
        const escapedDescription = description.replace(/'/g, "\\'").replace(/"/g, '\\"');

        return `
            <div class="col-md-4 col-sm-6 mb-3">
                <div class="card photo-card h-100">
                    <img src="/api/photos/${photo.photo_id}/file" 
                         class="card-img-top" 
                         alt="${escapedCaption}"
                         style="height: 200px; object-fit: contain; cursor: pointer;"
                         onclick="photoComponent.viewPhoto('${photo.photo_id}', '${escapedCaption}', '${escapedDescription}')"
                         loading="lazy">
                    <div class="card-body d-flex flex-column">
                        <h6 class="card-title">${escapedCaption}</h6>
                        ${escapedDescription ? `<p class="card-text text-muted small">${escapedDescription}</p>` : ''}
                        <div class="mb-2">
                            <span class="badge ${photo.photo_type === 'page' ? 'bg-success' : 'bg-primary'}">${photo.photo_type === 'page' ? 'Page Photo' : 'Individual Photo'}</span>
                        </div>
                        <div class="mt-auto">
                            <small class="text-muted">${takenDate}</small>
                            <div class="btn-group btn-group-sm mt-2 w-100" role="group">
                                <button type="button" class="btn btn-outline-primary" 
                                        onclick="photoComponent.viewPhoto('${photo.photo_id}', '${escapedCaption}', '${escapedDescription}')">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button type="button" class="btn btn-outline-secondary" 
                                        onclick="photoComponent.editPhoto('${photo.photo_id}')">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button type="button" class="btn btn-outline-danger" 
                                        onclick="photoComponent.deletePhoto('${photo.photo_id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    filterPhotos(photos) {
        const searchTerm = document.getElementById('photoSearchInput')?.value.toLowerCase() || '';
        const typeFilter = document.getElementById('photoTypeFilter')?.value || 'all';
        
        return photos.filter(photo => {
            // Search filter
            const matchesSearch = !searchTerm || 
                (photo.caption && photo.caption.toLowerCase().includes(searchTerm)) ||
                (photo.description && photo.description.toLowerCase().includes(searchTerm)) ||
                (photo.original_filename && photo.original_filename.toLowerCase().includes(searchTerm));
            
            // Type filter
            const matchesType = typeFilter === 'all' || photo.photo_type === typeFilter;
            
            return matchesSearch && matchesType;
        });
    }

    sortPhotos(photos) {
        const sortBy = document.getElementById('photoSortSelect')?.value || 'newest';
        
        switch (sortBy) {
            case 'oldest':
                return photos.sort((a, b) => new Date(a.taken_date || a.created_at) - new Date(b.taken_date || b.created_at));
            case 'filename':
                return photos.sort((a, b) => (a.original_filename || '').localeCompare(b.original_filename || ''));
            case 'newest':
            default:
                return photos.sort((a, b) => new Date(b.taken_date || b.created_at) - new Date(a.taken_date || a.created_at));
        }
    }

    updatePagination(pagination) {
        const paginationContainer = document.getElementById('photoPagination');
        const paginationList = document.getElementById('photoPaginationList');
        
        if (!paginationContainer || !paginationList) return;

        if (pagination.pages <= 1) {
            paginationContainer.style.display = 'none';
            return;
        }

        paginationContainer.style.display = 'flex';
        
        let paginationHTML = '';
        
        // Previous button
        if (pagination.page > 1) {
            paginationHTML += `
                <li class="page-item">
                    <button class="page-link" onclick="photoComponent.loadPhotos(${pagination.page - 1})">
                        <i class="fas fa-chevron-left"></i>
                    </button>
                </li>
            `;
        }

        // Page numbers
        const startPage = Math.max(1, pagination.page - 2);
        const endPage = Math.min(pagination.pages, pagination.page + 2);

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <li class="page-item ${i === pagination.page ? 'active' : ''}">
                    <button class="page-link" onclick="photoComponent.loadPhotos(${i})">${i}</button>
                </li>
            `;
        }

        // Next button
        if (pagination.page < pagination.pages) {
            paginationHTML += `
                <li class="page-item">
                    <button class="page-link" onclick="photoComponent.loadPhotos(${pagination.page + 1})">
                        <i class="fas fa-chevron-right"></i>
                    </button>
                </li>
            `;
        }

        paginationList.innerHTML = paginationHTML;
    }

    openUploadModal() {
        // Use custom modal instead of Bootstrap modal to prevent conflicts
        const modal = document.getElementById('photoUploadModal');
        if (modal) {
            modal.style.display = 'flex';
        } else {
            console.error('Photo upload modal not found');
        }
    }

    openCameraCapture() {
        // Use the existing camera modal from detail.ejs
        if (typeof openCameraCapture === 'function') {
            openCameraCapture();
        } else {
            // Fallback to upload modal if camera function not available
            console.warn('Camera functionality not available, falling back to upload modal');
            this.openUploadModal();
        }
    }

    handleFilePreview(event) {
        const files = Array.from(event.target.files || []);
        const preview = document.getElementById('photoPreview');
        const previewGrid = document.getElementById('photoPreviewGrid');
        const previewLabel = document.getElementById('photoPreviewLabel');
        const submitBtn = document.getElementById('uploadPhotoSubmitBtn');

        if (!preview || !previewGrid) return;

        previewGrid.innerHTML = '';

        if (files.length === 0) {
            preview.style.display = 'none';
            if (submitBtn) {
                submitBtn.innerHTML = '<i class="fas fa-upload me-2"></i>Upload Photos';
            }
            return;
        }

        if (previewLabel) {
            previewLabel.textContent = files.length === 1
                ? 'Preview (1 photo)'
                : `Preview (${files.length} photos)`;
        }

        files.slice(0, 12).forEach((file) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = document.createElement('img');
                img.src = e.target.result;
                img.alt = file.name;
                img.title = file.name;
                img.className = 'img-thumbnail';
                img.style.width = '88px';
                img.style.height = '88px';
                img.style.objectFit = 'cover';
                previewGrid.appendChild(img);
            };
            reader.readAsDataURL(file);
        });

        if (files.length > 12) {
            const more = document.createElement('div');
            more.className = 'text-muted small d-flex align-items-center';
            more.textContent = `+${files.length - 12} more`;
            previewGrid.appendChild(more);
        }

        preview.style.display = 'block';
        if (submitBtn) {
            submitBtn.innerHTML = files.length === 1
                ? '<i class="fas fa-upload me-2"></i>Upload Photo'
                : `<i class="fas fa-upload me-2"></i>Upload ${files.length} Photos`;
        }
    }

    async handleUpload() {
        const fileInput = document.getElementById('photoFile');
        const captionInput = document.getElementById('photoCaption');
        const descriptionInput = document.getElementById('photoDescription');
        const photoTypeInput = document.getElementById('photoType');
        const submitBtn = document.getElementById('uploadPhotoSubmitBtn');
        const files = Array.from(fileInput?.files || []);

        if (files.length === 0) {
            this.showError('Please select at least one photo to upload');
            return;
        }

        if (files.length > 25) {
            this.showError('Please select 25 photos or fewer at a time');
            return;
        }

        if (!photoTypeInput) {
            this.showError('Photo type field not found. Please refresh the page.');
            return;
        }

        const oversized = files.filter((file) => file.size > 10 * 1024 * 1024);
        if (oversized.length > 0) {
            this.showError(`These files are over 10MB: ${oversized.map((f) => f.name).join(', ')}`);
            return;
        }

        const formData = new FormData();
        files.forEach((file) => formData.append('photos', file));
        if (captionInput.value) formData.append('caption', captionInput.value);
        if (descriptionInput.value) formData.append('description', descriptionInput.value);
        formData.append('photo_type', photoTypeInput.value);

        // Disable submit button
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin me-2"></i>Uploading ${files.length}...`;
        }

        try {
            const response = await fetch(`/api/events/${this.eventId}/photos`, {
                method: 'POST',
                body: formData,
                credentials: 'same-origin'
            });

            const result = await response.json();

            if (result.success) {
                const count = result.data?.photos?.length || files.length;
                this.showSuccess(count === 1
                    ? 'Photo uploaded successfully!'
                    : `${count} photos uploaded successfully!`);
                this.closeUploadModal();
                this.loadPhotos(this.currentPage);
            } else {
                this.showError('Upload failed: ' + result.message);
            }
        } catch (error) {
            console.error('Upload error:', error);
            this.showError('Upload failed: ' + error.message);
        } finally {
            // Re-enable submit button
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = '<i class="fas fa-upload me-2"></i>Upload Photos';
            }
        }
    }

    closeUploadModal() {
        // Use custom modal instead of Bootstrap modal
        const modal = document.getElementById('photoUploadModal');
        if (modal) {
            modal.style.display = 'none';
        }

        // Reset form
        document.getElementById('photoUploadForm').reset();
        const preview = document.getElementById('photoPreview');
        const previewGrid = document.getElementById('photoPreviewGrid');
        if (preview) preview.style.display = 'none';
        if (previewGrid) previewGrid.innerHTML = '';
    }

    viewPhoto(photoId, caption, description) {
        // Create and show photo viewer modal
        const photo = this.photos.find(p => p.photo_id == photoId);
        if (!photo) return;

        // Escape single quotes and double quotes for HTML content
        const escapedCaption = caption.replace(/'/g, "\\'").replace(/"/g, '\\"');
        const escapedDescription = description.replace(/'/g, "\\'").replace(/"/g, '\\"');

        const modalHTML = `
            <div id="photoViewerModal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.8); z-index: 10000; align-items: center; justify-content: center;">
                <div style="background: white; padding: 2rem; border-radius: 8px; max-width: 90%; max-height: 90%; box-shadow: 0 4px 20px rgba(0,0,0,0.3); overflow: auto;">
                    <div style="display: flex; justify-content: between; align-items: center; margin-bottom: 1rem;">
                        <h3 style="margin: 0; color: var(--primary-black); font-family: 'Playfair Display', Georgia, serif;">${escapedCaption}</h3>
                        <button type="button" class="btn-close" onclick="photoComponent.closePhotoViewer()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer;">&times;</button>
                    </div>
                    <div style="text-align: center;">
                        <img src="/api/photos/${photoId}/file" style="max-width: 100%; max-height: 70vh; object-fit: contain;" alt="${escapedCaption}">
                        ${escapedDescription ? `<p style="margin-top: 1rem; color: var(--secondary-gray);">${escapedDescription}</p>` : ''}
                    </div>
                    <div style="display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1rem;">
                        <button type="button" class="btn-view-details" style="background-color: var(--secondary-gray);" onclick="photoComponent.closePhotoViewer()">
                            <i class="fas fa-times me-2"></i>Close
                        </button>
                        <button type="button" class="btn-view-details" onclick="photoComponent.editPhoto('${photoId}')">
                            <i class="fas fa-edit me-2"></i>Edit
                        </button>
                        <button type="button" class="btn-view-details" style="background-color: #dc3545;" onclick="photoComponent.deletePhoto('${photoId}')">
                            <i class="fas fa-trash me-2"></i>Delete
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Remove existing modal if any
        const existingModal = document.getElementById('photoViewerModal');
        if (existingModal) existingModal.remove();

        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show modal
        const modal = document.getElementById('photoViewerModal');
        if (modal) {
            modal.style.display = 'flex';
        }

        // Clean up when modal is closed
        const closeBtn = modal.querySelector('.btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.closePhotoViewer();
            });
        }
        
        // Also close when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closePhotoViewer();
            }
        });
        
        // Close on escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closePhotoViewer();
            }
        });
    }

    closePhotoViewer() {
        const modal = document.getElementById('photoViewerModal');
        if (modal) {
            modal.remove();
        }
    }

    editPhoto(photoId) {
        this.openEditModal(photoId);
    }

    async openEditModal(photoId) {
        try {
            // Fetch photo data
            const response = await fetch(`/api/photos/${photoId}`);
            const result = await response.json();
            
            if (!result.success) {
                this.showError('Failed to load photo data');
                return;
            }
            
            const photo = result.data.photo;
            this.createEditModal(photo);
        } catch (error) {
            console.error('Error fetching photo:', error);
            this.showError('Failed to load photo data');
        }
    }

    createEditModal(photo) {
        // Remove existing edit modal if it exists
        const existingModal = document.getElementById('photoEditModal');
        if (existingModal) {
            existingModal.remove();
        }

        // Escape single quotes and double quotes for HTML content
        const escapedDescription = (photo.description || '').replace(/'/g, "\\'").replace(/"/g, '\\"');
        const escapedCaption = (photo.caption || '').replace(/'/g, "\\'").replace(/"/g, '\\"');

        // Create edit modal HTML
        const modalHTML = `
            <div id="photoEditModal" style="display: flex; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); z-index: 10000; align-items: center; justify-content: center;">
                <div style="background: white; padding: 20px; border-radius: 8px; max-width: 500px; width: 90%; max-height: 80vh; overflow-y: auto;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h3 style="margin: 0;">Edit Photo</h3>
                        <button id="closeEditModal" style="background: none; border: none; font-size: 24px; cursor: pointer;">&times;</button>
                    </div>
                    
                    <form id="editPhotoForm">
                        <input type="hidden" id="editPhotoId" value="${photo.photo_id}">
                        
                        <div style="margin-bottom: 15px;">
                            <label for="editDescription" style="display: block; margin-bottom: 5px; font-weight: bold;">Description:</label>
                            <textarea id="editDescription" name="description" rows="3" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; resize: vertical;">${escapedDescription}</textarea>
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label for="editCaption" style="display: block; margin-bottom: 5px; font-weight: bold;">Caption:</label>
                            <textarea id="editCaption" name="caption" rows="2" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; resize: vertical;">${escapedCaption}</textarea>
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label for="editPhotoType" style="display: block; margin-bottom: 5px; font-weight: bold;">Photo Type:</label>
                            <select id="editPhotoType" name="photo_type" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                                <option value="individual" ${photo.photo_type === 'individual' ? 'selected' : ''}>Individual Photo</option>
                                <option value="page" ${photo.photo_type === 'page' ? 'selected' : ''}>Page Photo</option>
                            </select>
                        </div>
                        
                        <div style="margin-bottom: 15px;">
                            <label for="editTakenDate" style="display: block; margin-bottom: 5px; font-weight: bold;">Date Taken:</label>
                            <input type="datetime-local" id="editTakenDate" name="taken_date" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;" value="${this.formatDateForInput(photo.taken_date)}">
                        </div>
                        
                        <div style="display: flex; gap: 10px; justify-content: flex-end;">
                            <button type="button" id="cancelEdit" style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
                            <button type="submit" style="padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Save Changes</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        // Add modal to page
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Bind events
        this.bindEditModalEvents();
    }

    formatDateForInput(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:MM
    }

    bindEditModalEvents() {
        const modal = document.getElementById('photoEditModal');
        const closeBtn = document.getElementById('closeEditModal');
        const cancelBtn = document.getElementById('cancelEdit');
        const form = document.getElementById('editPhotoForm');

        // Close modal events
        const closeModal = () => {
            modal.remove();
        };

        closeBtn.addEventListener('click', closeModal);
        cancelBtn.addEventListener('click', closeModal);

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeModal();
            }
        });

        // Form submission
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.savePhotoEdit(form);
        });
    }

    async savePhotoEdit(form) {
        const photoId = document.getElementById('editPhotoId').value;
        const formData = new FormData(form);
        
        const updateData = {
            description: formData.get('description'),
            caption: formData.get('caption'),
            taken_date: formData.get('taken_date'),
            photo_type: formData.get('photo_type')
        };

        try {
            const response = await fetch(`/api/photos/${photoId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });

            const result = await response.json();

            if (result.success) {
                this.showSuccess('Photo updated successfully!');
                document.getElementById('photoEditModal').remove();
                // Reload photos to show updated data
                await this.loadPhotos();
            } else {
                this.showError(result.message || 'Failed to update photo');
            }
        } catch (error) {
            console.error('Error updating photo:', error);
            this.showError('Failed to update photo');
        }
    }

    async deletePhoto(photoId) {
        if (!confirm('Are you sure you want to delete this photo?')) return;

        try {
            const response = await fetch(`/api/photos/${photoId}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.showSuccess('Photo deleted successfully!');
                this.loadPhotos(this.currentPage);
            } else {
                this.showError('Delete failed: ' + result.message);
            }
        } catch (error) {
            console.error('Delete error:', error);
            this.showError('Delete failed: ' + error.message);
        }
    }

    handleSearch() {
        this.loadPhotos(1);
    }

    handleSort() {
        this.displayPhotos();
    }

    handleTypeFilter() {
        this.displayPhotos();
    }

    clearFilters() {
        document.getElementById('photoSearchInput').value = '';
        document.getElementById('photoSortSelect').value = 'newest';
        document.getElementById('photoTypeFilter').value = 'all';
        this.loadPhotos(1);
    }

    updatePhotoCount(count) {
        // Update global photo count if function exists
        if (typeof updatePhotoCount === 'function') {
            updatePhotoCount(count);
        }
    }

    showLoading(show) {
        const loadingIndicator = document.getElementById('photoLoadingIndicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = show ? 'block' : 'none';
        }
    }

    showError(message) {
        // Simple error display - could be enhanced with toast notifications
        alert('Error: ' + message);
    }

    showSuccess(message) {
        // Simple success display - could be enhanced with toast notifications
        alert(message);
    }
}

// Utility function for debouncing
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PhotoComponent;
}
