import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

/**
 * Request Logging Middleware
 * - Adds correlation ID to every request
 * - Logs request/response with timing
 */
@Injectable()
export class RequestLoggingMiddleware implements NestMiddleware {
    private readonly logger = new Logger('HTTP');

    use(req: Request, res: Response, next: NextFunction): void {
        const startTime = Date.now();

        // Generate correlation ID
        const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();
        req.headers['x-correlation-id'] = correlationId;
        res.setHeader('X-Correlation-Id', correlationId);

        // Log request
        const { method, originalUrl, ip } = req;
        const userAgent = req.get('user-agent') || '-';
        const contentLength = req.get('content-length') || '0';

        this.logger.log(
            `[${correlationId}] → ${method} ${originalUrl} - IP: ${ip} - Size: ${contentLength}B - UA: ${userAgent}`,
        );

        // Capture response
        const originalSend = res.send;
        res.send = (body: unknown) => {
            const duration = Date.now() - startTime;
            const statusCode = res.statusCode;
            const statusEmoji = statusCode >= 400 ? '❌' : '✅';

            this.logger.log(
                `[${correlationId}] ← ${statusEmoji} ${method} ${originalUrl} - ${statusCode} - ${duration}ms`,
            );

            return originalSend.call(res, body);
        };

        next();
    }
}
