# SnapBooth — A little photo studio

A browser-based photobooth built with HTML, CSS and JavaScript. Capture a three-photo set, experiment with filters, and print a downloadable photo strip. Duo Booth lets you combine your three photos with three photos sent by a friend.

## Features
- Camera permission is requested only after you enter the booth.
- Live webcam preview and 3-second countdown.
- Ten looks, including Mono Mood, Vintage Film, Pop Flash, Soft Glow, Peachy, Cool Crush, Disposable Cam and Noir.
- Three-shot solo photo strip.
- Duo photo strip: add three image files from a friend and combine both sets into one paired layout.
- Animated virtual printer, PNG download and native device sharing when supported.
- Responsive layout for desktop and mobile.

## Run locally
1. Clone or download this repository.
2. Open `index.html` in a modern browser, or serve the folder locally.
3. Enter the booth and allow camera access.
4. Capture three photos. In Duo Booth, add three photos your friend has sent you.
5. Print, download or share the finished strip.

Camera access requires a secure context (HTTPS or localhost) in supported browsers.

## Supabase live rooms
The live-room client is included. To activate it:
1. Create a Supabase project.
2. In **Authentication → Providers**, enable **Anonymous sign-ins**.
3. Open **SQL Editor** and run `supabase/schema.sql` from this repository.
4. Copy `supabase-config.example.js` to `supabase-config.js` in the repository root.
5. Replace the example URL and key with your Supabase **Project URL** and **publishable (or legacy anon) key**. Never use a `service_role`/secret key in the browser or commit it.
6. Commit `supabase-config.js`, then open the deployed site. Create a room, copy the invite link, and send it to your friend. Both people should enter the booth, join the same room, and take three photos. The other person's shots sync to the live room and become available for the duo strip.

Room sessions expire after 24 hours. Room images are stored in a private Storage bucket and accessed through short-lived signed URLs. Anonymous Auth identifies each browser session; clearing browser storage may create a new guest identity.

The live-room integration is not active until you create the Supabase project, run the SQL, enable anonymous sign-in, and add `supabase-config.js`.

## Live demo
https://bhavya21a.github.io/photobooth/

Made by [@bhavya21A](https://github.com/bhavya21A).
