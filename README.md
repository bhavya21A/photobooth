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

## About Duo Booth
The current Duo Booth is a photo-combining workflow, not a live multiplayer room. One person captures their set and adds the other person's three image files. A shared room where two people join from separate devices and see each other's photos live needs a realtime backend and storage service; that is not configured in this static frontend yet.

## Live demo
https://bhavya21a.github.io/photobooth/

Made by [@bhavya21A](https://github.com/bhavya21A).
