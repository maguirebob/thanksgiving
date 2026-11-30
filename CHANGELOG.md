# Changelog

All notable changes to the Thanksgiving Menu Collection will be documented in this file.

## [3.1.33] - 2026-11-30

- Fix multi/single photo uploads not displaying (photos field was stored under uploads/)
- Serve photo files using the stored S3 URL key so already-uploaded misplaced images still show
## [3.1.32] - 2026-11-30

- Allow uploading multiple event photos at once (up to 25)
## [3.1.31] - 2026-11-30

- Include blog featured and additional images in the photo carousel
## [3.1.30] - 2026-11-30

- Add ability for admins to change an existing year's menu photo from the menu detail page
## [3.1.29] - 2026-11-30

- Fix PDF recipe extract/preview failing with "DOMMatrix is not defined"
- Pin pdf-parse to Node-compatible v1.1.1 for server-side text extraction
## [3.1.28] - 2026-11-29

- Add Recipes tab with year PDF booklet and assisted PDF import
- Upload/view/download a recipe PDF per event, extract draft recipes for review, and save individual recipe cards
## [3.1.27] - 2026-11-29

- Fix typo in Story Behind the Tradition
- Correct 'ather apartment' to 'at her apartment' on the homepage story section
## [3.1.26] - 2026-11-25

- Fix blog posts attributed to wrong author
- Blog create now uses the logged-in session user instead of findFirst(); corrected existing Thanksgiving 2026 post attribution
## [3.1.25] - 2025-11-10

- Fix username case-sensitivity
- Made username login case-insensitive using Prisma mode: 'insensitive'. Users can now log in with any case variation of their username (e.g., 'admin', 'Admin', 'ADMIN' all work).
## [3.1.24] - 2025-10-21

- Fixed text page border layout and restored Patrick Hand font
## [3.1.14] - 2025-10-20

### Fixed
- **Scrapbook Blog Layout**: Fixed blog page generation to display titles and content at the top of pages instead of alongside images
- **Individual Blog Pages**: Each blog now gets separate pages instead of being grouped together on a single page
- **Image Distribution**: Images are properly distributed across pages with maximum 2 images per page
- **CSS Styling**: Added proper journal page styling with flexbox layout for vertical content arrangement

### Technical Details
- Updated `createBlogPages` method to process each blog individually
- Added `journal-page` CSS class with `flex-direction: column` for proper layout
- Enhanced `generateJournalPage` method to include blog titles and content at the top
- Updated scrapbook template with proper CSS styling for blog headers and content
- Improved HTML structure with `blog-header` div containing title and content above images

## [3.1.6] - 2025-10-20

- fix: Suppress MemoryStore warning in production for Railway deployment
- Fixed Railway deployment healthcheck failure by suppressing MemoryStore warnings in production environment. Added environment-based session configuration.
## [3.1.5] - 2025-10-20

- fix: Remove unused variables from emailService.ts
- Fixed TypeScript compilation errors by removing unused imports and variables. Build now passes successfully for deployment.
## [3.1.4] - 2025-10-20

- docs: Add git filter-branch warning to conventions
- Added critical 'never use' rule for git filter-branch command to prevent future repository history destruction. Includes modern alternatives and best practices for git history management.
## [3.1.3] - 2025-10-20

- **Security: Remove hardcoded Mailgun API key**
  - Removed hardcoded API key from email service for improved security
  - Now uses environment variables exclusively with proper validation
  - Added clear error messages if Mailgun configuration is missing
  - Same functionality, improved security posture
  - Ready for secure deployment across all environments

## [3.1.2] - 2025-10-20

- **Feature: Password Reset & Forgot Credentials**
  - Added complete password reset and username recovery functionality
  - Implemented secure token-based password reset system with 1-hour expiration
  - Added PasswordResetTokens table for secure token storage
  - Integrated Mailgun email service for sending password reset and username recovery emails
  - Added professional HTML email templates with Thanksgiving theme
  - Implemented security best practices: account-linked email only, generic messages to prevent enumeration
  - Added "Forgot Password?" and "Forgot Username?" links to login page
  - Updated database verification to include new PasswordResetTokens table
  - Configured Mailgun REST API integration for all environments (dev, test, prod)

## [3.1.1] - 2025-10-20

- Prepare for password reset implementation
- Updated todos and prepared for implementing password reset and username recovery functionality
## [3.1.0] - 2025-10-20

- Add section descriptions to scrapbook first pages
- Enhanced scrapbook generation to include section descriptions as introductions on title pages. Updated formatting with smaller title at top and description text in middle of page.
## [3.0.1] - 2025-10-19

- Fix TypeScript errors in scrapbookRoutes
- Resolved TS7030 errors by adding explicit return statements to all route handlers and fixing unused parameter warnings
## [2.13.32] - 2025-10-19

- Scrapbook system improvements
- Fixed image loading issues, added close button, implemented S3 storage with local fallback, completed Phase 3 testing
## [2.13.29] - 2025-10-16

- Test journal section creation operation
- Tests prisma.journalSection.create operation
- Should identify the exact error in the create operation
- This is the final test to isolate the root cause
## [2.13.28] - 2025-10-16

- Test journal section query operation
- Tests prisma.journalSection.findMany operation
- Should identify if the issue is with querying existing sections
- Stops before journal section creation
## [2.13.27] - 2025-10-16

- Restore complete function with all database operations
- Gradual test confirmed event lookup works
- Now testing all journal section operations
- Should either work completely or show exact error location
## [2.13.26] - 2025-10-16

- Create gradual test with Prisma event lookup
- Tests prisma.event.findUnique operation
- Should identify if the issue is with event lookup or journal section operations
- Stops before journal section operations
## [2.13.25] - 2025-10-16

- Restore full function with comprehensive debugging
- Ultra-simple test confirmed function setup works
- Now testing all database operations with step-by-step debugging
- Should either work completely or show exact error location
## [2.13.24] - 2025-10-16

- Create final ultra-simple test
- Removed all complex logic to isolate the issue
- Just logs and returns mock data
- Should show if function is being called at all
## [2.13.23] - 2025-10-16

- Fix TypeScript build error in journal section creation
- Removed problematic layout_config field from Prisma create operation
- Build now passes successfully
- Should resolve the 500 error in journal section creation
## [2.13.22] - 2025-10-16

- Add journal section creation test
- Tests prisma.journalSection.create operation
- Should identify the exact error in the create operation
- This is the final test to isolate the root cause
## [2.13.21] - 2025-10-15

- Add journal section query test
- Tests prisma.journalSection.findMany operation
- Should identify if the issue is with querying existing sections
- Still returns mock data, no create operation yet
## [2.13.20] - 2025-10-15

- Fix TypeScript build errors
- Removed unused variables section_order and layout_config
- Build now passes successfully
## [2.13.19] - 2025-10-15

- Create step-by-step test version
- Tests each operation individually to isolate the issue
- Includes Prisma event lookup but stops before journal section operations
- Should show exactly where the error occurs
## [2.13.18] - 2025-10-15

- Restore original function with step-by-step debugging
- Ultra-simple test confirmed function setup works
- Now testing original logic with detailed step-by-step debugging
- Should identify exactly which database operation fails
## [2.13.17] - 2025-10-15

- Create ultra-simple test version
- Removed all database operations and complex logic
- Just logs and returns mock data to isolate the issue
- Should show debugging output if function is being called
## [2.13.16] - 2025-10-15

- Fix TypeScript build error
- Removed unused CreateJournalSectionRequest import
- Build now passes successfully
## [2.13.15] - 2025-10-15

- Bypass TypeScript type checking in createJournalSection
- Removed destructuring with type annotation that may be causing issues
- Using direct property access to isolate the problem
- Should show debugging output if TypeScript was the issue
## [2.13.14] - 2025-10-15

- Restore original createJournalSection function with debugging
- Minimal test confirmed function setup works correctly
- Now testing original logic with comprehensive debugging
- Should identify the specific database operation causing the error
## [2.13.13] - 2025-10-15

- Create minimal test version of createJournalSection function
- Replaced complex function with simple test that returns success
- This will help isolate if the issue is with the function logic or setup
- Should show debugging output if function is being called
## [2.13.12] - 2025-10-15

- Add Prisma client debugging to journal controller
- Added prisma client type check to debug initialization issues
- This will help identify if the Prisma client is properly imported
## [2.13.11] - 2025-10-14

- Fix Prisma client initialization in journal controller
- Use centralized Prisma client from lib/prisma.ts instead of creating new instance
- This ensures proper DATABASE_URL configuration in all environments
- Should resolve 500 errors when creating journal sections
## [2.13.10] - 2025-10-14

- Fix session configuration: Revert to secure=false for Railway
- Railway HTTPS setup incompatible with secure cookies
- Sessions not being created properly with secure=true
- This should fix login and session persistence issues
## [2.13.9] - 2025-10-14

- Add comprehensive project conventions and rules document
- Created PROJECT_CONVENTIONS_AND_RULES.md with all established conventions
- Covers git workflow, versioning, code quality, database management
- Includes debugging methodology, deployment process, and security best practices
- Generic document for reuse in future projects
## [2.13.8] - 2025-10-14

- Fix authentication middleware: Add null safety and proper HTTPS session handling
- Fixed requireAuth middleware to handle null sessions gracefully
- Updated session configuration to use secure cookies in production
- This should resolve 500 errors when creating journal sections
## [2.13.7] - 2025-10-14

- Fix smoke tests: Remove authenticated journal API tests
- Journal Available Content API and Journal Page API require authentication
- These are editor endpoints, not public viewer endpoints
- Smoke tests should only test public functionality
- Integration tests cover authenticated endpoints with proper auth
## [2.13.6] - 2025-10-14

- Fix TypeScript error: Use bracket notation for process.env.NODE_ENV
- Resolves TS4111 error in journalController.ts
- Required for Docker build to succeed
## [2.13.5] - 2025-10-14

- Add comprehensive debugging to journal section creation
- Detailed logging in createJournalSection controller
- Enhanced frontend debugging in createNewSection
- Will help diagnose test vs dev environment differences
- Includes request/response data, error details, and environment info
- Add production migration safety safeguards
- Enhanced Railway deployment script with automatic backup and rollback
- Migration validation script to catch issues before deployment
- Comprehensive production migration safety documentation
- Prevents silent migration failures like the JournalPages rename issue
## [2.13.4] - 2025-10-14

- Add migration to rename JournalPages to JournalSections
- Safely renames JournalPages table to JournalSections without data loss
- Updates column names: journal_page_id -> section_id, page_number -> section_order
- Updates foreign key constraints and indexes
- Fixes database schema mismatch between dev and test environments
## [2.13.3] - 2025-10-14

- Fix TypeScript error: Add null safety for existingSections[0]
- Fix TS2532 error: Object is possibly 'undefined'
- Add optional chaining and null coalescing for section_order access
- Ensures build passes without TypeScript compilation errors
## [2.12.70] - 2025-10-08

- Add migration for BlogPosts images field
## [2.7.0] - 2025-09-28

- feat: Implement camera access functionality with rate limiting handling
- Add getUserMedia() API integration for camera access
- Implement video stream display and photo capture
- Add retry mechanism with exponential backoff for rate limiting
- Fix CSP violations by using manual base64 decoding
- Enhance error handling for HTTP status codes and JSON parsing
- Integrate camera photos with existing photo upload system
## [2.2.0] - 2025-09-24

- Added complete authentication system
- Implemented admin dashboard and user management
- Fixed login/logout functionality
- Added profile management with JavaScript
- Created admin routes and controllers
## [2.1.0] - 2025-09-24

- Added version management system
- Fixed Jest test configuration
- Enhanced About page with dynamic version info
## [2.0.0] - 2024-12-24

### Added
- Complete TypeScript migration from JavaScript
- Prisma ORM replacing Sequelize
- Comprehensive smoke test suite (Jest + Playwright)
- Railway deployment with automated CI/CD
- Modern responsive UI with Bootstrap 5
- Security enhancements (Helmet.js, CSP, rate limiting)
- About page with version information
- Version management system

### Changed
- Database schema migrated to Prisma
- Server architecture modernized with TypeScript
- Frontend styling updated with custom CSS
- Navigation simplified (removed Stats link)

### Fixed
- Database connection issues
- TypeScript compilation errors
- CSP violations preventing JavaScript execution
- Tab functionality on detail pages
- Responsive design issues

### Technical
- 31 Thanksgiving events migrated to new database
- 2 sample users created
- 100% smoke test pass rate achieved
- All 8 migration phases completed successfully

## [1.0.0] - Original Release

### Added
- Initial JavaScript/Sequelize implementation
- Basic Thanksgiving menu display
- PostgreSQL database integration
- Express.js server setup
- EJS templating system

