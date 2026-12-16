-- CSE Atlas PostgreSQL schema (MODE 2). The domain model is identical to the static JSON mode:
-- every entity is stored as validated JSON in `entities`, typed edges in `relationships`.
create table if not exists entities (
  collection text not null,
  id         text primary key,
  slug       text,
  sort_key   text not null default '',
  name       text,
  verification_status text,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists entities_collection_idx on entities (collection, sort_key);
create unique index if not exists entities_collection_slug_idx on entities (collection, slug) where slug is not null;
create index if not exists entities_data_gin on entities using gin (data jsonb_path_ops);
create index if not exists entities_name_trgm on entities (lower(name));

create table if not exists relationships (
  id                text primary key,
  source_id         text not null,
  target_id         text not null,
  relationship_type text not null,
  explanation       text not null,
  verification_status text not null default 'pending_review',
  derived           boolean not null default true,
  data              jsonb not null
);
create index if not exists relationships_source_idx on relationships (source_id);
create index if not exists relationships_target_idx on relationships (target_id);
create index if not exists relationships_type_idx on relationships (relationship_type);

create table if not exists kb_meta (key text primary key, value jsonb not null);

create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now());
