

## Plan: Cleanup, Promoter Visibility Fix, Profile Pictures & Polish

### 1. Remove Legacy Group-Selling System
The old `group_listings` flow is broken and confuses the new marketplace pivot. Remove:
- **Pages:** `CreateListing.tsx`, `EditListing.tsx`, `ListingDetail.tsx`, `ExplorePage.tsx`, `HomePage.tsx` (old version), `SavedScripts.tsx` references
- **Components:** `ListingCard.tsx`, `HomeSlider.tsx` (if listing-tied), `HeroSection.tsx` (old)
- **Routes in `App.tsx`:** `/explore`, `/listing/:id`, `/create-listing`, `/edit-listing/:id`
- **DB:** Drop `group_listings` table + related trigger `notify_sponsored_listing` + `share_earnings` table
- Keep `categories` (reused as niches) and all marketplace tables

### 2. Fix Promoter Booking Visibility
**Problem:** Promoters can't see bookings from businesses on their dashboard.
**Root cause to verify:** The bookings query in `PromoterDashboard.tsx` likely filters by `promoter_id = user.id` but `bookings.promoter_id` references `promoter_profiles.id` (not user_id).
**Fix:** Update query to first get `promoter_profile.id` for current user, then fetch bookings where `promoter_id = profile.id`. Also join group + business profile data to display ad content, flyer, link, business name, and avatar.

### 3. Profile Picture Upload for All Users
- Add avatar upload section to `ProfilePage.tsx` (using existing `avatars` bucket)
- When user applies as promoter in `PromoterApply.tsx`, auto-prefill avatar from `profiles.avatar_url` instead of separate upload
- Display avatar in `TopBar`, throughout marketplace, in chat, and on bookings

### 4. Enhanced Admin Management
Add to `AdminDashboard.tsx`:
- **User Management tab:** list all users, view profile, suspend/promote to admin/promoter, adjust credit balance
- **Bookings tab improvements:** filter by status, force-release escrow, refund, view full details (flyer, link, content)
- **Promoter management:** revoke verification, edit promoter profile, view their groups and earnings
- **Quick stats dashboard:** total users, active promoters, pending bookings, total escrow held, revenue

### 5. Onboarding Guides
- **Business onboarding:** First-time modal/banner on `HomePage.tsx` → "How to Book a Promotion" 4-step walkthrough (Browse → Select groups → Upload ad → Track)
- **Promoter onboarding:** Banner on `PromoterDashboard.tsx` → "How to Earn" guide (Set up profile → Add groups → Get bookings → Deliver → Get paid)
- **Help section:** New "How It Works" cards on landing page, dismissible help tips throughout

### 6. Animations & Polish
Add throughout app using existing Tailwind animations:
- `animate-fade-in` on page transitions and card grids
- `hover-scale` on promoter cards, buttons, CTAs
- `animate-scale-in` on modals, toasts
- Stagger card entrance with delays
- Smooth transitions on theme switching, navigation
- Loading skeletons instead of blank states
- Subtle pulse on featured/verified badges

### Files Affected
**Delete:** `CreateListing.tsx`, `EditListing.tsx`, `ListingDetail.tsx`, `ExplorePage.tsx`, `ListingCard.tsx`, `HeroSection.tsx`, `SavedScripts.tsx`
**Edit:** `App.tsx`, `PromoterDashboard.tsx`, `ProfilePage.tsx`, `PromoterApply.tsx`, `AdminDashboard.tsx`, `HomePage.tsx`, `LandingPage.tsx`, `BookingsPage.tsx`, themed nav components, `index.css`
**Create:** `OnboardingGuide.tsx`, `UserManagementTab.tsx`, `AdminStats.tsx`
**DB Migration:** Drop `group_listings`, `share_earnings`, related triggers

### Implementation Order
1. DB migration (drop old tables/triggers)
2. Remove old pages/components and routes
3. Fix promoter booking visibility query
4. Profile picture upload on ProfilePage + sync to promoter
5. Enhanced admin dashboard (user mgmt, stats, booking controls)
6. Onboarding guides for business + promoter
7. Animations and polish pass

