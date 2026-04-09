

# Plan: Convert to "Idey Buy" — WhatsApp Promotion Marketplace

## Overview
Transform the current "I Dey Buy WhatsApp" group-selling marketplace into **Idey Buy**, a platform connecting small businesses with verified WhatsApp promoters. This is a major pivot affecting database schema, all pages, and core flows.

## What Changes

### 1. Database Migration (New & Altered Tables)

**New tables:**
- `promoter_profiles` — brand name, bio, whatsapp_contact, is_verified, verification_status (pending/approved/rejected), engagement_score, availability_days, availability_times, total_orders, avg_rating
- `promoter_groups` — promoter_id, group_name, niche, members_count, avg_views, avg_replies, price_per_post, proof_screenshots (text array), tags (text array)
- `bookings` — business_id, promoter_id, group_id, ad_content, ad_image_url, status (pending/approved/posted/disputed/completed), amount, commission, escrow_released, created_at
- `reviews` — booking_id, business_id, promoter_id, rating (1-5), comment
- `promotion_templates` — title, category, content, created_by (admin)
- `niche_tags` — name, slug (predefined tags for filtering)

**Alter existing:**
- `profiles` — add `user_type` column (business/promoter/both), `business_name`, `is_promoter`
- `app_role` enum — add `'promoter'` value

**Reuse existing:** `categories` (repurpose as niches), `conversations`, `messages`, `notifications`, `credit_transactions`, `admin_settings`, `sliders`, `platform_ads`

### 2. New User Roles & Auth Updates
- Users choose role on signup: **Business** or **Promoter**
- Promoters must apply → admin approves → "Verified" badge
- Update `AuthContext` with `isPromoter`, `userType`, promoter profile data

### 3. New Pages

| Page | Purpose |
|------|---------|
| `/promoters` | Marketplace browse — search/filter promoters by niche, price, engagement, rating |
| `/promoter/:id` | Promoter public profile — groups, ratings, engagement score, book button |
| `/promoter/dashboard` | Promoter's own dashboard — manage groups, view bookings, earnings |
| `/promoter/apply` | Application form with proof uploads |
| `/book/:groupId` | 3-step booking flow: select group → upload ad content → confirm & pay |
| `/bookings` | Business view of their bookings with status tracking |
| `/campaign` | Bulk promotion — select multiple promoters/groups, launch one campaign |
| `/templates` | Browse promotion templates |

**Repurpose existing pages:**
- `LandingPage` → Rewrite for Idey Buy branding and SEO
- `HomePage` → Show featured promoters, top niches, recent activity
- `AdminDashboard` → Add tabs: Promoter Approvals, Bookings, Templates, Commission settings
- `ProfilePage` → Show business or promoter profile based on user type
- `CreateListing` → Becomes "Add WhatsApp Group" for promoters
- `WalletPage` → Keep as-is (credit system stays)

### 4. Engagement Score System
Calculated from promoter_groups data:
- High: avg_views > 500 & avg_replies > 50
- Medium: avg_views > 100
- Low: everything else
Displayed as badges on promoter cards

### 5. Escrow Payment Flow
1. Business books → credits deducted, booking status = "pending"
2. Promoter accepts → status = "approved"
3. Promoter posts ad → status = "posted" (uploads proof)
4. Business confirms OR auto-release after 48h → credits released to promoter minus commission
5. Dispute option available before release

### 6. Rating & Review System
- After booking completes, business can leave 1-5 star rating + comment
- Average rating shown on promoter profile and cards
- Reviews listed on promoter detail page

### 7. Featured Listings (Monetization)
- Promoters pay credits to appear at top of search
- Admin sets featured cost in settings
- Commission percentage configurable by admin

### 8. Bulk Promotion / Campaign
- Business selects multiple groups across promoters
- Single ad content applied to all
- Creates multiple bookings in one transaction

### 9. Promotion Templates (Admin-managed)
- Admin creates reusable ad message templates
- Categories: Product Sales, Discount Offers, Urgent Promos, Event Announcements
- Businesses can use/customize when booking

### 10. UI/UX Overhaul
- Fiverr/Upwork-style marketplace cards showing: name, niche tags, price, rating stars, engagement badge
- Mobile-first (360px primary viewport)
- Keep existing theme system (Lagos Gold, Naija Pride, Midnight Dark)
- Promoter cards with gradient badges and trust indicators

### 11. Landing Page SEO
- Rewrite with Idey Buy branding
- JSON-LD structured data for marketplace
- Hero: "Find Trusted WhatsApp Promoters for Your Business"
- Social proof section, how-it-works steps, CTA

### 12. Admin Dashboard Additions
- **Promoter Approvals tab**: approve/reject with verification badge control
- **Bookings tab**: monitor all transactions, handle disputes
- **Templates tab**: CRUD promotion templates
- **Settings**: commission %, escrow auto-release hours, featured cost

## Technical Notes
- Existing GGD Ad Network integration stays as-is
- Existing chat system reused for business-promoter communication
- PWA/install prompt stays
- WhatsApp tools page stays (useful for businesses)
- All existing credit/wallet infrastructure reused for escrow

## Implementation Order
1. Database migration (new tables, altered columns)
2. Auth & role updates (promoter role, signup flow)
3. Promoter profile & group management pages
4. Marketplace browse & filter page
5. Booking flow with escrow
6. Rating & review system
7. Admin dashboard updates (approvals, templates, settings)
8. Landing page rewrite
9. Home page redesign
10. Bulk campaign feature
11. Featured listings for promoters

