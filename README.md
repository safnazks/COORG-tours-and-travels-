# Coorg Tours & Travels v2

A responsive Coorg travel website with a booking enquiry form, Node.js/Express backend and a private admin dashboard.

## Files to add to GitHub

Upload these files into the **same repository root** (the top level of your GitHub repository):

- `index.html` — public website
- `style.css` — public website styling
- `app.js` — tour display and booking form
- `admin.html` — admin page
- `admin.css` — admin styling
- `admin.js` — admin dashboard logic
- `server.js` — backend API and server
- `package.json` — Node.js dependencies and start command
- `.env.example` — environment variable template
- `.gitignore` — excludes private/runtime files

Do not upload `node_modules`, `.env`, `bookings.json` or `tours.json`. The server creates the JSON data files automatically when it starts.

## Run locally

1. Install Node.js 18 or newer.
2. Open a terminal in the project directory.
3. Install dependencies: `npm install`
4. Copy `.env.example` to a file named `.env`.
5. Set a strong `SESSION_SECRET` and `ADMIN_PASSWORD` in `.env`.
6. Start the website: `npm start`
7. Open `http://localhost:3000`.

Admin page: `http://localhost:3000/admin`

The initial admin username is `admin` unless you change `ADMIN_USERNAME`. Set your own strong `ADMIN_PASSWORD` before publishing.

## Deploy

This is a Node.js server application. Deploy it to a host that supports persistent Node.js services and persistent disk storage. Set `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and (optionally) `NODE_ENV=production` in the host's environment-variable settings. Use `npm install` for build/install and `npm start` as the start command.

**Important:** A static-only host such as GitHub Pages cannot run `server.js`, receive bookings through this API, or provide the live admin dashboard. GitHub can store the source code, but the full application needs a Node.js host. The JSON-file storage is suitable for a simple starter deployment; use a managed database for a high-traffic or multi-instance production site.

## Customise before launch

Replace the sample email and phone number in `index.html` with your real business contact details. Update tour names, prices, descriptions and images in the starter data in `server.js` or manage tours after signing in. Replace the sample image URLs with images you have permission to use.
