import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Keamanan dasar: security header (CSP, X-Content-Type-Options, dll.)
  app.use(helmet());

  app.enableCors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' });

  // Validasi input: field di luar DTO ditolak
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  await app.listen(process.env.PORT || 3000);
}
bootstrap();
