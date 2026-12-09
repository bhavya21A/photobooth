-- Allow each participant to sync up to five photos in a SnapBooth live room.
-- Run once in the Supabase SQL Editor for projects created with the older 3-photo schema.
alter table public.room_photos
  drop constraint if exists room_photos_shot_number_check;

alter table public.room_photos
  add constraint room_photos_shot_number_check
  check (shot_number between 1 and 5);
