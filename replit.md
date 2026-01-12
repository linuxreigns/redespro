# Redes Pro - Social Media Marketing Manager

## Overview

Redes Pro is a SaaS platform for automated social media management, specifically designed for small businesses in Latin America. The application provides AI-powered marketing recommendations, content scheduling for Instagram and Facebook, weekly reporting, and subscription billing. It's built as a Progressive Web App (PWA) with offline capabilities and can be installed as a native app on mobile devices.

Key features include:
- 30-day free trial with automatic subscription prompts
- AI-powered content generation with OpenAI (GPT-4o-mini)
- File upload for images and videos (Replit Object Storage)
- 6-step personalized onboarding flow
- Dashboard with KPIs and social media analytics
- Weekly marketing plan with automatic content distribution
- Visual weekly calendar with day navigation for scheduling posts
- AI-powered recommendations based on performance analysis
- Weekly reports with Recharts visualizations (engagement, reach, platform distribution)
- Subscription plans (Starter $49/Pro $99) with WooCommerce payment integration
- Instagram and Facebook connection flow via Meta OAuth

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: Next.js 16 with App Router and React 19
- **Language**: TypeScript with strict mode enabled
- **Styling**: Tailwind CSS v4 with custom design tokens using OKLCH color space
- **UI Components**: shadcn/ui component library built on Radix UI primitives (60+ components)
- **State Management**: React Context API for global state (OnboardingContext)
- **Form Handling**: React Hook Form with Zod validation
- **Charts**: Recharts for data visualization

### Backend Architecture
- **Server**: Custom Express.js server wrapping Next.js (`server/index.ts`)
- **API Routes**: Express handles authentication routes, Next.js handles page routing
- **Authentication**: Replit Auth integration with Passport.js and session management
- **Database ORM**: Drizzle ORM configured for PostgreSQL

### PWA Implementation
- **Service Worker**: Cache-first strategy for offline support (`public/sw.js`)
- **Manifest**: Full PWA manifest with icons and app metadata
- **Installation**: Installable as native app on mobile devices

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Client Persistence**: LocalStorage for onboarding data and preferences

### Authentication Flow
- Replit Auth integration for user authentication
- Session-based authentication with secure cookies
- AuthGuard component protects authenticated routes
- Login redirects through `/api/login` endpoint

### Page Structure (App Router)
```
app/
├── page.tsx              # Landing/redirect based on auth state
├── onboarding/           # 6-step personalization wizard
├── dashboard/            # KPIs and metrics overview
├── plan/                 # Weekly marketing plan
├── calendario/           # Post scheduling calendar
├── recomendaciones/      # AI recommendations
├── reportes/             # Weekly performance reports
├── facturacion/          # Subscription and billing
└── conectar-redes/       # Social media connection flow
```

## External Dependencies

### Third-Party Services
- **Vercel Analytics**: Application analytics and performance monitoring
- **WooCommerce**: Subscription payment integration with 4 products:
  - Product ID 3387: Plan Starter Mensual ($49/mes)
  - Product ID 3389: Plan Pro Mensual ($99/mes)
  - Product ID 3390: Plan Starter Anual ($490/año)
  - Product ID 3391: Plan Pro Anual ($990/año)
- **Meta APIs**: Instagram and Facebook connection via OAuth 2.0

### WooCommerce Webhook Integration
- **Webhook endpoint**: POST /api/webhooks/woocommerce
- **Secret**: WC_WEBHOOK_SECRET (stored in Replit secrets)
- **Events handled**: order.created, order.updated
- **Status mapping**: completed/processing → active, cancelled/refunded → cancelled, on-hold → on_hold

### Database
- **PostgreSQL**: Primary database accessed through Drizzle ORM
- **Connection**: Requires `DATABASE_URL` environment variable

### Authentication
- **Replit Auth**: User authentication service
- **Passport.js**: Authentication middleware
- **express-session**: Session management with PostgreSQL store

### AI Content Generation
- **OpenAI Integration**: Uses GPT-4o-mini for content creation
- **Features**: 
  - Automatic caption generation for Instagram/Facebook
  - Long-form post generation
  - Story text generation
  - Configurable tone (professional/friendly)
  - Optional hashtags and emoji inclusion
  - Contextual generation based on business profile
- **API Endpoint**: POST `/api/ai/generate-content`
- **Component**: `AIContentGenerator` with dialog UI for content generation

### AI Image Generation
- **DALL-E 3 Integration**: Generates images for social media posts
- **Features**:
  - Automatic image generation based on business type and description
  - Context-aware generation using post content
  - Style options (professional, casual, artistic, minimalist)
  - Size options (1024x1024, 1024x1792, 1792x1024)
  - Images stored in Replit Object Storage
- **API Endpoint**: POST `/api/ai/generate-image`
- **Component**: Integrated in `CreatePostDialog` with "Generar imagen con IA" button
- **Files**: `server/ai/imageGenerator.ts`

### File Upload & Storage
- **Backend**: Replit Object Storage (Google Cloud Storage)
- **Frontend**: Custom FileUpload component with drag-and-drop
- **Supported Types**: Images (JPEG, PNG, GIF, WebP) and Videos (MP4, MOV)
- **Max File Size**: 50MB
- **Features**:
  - User-authenticated uploads
  - Media gallery preview
  - Multiple file upload support
  - Integrated in Plan page for business materials
- **API Endpoints**: 
  - POST `/api/upload` - Upload files
  - GET `/uploads/:userId/:filename` - Retrieve files

### Real Social Media Data Integration
- **Meta Graph API v21.0**: Fetches real Instagram and Facebook data
- **Instagram Metrics**: Followers, reach, impressions, profile views, engagement rate, recent posts
- **Facebook Metrics**: Page likes, followers, impressions, post engagements, recent posts
- **Data Flow**: Connection tokens stored → API calls fetch real data → Dashboard displays live metrics
- **Components**:
  - `server/meta/insightsService.ts` - Backend service for Meta API calls
  - `hooks/use-social-insights.ts` - React hook for fetching insights
- **API Endpoint**: GET `/api/social/insights` - Returns combined Instagram/Facebook metrics
- **Features**:
  - Real-time data refresh
  - Fallback to demo data when not connected
  - Dashboard, Reports, and Recommendations show real data when available

### Automatic Publishing System
- **Publishing Service**: `server/meta/publishService.ts` - Handles Instagram and Facebook publishing
- **Instagram Publishing**: Uses Container API (upload media → create container → publish)
- **Facebook Publishing**: Direct posting to page feed or photos endpoint
- **Scheduled Posts**: Stored in `scheduled_posts` database table
- **Auto-processing**: Server checks for scheduled posts every minute
- **API Endpoints**:
  - GET `/api/posts` - List user's posts
  - POST `/api/posts` - Create new post (draft or scheduled)
  - PUT `/api/posts/:id` - Update post content/schedule
  - DELETE `/api/posts/:id` - Delete post
  - POST `/api/posts/:id/publish` - Immediately publish a post
- **Components**:
  - `hooks/use-posts.ts` - React hook for post management
  - `components/create-post-dialog.tsx` - UI for creating posts
  - `app/calendario/page.tsx` - Calendar view with post management

### Meta OAuth Integration

#### Configuration Requirements
1. **Meta Developer Console Setup**:
   - Create app at [developers.facebook.com](https://developers.facebook.com)
   - App type: "Business"
   - Add products: Facebook Login for Business, Instagram Graph API, Pages API

2. **OAuth Redirect URIs** (configure in Meta Developer Console):
   - `https://YOUR_DOMAIN/api/auth/instagram/callback`
   - `https://YOUR_DOMAIN/api/auth/facebook/callback`

3. **Required Permissions** (request in App Review):
   - Instagram: `instagram_basic`, `instagram_content_publish`, `instagram_manage_comments`, `instagram_manage_insights`, `pages_show_list`, `pages_read_engagement`, `business_management`
   - Facebook: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `pages_read_user_content`, `business_management`

4. **Environment Variables**:
   - `META_APP_ID`: Facebook App ID
   - `META_APP_SECRET`: Facebook App Secret
   - `TOKEN_ENCRYPTION_KEY`: 64-character hex key for encrypting tokens at rest

#### OAuth Flow
1. User clicks "Connect Instagram/Facebook" → redirects to `/api/auth/{platform}/connect`
2. Server generates OAuth URL with state (CSRF protection) → redirects to Facebook
3. User authorizes permissions → Facebook redirects to callback with code
4. Server exchanges code for short-lived token → exchanges for long-lived token (60 days)
5. For Instagram: fetches page access token and Instagram Business Account ID
6. Tokens encrypted with AES-256-GCM before storing in database
7. User redirected back to `/conectar-redes` with success message

#### Key Files
- `server/meta/oauthHandler.ts` - OAuth flow, token exchange, connection storage
- `server/meta/insightsService.ts` - Fetch metrics from Instagram/Facebook
- `server/meta/publishService.ts` - Publish posts to platforms
- `server/utils/encryption.ts` - Token encryption/decryption utilities
- `app/conectar-redes/page.tsx` - Connection UI

### Security Implementation

#### CSRF Protection
- Double Submit Cookie pattern with `X-CSRF-Token` header
- Token endpoint: GET `/api/csrf-token` (sets HttpOnly cookie + returns token)
- All POST/PUT/DELETE endpoints verify CSRF token
- Frontend uses `csrfFetch()` helper from `hooks/use-csrf.ts`

#### Rate Limiting
- Auth endpoints: 100 requests per 15 minutes per IP
- AI content generation: 10 requests per minute per IP
- File uploads: 20 requests per minute per IP

#### File Upload Security
- MIME type validation (images: JPEG, PNG, GIF, WebP; videos: MP4, MOV)
- Extension whitelist enforcement
- 50MB file size limit

#### XSS Prevention
- Server-side content sanitization before storing in database
- HTML entities escaped in user-generated content

#### Token Security
- Meta OAuth tokens encrypted at rest using AES-256-GCM
- Encryption key derived from `TOKEN_ENCRYPTION_KEY` environment variable
- Tokens decrypted only when needed for API calls

### Key npm Packages
- `next`: 16.0.10 - React framework
- `react`: 19.2.0 - UI library
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@radix-ui/*`: Accessible UI primitives
- `tailwindcss`: Utility-first CSS framework
- `recharts`: Charting library
- `date-fns`: Date manipulation
- `zod`: Schema validation
- `openai`: Official OpenAI API client for content generation
- `express-rate-limit`: Rate limiting middleware
- `cookie-parser`: Cookie parsing for CSRF protection