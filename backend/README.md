# SinemaList API (NestJS + Prisma + PostgreSQL)

REST API untuk daftar film. Cara menjalankan dan daftar endpoint ada di [README utama](../README.md).

Alur: `FilmsController` → `FilmsService` → `PrismaService` → PostgreSQL.
Body POST/PUT divalidasi oleh `ValidationPipe` memakai DTO di `src/films/dto/`.
