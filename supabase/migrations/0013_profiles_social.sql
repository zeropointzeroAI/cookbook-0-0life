-- 第 4 批：个人主页
-- profiles 加 @用户名（handle）和国家（country，ISO 两位代码，用来显示国旗）
-- 头像不用改表：像素头像直接存在 avatar_url 里（pixel:fruit:apple / pixel:me:…）
alter table public.profiles add column if not exists handle  text;
alter table public.profiles add column if not exists country text;

do $$ begin
  alter table public.profiles add constraint profiles_handle_format check (handle is null or handle ~ '^[a-z0-9._]{3,24}$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.profiles add constraint profiles_country_format check (country is null or country ~ '^[A-Z]{2}$');
exception when duplicate_object then null; end $$;
create unique index if not exists profiles_handle_unique on public.profiles (lower(handle)) where handle is not null;

-- 主页上的数字：已发布菜谱 / 粉丝 / 关注
create or replace function public.profile_stats(_id uuid)
returns table (recipes bigint, followers bigint, following bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public.items where author_id = _id and type = 'recipe' and status = 'published'),
    (select count(*) from public.follows where following_id = _id),
    (select count(*) from public.follows where follower_id = _id);
$$;
grant execute on function public.profile_stats(uuid) to anon, authenticated;

-- 超级管理员的 @名先设好（以后可以在「设置」里改）
update public.profiles p set handle = '0.0zeropointlife', country = coalesce(country, 'KR')
from auth.users u where u.id = p.id and u.email = '0.0zeropointlife@gmail.com' and p.handle is null;

notify pgrst, 'reload schema';
