import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { GlobalHttpExceptionFilter } from './common/filters/http-exception.filter';
import * as express from 'express';
import helmet from 'helmet';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule);

  // ==========================================
  // SECURITY MIDDLEWARE
  // ==========================================

  // Helmet - Security headers (XSS, clickjacking, etc.)
  app.use(helmet());
  logger.log('✅ Helmet security headers enabled');

  // CORS Configuration
  const allowedOrigins = process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'];
  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'X-API-Key', 'X-Event-Id', 'X-Correlation-Id'],
    credentials: true,
    maxAge: 86400, // 24 hours
  });
  logger.log(`✅ CORS enabled for: ${allowedOrigins.join(', ')}`);

  // ==========================================
  // VALIDATION & ERROR HANDLING
  // ==========================================

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  logger.log('✅ Validation pipe enabled');

  // Global exception filter
  app.useGlobalFilters(new GlobalHttpExceptionFilter());
  logger.log('✅ Global exception filter enabled');

  // ==========================================
  // BODY PARSING
  // ==========================================

  // Set JSON body size limit
  const maxBodySize = process.env.MAX_BODY_SIZE || '1mb';
  app.use(express.json({ limit: maxBodySize }));
  logger.log(`✅ Body size limit: ${maxBodySize}`);

  // ==========================================
  // START SERVER
  // ==========================================

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`🚀 Webhook Receiver Service running on port ${port}`);
  logger.log(`📊 Health check: http://localhost:${port}/health`);
}
bootstrap();
