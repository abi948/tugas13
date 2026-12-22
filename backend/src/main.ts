import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { checkAuthConfig } from './auth/auth.config';

async function bootstrap() {
  checkAuthConfig();

  const app = await NestFactory.create(AppModule);

  // Validasi body request memakai DTO (class-validator)
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  // Izinkan frontend (Vite dev server / preview) memanggil API ini
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:4173')
      .split(',')
      .map((o) => o.trim()),
  });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`API berjalan di http://localhost:${port}`);
}
bootstrap();
