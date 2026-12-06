-- Run once in the Neon SQL editor (or psql) to create the inquiries table.
create table if not exists inquiries (
	id uuid primary key,
	kind text not null check (kind in ('commission', 'artwork')),
	name text not null,
	email text not null,
	-- the full validated form as submitted, so new form fields need no migration
	data jsonb not null,
	-- original filenames of reference images (the images themselves go out as email attachments)
	image_names text[] not null default '{}',
	emailed boolean not null default false,
	created_at timestamptz not null default now()
);

create index if not exists inquiries_created_at_idx on inquiries (created_at desc);
