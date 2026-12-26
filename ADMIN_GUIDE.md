# Thanksgiving Site Admin Guide

This guide is for managing the Maguire Thanksgiving website year over year.

## Quick Reference

| Item | Value |
|------|-------|
| **Admin Account** | `bibo85@yahoo.com` (username: `maguirethanksgivings`) |
| **Production URL** | https://thanksgiving-prod-production.up.railway.app |
| **GitHub Repo** | https://github.com/maguirebob/thanksgiving |
| **Management Tool** | Grok Build (Cursor Cloud Agents) |

---

## Where Everything Is Stored

### 1. Code Repository (GitHub)
- **URL**: https://github.com/maguirebob/thanksgiving
- **Branches**: 
  - `main` - Production code (auto-deploys to Railway)
  - `dev` - Development branch
  - `test` - Testing branch
- **Workflow**: Changes go `dev` → `test` → `main`

### 2. Application Hosting (Railway)
- **Dashboard**: https://railway.app
- **Project**: Thanksgiving-Prod
- **Services**:
  - `Thanksgiving-Prod` - The Node.js/Express application
  - `Postgres` - PostgreSQL database
- **Auto-deploy**: Pushing to `main` branch triggers automatic deployment

### 3. Database (PostgreSQL on Railway)
- **Host**: `switchback.proxy.rlwy.net`
- **Port**: `51419`
- **Database**: `railway`
- **User**: `postgres`
- **Connection** (for external tools):
  ```
  postgresql://postgres:[PASSWORD]@switchback.proxy.rlwy.net:51419/railway
  ```
- **Tables**: Events, Photos, BlogPosts, Recipes, Users, Menus, etc.

### 4. Image Storage (AWS S3)
- **Bucket**: `thanksgiving-images-prod`
- **Region**: `us-east-1`
- **Base URL**: https://thanksgiving-images-prod.s3.us-east-1.amazonaws.com
- **Folders**:
  - `/photos/` - Event photos
  - `/menus/` - Menu images
  - `/blogs/` - Blog post images
  - `/scrapbooks/` - Scrapbook images
  - `/backups/` - Database and site backups
  - `/recipe-pdfs/` - Recipe PDF files

### 5. Management (Grok Build / Cursor)
- **URL**: https://cursor.com/agents
- Use Grok Build Cloud Agents to:
  - Make code changes
  - Run database migrations
  - Create backups
  - Deploy updates
  - Troubleshoot issues

---

## Annual Tasks

### Before Thanksgiving: Add the New Year's Menu

1. **Login to the site** at https://thanksgiving-prod-production.up.railway.app
2. **Go to Admin** → **Events**
3. **Create a new Event** for the year (e.g., 2027)
   - Set the date
   - Add location/description
4. **Go to Admin** → **Menus**
5. **Add Menu** for the new event
   - Upload the menu image (scanned or photographed)
   - Link it to the event year
6. **Optional**: Add recipes, photos, blog posts as content becomes available

### After Thanksgiving: Add Photos & Content

1. **Upload Photos**: Admin → Photos → Add Photos
   - Select the event year
   - Upload images (they go to S3 automatically)
2. **Add Blog Posts**: Admin → Blog Posts → New Post
   - Tag with "Summary" to show on menu detail page
   - Add images to blogs for gallery display
3. **Create Backups** (see below)

---

## Backup Procedures

### Using Grok Build (Recommended)

Open a Grok Build agent and ask:
> "Do a backup of the database and image content and save it to S3"

The agent will:
1. Export the PostgreSQL database
2. Sync all S3 images
3. Create a timestamped archive
4. Upload to `s3://thanksgiving-images-prod/backups/`

### Manual Backup (if needed)

**Database backup:**
```bash
PGPASSWORD="[PASSWORD]" pg_dump -h switchback.proxy.rlwy.net -p 51419 -U postgres -d railway -F c -f backup_$(date +%Y%m%d).dump
```

**S3 images backup:**
```bash
aws s3 sync s3://thanksgiving-images-prod ./backup_images/
```

### Existing Backups

View backups in S3:
```bash
aws s3 ls s3://thanksgiving-images-prod/backups/
```

---

## Common Tasks via Grok Build

### Making Code Changes
1. Go to https://cursor.com/agents
2. Start a new agent on the `maguirebob/thanksgiving` repo
3. Describe what you want changed
4. The agent will create a PR, test, and deploy

### Database Queries
Ask the agent to run queries, for example:
> "How many photos are in the database for 2026?"
> "List all blog posts tagged as Summary"

### Troubleshooting
Ask the agent:
> "Why isn't [feature] working?"
> "Check the Railway deployment logs"

---

## Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | EJS templates, Bootstrap 5, vanilla JavaScript |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL (Prisma ORM) |
| Image Storage | AWS S3 |
| Hosting | Railway |
| Code Repository | GitHub |
| CI/CD | Railway auto-deploy on push to main |

---

## Credentials & Access

### Railway
- Access via https://railway.app with your account
- Project token (for CLI/agents): Store securely, do not commit to code

### AWS S3
- Credentials are stored in Railway environment variables
- `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`

### Database
- Password is in Railway's Postgres service variables
- Use `DATABASE_PUBLIC_URL` for external connections

---

## Troubleshooting

### Site is down
1. Check Railway dashboard for deployment status
2. Check Railway logs for errors
3. Ask Grok Build agent to investigate

### Images not loading
1. Check S3 bucket permissions
2. Verify `S3_BASE_URL` environment variable
3. Check if image exists in S3

### Database connection issues
1. Verify `DATABASE_URL` in Railway variables
2. Check if Postgres service is running
3. Try the public URL for external connections

---

## Contact & Resources

- **GitHub Issues**: https://github.com/maguirebob/thanksgiving/issues
- **Railway Status**: https://status.railway.app
- **AWS Status**: https://status.aws.amazon.com

---

*Last updated: December 2026*
