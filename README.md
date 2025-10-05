Unified Mentors — Static Blog

This is a small static blog built with plain HTML, CSS and JavaScript. It is intentionally simple and "local-first": posts and comments are stored in your browser's localStorage so you can create posts and leave comments without a server.

Files
- index.html — main page and modals
- css/styles.css — styling
- js/script.js — client-side logic and in-memory sample posts

How to run
- Easiest: open `index.html` in your browser. For full functionality (fetching local files from a server), run a simple static server.

PowerShell (recommended):
```
# from the project root
python -m http.server 8000
# then open http://localhost:8000 in your browser
```

Notes
- Posts you create are stored in localStorage under key `um_posts` and comments under `comments_<postId>`.
- This is intentionally serverless. To make it real in production, you can add a backend (Node, Flask, etc.) and replace localStorage persistence with API calls.

Next steps you might want to try
- Add markdown support (marked.js)
- Add image uploads (requires server)
- Add export/import of posts JSON
