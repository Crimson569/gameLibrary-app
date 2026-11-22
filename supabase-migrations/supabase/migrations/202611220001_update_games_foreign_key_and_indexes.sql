alter table public.games
 drop constraint if exists games_genre_id_fkey;

alter table public.games
 add constraint games_genre_id_fkey
 foreign key (genre_id) references public.genres(id)
 on update cascade on delete restrict;

create index if not exists games_owner_status_idx
 on public.games(owner_id, status);