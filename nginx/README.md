# Nginx Configuration (Frontend + Redis-Cached Backend + Optional Redis Stream)

This folder contains Nginx configs tailored for Amrita Sai Study Hub:

- **`nginx.conf`**:
  - Serves the built Vite SPA (`frontend/dist`) on port `80` with SPA fallback (`/index.html`).
  - Proxies `/api/` requests to the Node/Express backend at `127.0.0.1:5000` (with `client_max_body_size 25m`).
  - Adds Nginx micro-caching (`X-Nginx-Cache` header) for unauthenticated `GET` requests to public Redis-cached endpoints (`/api/courses`, `/api/roadmaps`, `/api/library`, `/api/news`, `/api/notes`, `/api/exam-papers`, `/api/stats`), while bypassing cache whenever `Authorization` is present or `?refresh=true` is passed.
- **`redis-stream.conf`**:
  - Optional `stream {}` block to TCP-proxy Redis (`127.0.0.1:6380` -> `127.0.0.1:6379`), restricted to `127.0.0.1` by default.

## Quick Usage

### Docker
1. Build the frontend:
   ```powershell
   cd frontend
   npm run build
   ```
2. Run Nginx (mounting `frontend/dist` and `nginx/nginx.conf`):
   ```powershell
   docker run -d --name amrita-nginx -p 80:80 `
     -v ${PWD}/frontend/dist:/usr/share/nginx/html:ro `
     -v ${PWD}/nginx/nginx.conf:/etc/nginx/nginx.conf:ro `
     nginx:alpine
   ```
   *(On Linux/macOS/WSL, if Backend and Redis run on the host, replace `127.0.0.1` in `nginx.conf` with `host.docker.internal` or your container service names.)*

### Windows / Linux Native Nginx
- On **Windows**, update `root` in `nginx/nginx.conf` to `C:/Users/Asus/OneDrive/Amrita_Sai_project/frontend/dist` and `proxy_cache_path` to a Windows path such as `temp/nginx_api_cache`, then test with `nginx -t -c <path-to-nginx.conf>`.
- On **Linux**, copy `nginx/nginx.conf` to `/etc/nginx/nginx.conf` (or adapt the `server {}` block into `/etc/nginx/sites-available/`) and run `sudo nginx -t && sudo systemctl reload nginx`.
