# SnapBooth — A little photo studio

A browser-based photo booth built with HTML, CSS and JavaScript. Take 3, 4, or 5 photos, choose a look, customise your strip, and keep the finished PNG. For long-distance friends, private live rooms sync each person's photos into a shared two-column strip.

## Features
- Camera permission is requested only after you enter the booth.
- Live webcam preview with a 3-second countdown.
- Ten camera looks and a choice of 3, 4, or 5 photos per person.
- Solo photo strips with multiple frame styles, names, optional captions, and emoji stickers.
- Private two-person live rooms: create a room, share an invite link or code, and join from another device.
- Each person takes photos on their own camera. Photos sync to the room as they are captured; no manual photo upload is needed.
- Shared duo strip with one vertical photo column per person, plus PNG download.
- Animated virtual printer and native device sharing when supported.
- Responsive layout for desktop and mobile.

## Run locally
1. Clone or download this repository.
2. Open `index.html` in a modern browser, or serve the folder locally.
3. Enter the booth and allow camera access.
4. Choose 3, 4, or 5 photos per person and take your photos.
5. For a remote session, create a private room and send the invite link or room code to your friend. Your friend opens the same site, joins the room, and takes their photos on their own device.
6. When both people have completed the selected number of photos, download the shared duo strip.

Camera access requires a secure context (HTTPS or localhost) in supported browsers.

## Supabase live rooms
To activate private live rooms:
1. Create a Supabase project.
2. In **Authentication → Providers**, enable **Anonymous sign-ins**.
3. Open **SQL Editor** and run `supabase/schema.sql` from this repository for a new database.
4. If you already installed an earlier SnapBooth schema, run `supabase/migrations/20261209_allow_5_photos_per_person.sql` in the SQL Editor. This updates the existing photo-count constraint from 3 to 5.
5. Copy `supabase-config.example.js` to `supabase-config.js` if you have not already configured it.
6. Set the Supabase **Project URL** and **publishable (or legacy anon) key** in `supabase-config.js`. Never use a `service_role`/secret key in the browser or commit it.
7. Deploy over HTTPS. Create a room, share its invite link or code, and have your friend join. Both people use their own camera; each captured photo syncs to the private room. Once both sets reach the selected count, either person can download the same two-column strip.

Room sessions expire after 24 hours. Room images are stored in a private Storage bucket and accessed through short-lived signed URLs. Anonymous Auth identifies each browser session; clearing browser storage may create a new guest identity.

## Live demo
https://bhavya21a.github.io/photobooth/

Made by [@bhavya21A](https://github.com/bhavya21A).
