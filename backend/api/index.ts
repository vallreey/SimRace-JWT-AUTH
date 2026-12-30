import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/main';

let cachedHandler: ((req: any, res: any) => void) | null = null;

async function getHandler() {
  if (!cachedHandler) {
    const app = await NestFactory.create(AppModule);
    await configureApp(app);
    await app.init();
    cachedHandler = app.getHttpAdapter().getInstance();
  }
  return cachedHandler!;
}

export default async function handler(req: any, res: any) {
  const expressHandler = await getHandler();
  return expressHandler(req, res);
}
