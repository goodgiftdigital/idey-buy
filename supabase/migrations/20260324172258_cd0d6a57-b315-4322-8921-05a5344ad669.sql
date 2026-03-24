
-- Enable required extensions
create extension if not exists "uuid-ossp";

-- User roles enum and table
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null default 'user',
  unique (user_id, role)
);

alter table public.user_roles enable row level security;

-- Security definer function for role checks
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  full_name text,
  avatar_url text,
  phone text,
  credit_balance integer not null default 5,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  description text,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

-- Group Listings
create table public.group_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade not null,
  category_id uuid references public.categories(id) not null,
  title text not null,
  description text not null,
  whatsapp_link text not null,
  image_url text,
  price numeric not null default 0,
  members_count integer default 0,
  is_featured boolean not null default false,
  featured_until timestamptz,
  status text not null default 'active' check (status in ('active', 'sold', 'expired', 'pending')),
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.group_listings enable row level security;

-- Credit Transactions
create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  amount integer not null,
  type text not null check (type in ('fund', 'spend', 'earn', 'daily_login', 'referral', 'share')),
  description text,
  created_at timestamptz not null default now()
);

alter table public.credit_transactions enable row level security;

-- Conversations
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.group_listings(id) on delete set null,
  buyer_id uuid references auth.users(id) on delete cascade not null,
  seller_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversations enable row level security;

-- Messages
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

-- Notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'general' check (type in ('general', 'promotion', 'sponsored', 'system', 'credit')),
  is_read boolean not null default false,
  link text,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

-- Sliders
create table public.sliders (
  id uuid primary key default gen_random_uuid(),
  created_by uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text,
  image_url text not null,
  link text,
  is_active boolean not null default true,
  is_admin_created boolean not null default false,
  credit_cost integer not null default 0,
  expires_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.sliders enable row level security;

-- Admin Settings
create table public.admin_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;

-- Daily Login Tracking
create table public.daily_logins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  login_date date not null default current_date,
  credits_earned integer not null default 1,
  unique (user_id, login_date)
);

alter table public.daily_logins enable row level security;

-- Share Earnings
create table public.share_earnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  listing_id uuid references public.group_listings(id) on delete cascade not null,
  platform text not null,
  credits_earned integer not null default 1,
  created_at timestamptz not null default now()
);

alter table public.share_earnings enable row level security;

-- Storage bucket for group images and sliders
insert into storage.buckets (id, name, public) values ('group-images', 'group-images', true);
insert into storage.buckets (id, name, public) values ('slider-images', 'slider-images', true);
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true);

-- Storage policies
create policy "Anyone can view group images" on storage.objects for select using (bucket_id = 'group-images');
create policy "Authenticated users can upload group images" on storage.objects for insert to authenticated with check (bucket_id = 'group-images');
create policy "Users can update own group images" on storage.objects for update to authenticated using (bucket_id = 'group-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can delete own group images" on storage.objects for delete to authenticated using (bucket_id = 'group-images' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Anyone can view slider images" on storage.objects for select using (bucket_id = 'slider-images');
create policy "Authenticated users can upload slider images" on storage.objects for insert to authenticated with check (bucket_id = 'slider-images');

create policy "Anyone can view avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "Users can upload avatars" on storage.objects for insert to authenticated with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "Users can update avatars" on storage.objects for update to authenticated using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- Trigger: Create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name, credit_balance)
  values (new.id, new.raw_user_meta_data->>'username', new.raw_user_meta_data->>'full_name', 5);
  
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  
  insert into public.credit_transactions (user_id, amount, type, description)
  values (new.id, 5, 'fund', 'Welcome bonus credits');
  
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Update timestamp function
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

create trigger update_profiles_updated_at before update on public.profiles for each row execute function public.update_updated_at_column();
create trigger update_listings_updated_at before update on public.group_listings for each row execute function public.update_updated_at_column();
create trigger update_conversations_updated_at before update on public.conversations for each row execute function public.update_updated_at_column();

-- RLS Policies

-- Profiles
create policy "Users can view all profiles" on public.profiles for select to authenticated using (true);
create policy "Users can update own profile" on public.profiles for update to authenticated using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);

-- User Roles
create policy "Users can view own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Admins can insert roles" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update roles" on public.user_roles for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete roles" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Categories
create policy "Anyone can view categories" on public.categories for select to authenticated using (true);
create policy "Admins can insert categories" on public.categories for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update categories" on public.categories for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete categories" on public.categories for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Group Listings
create policy "Anyone can view active listings" on public.group_listings for select to authenticated using (true);
create policy "Users can create listings" on public.group_listings for insert to authenticated with check (auth.uid() = owner_id);
create policy "Users can update own listings" on public.group_listings for update to authenticated using (auth.uid() = owner_id or public.has_role(auth.uid(), 'admin'));
create policy "Users can delete own listings" on public.group_listings for delete to authenticated using (auth.uid() = owner_id or public.has_role(auth.uid(), 'admin'));

-- Credit Transactions
create policy "Users can view own transactions" on public.credit_transactions for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Users can create own transactions" on public.credit_transactions for insert to authenticated with check (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

-- Conversations
create policy "Users can view own conversations" on public.conversations for select to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());
create policy "Users can create conversations" on public.conversations for insert to authenticated with check (buyer_id = auth.uid());
create policy "Users can update own conversations" on public.conversations for update to authenticated using (buyer_id = auth.uid() or seller_id = auth.uid());

-- Messages
create policy "Users can view messages in their conversations" on public.messages for select to authenticated using (
  exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid()))
);
create policy "Users can send messages" on public.messages for insert to authenticated with check (sender_id = auth.uid());
create policy "Users can mark messages as read" on public.messages for update to authenticated using (
  exists (select 1 from public.conversations c where c.id = conversation_id and (c.buyer_id = auth.uid() or c.seller_id = auth.uid()))
);

-- Notifications
create policy "Users can view own notifications" on public.notifications for select to authenticated using (user_id = auth.uid() or user_id is null);
create policy "Users can update own notifications" on public.notifications for update to authenticated using (user_id = auth.uid());
create policy "Admins can create notifications" on public.notifications for insert to authenticated with check (public.has_role(auth.uid(), 'admin') or user_id = auth.uid());

-- Sliders
create policy "Anyone can view active sliders" on public.sliders for select to authenticated using (is_active = true);
create policy "Users can create sliders" on public.sliders for insert to authenticated with check (created_by = auth.uid());
create policy "Users can update own sliders" on public.sliders for update to authenticated using (created_by = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete sliders" on public.sliders for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Admin Settings
create policy "Anyone can view settings" on public.admin_settings for select to authenticated using (true);
create policy "Admins can insert settings" on public.admin_settings for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update settings" on public.admin_settings for update to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Daily Logins
create policy "Users can view own logins" on public.daily_logins for select to authenticated using (user_id = auth.uid());
create policy "Users can create own login" on public.daily_logins for insert to authenticated with check (user_id = auth.uid());

-- Share Earnings
create policy "Users can view own shares" on public.share_earnings for select to authenticated using (user_id = auth.uid());
create policy "Users can create shares" on public.share_earnings for insert to authenticated with check (user_id = auth.uid());

-- Insert default categories
insert into public.categories (name, icon, description) values
  ('Business & Finance', '💼', 'Business tips, forex, crypto, investments'),
  ('Entertainment', '🎬', 'Movies, music, celebrity gist, memes'),
  ('Fashion & Lifestyle', '👗', 'Fashion, beauty, lifestyle tips'),
  ('Sports', '⚽', 'Football, basketball, sports betting'),
  ('Education', '📚', 'Learning, tutorials, study groups'),
  ('Technology', '💻', 'Tech news, coding, gadgets'),
  ('Religion & Faith', '🙏', 'Churches, mosques, faith groups'),
  ('Community', '🤝', 'Support groups, community building'),
  ('Dating & Relationships', '❤️', 'Dating, relationship advice'),
  ('News & Politics', '📰', 'News updates, political discussion'),
  ('Health & Fitness', '💪', 'Health tips, fitness, diet'),
  ('Real Estate', '🏠', 'Property sales, rentals, land deals');

-- Insert default admin settings
insert into public.admin_settings (key, value) values
  ('daily_login_credits', '1'),
  ('listing_credit_cost', '2'),
  ('feature_credit_cost', '5'),
  ('slider_credit_cost', '3'),
  ('share_earn_credits', '1'),
  ('feature_duration_days', '7'),
  ('slider_duration_days', '7');

-- Function to auto-notify users about sponsored listings
create or replace function public.notify_sponsored_listing()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.is_featured = true and (old.is_featured is null or old.is_featured = false) then
    insert into public.notifications (user_id, title, message, type, link)
    select p.id, '🔥 Featured Group For Sale!', 
      'Check out "' || new.title || '" - a premium WhatsApp group now available!',
      'sponsored', '/listing/' || new.id::text
    from public.profiles p where p.id != new.owner_id;
  end if;
  return new;
end;
$$;

create trigger on_listing_featured
  after insert or update on public.group_listings
  for each row execute procedure public.notify_sponsored_listing();
