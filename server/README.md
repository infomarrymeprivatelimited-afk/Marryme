# Chennai Matrimony — Backend (Express + MongoDB)

The Node/Express + MongoDB backend that replaces the old PHP `/API` folder.

## Setup

1. **Create a MongoDB Atlas cluster** (free tier is fine).
   In Atlas: *Connect → Drivers → copy the connection string*.

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and paste your Atlas string into `MONGODB_URI`
   (replace `<username>`, `<password>`, `<cluster>`).
   Also add your machine's IP under *Atlas → Network Access*.

3. **Install dependencies** (already done):
   ```bash
   npm install
   ```

## Run

```bash
npm run dev     # auto-restart on changes (nodemon)
# or
npm start       # plain node
```

The API listens on `http://localhost:5000`.

## Endpoints

| Method | Path                  | Purpose                                  |
|--------|-----------------------|------------------------------------------|
| GET    | `/api/health`         | Health check                             |
| POST   | `/api/register`       | Create a registration (multipart form)   |
| GET    | `/api/profiles`       | List profiles (filters + pagination)     |
| GET    | `/api/profiles/:id`   | Single profile by id                     |
| GET    | `/uploads/<file>`     | Uploaded photos                          |

`/api/profiles` query params: `gender`, `caste`, `subCaste`, `motherTongue`,
`q` (text search), `minAge`, `maxAge`, `limit`, `offset`.

## Notes

- Photos are stored on local disk in `server/uploads/`.
- During development the Vite dev server proxies `/api` and `/uploads`
  to this backend (see `vite.config.js`), so the frontend needs no URL changes.
- The old `API/*.php` files and `setup.sql` are no longer used and can be deleted.
