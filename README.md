# Getting started

## Backend
- Set environment variables in the `/backend/.env`.
- Specify ports in `docker-compose.yml` accordingly.
```
PORT=3000

NODE_ENV=development

DB_HOST=db
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=<secret>
DB_NAME=sldc
DB_URL=postgresql://postgres:<secret>@db:5432/sldc

JWT_SECRET=<secret>
CAPTCHA_KEY=<key>

SCADA_URL=<url>
```

1. run `docker-compose up`
2. create database `docker exec -it <database_container> psql -U postgres -c "CREATE DATABASE sldc"` and restart server.
3. run `docker-compose exec -it server npx drizzle-kit migrate` to migrate.

## Frontend
- Set server's port in `vite.config.ts` accordingly for development and `nginx.config` for production.
- Add sitekey for CAPTCHA in `captcha.tsx`.
