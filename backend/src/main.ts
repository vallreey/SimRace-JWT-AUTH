import { NestFactory } from '@nestjs/core';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { AppModule } from './app.module';

function parseAllowedOrigins(raw?: string): string[] {
  const value = raw?.trim();
  if (!value) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('FRONTEND_URL wajib diset di environment production.');
    }
    return ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export async function configureApp(app: INestApplication): Promise<INestApplication> {
  // Di belakang reverse proxy (Vercel), aktifkan trust proxy agar IP asli
  // terbaca dengan benar oleh rate limiter (ThrottlerGuard).
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // Keamanan dasar: security header (CSP, X-Content-Type-Options, dll.)
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const allowedOrigins = parseAllowedOrigins(process.env.FRONTEND_URL);
  app.enableCors({
    origin: (origin, callback) => {
      // Izinkan request tanpa header Origin (health check, curl, server-to-server)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) return callback(null, true);
      return callback(new Error(`Origin tidak diizinkan oleh CORS: ${origin}`), false);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Validasi input: field di luar DTO ditolak
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );

  return app;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await configureApp(app);

  const port = Number(process.env.PORT) || 3000;
  await app.listen(port, '0.0.0.0');
}

if (!process.env.VERCEL) {
  bootstrap();
}
