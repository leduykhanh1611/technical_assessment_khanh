import {
    Injectable,
    CanActivate,
    ExecutionContext,
    PayloadTooLargeException,
    Logger,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class PayloadSizeGuard implements CanActivate {
    private readonly logger = new Logger(PayloadSizeGuard.name);
    private readonly maxSizeBytes: number;
    private readonly maxSizeLabel: string;

    constructor() {
        // Default: 100KB for webhooks (configurable via env)
        const maxKB = parseInt(process.env.MAX_PAYLOAD_SIZE_KB || '100', 10);
        this.maxSizeBytes = maxKB * 1024;
        this.maxSizeLabel = maxKB >= 1024 ? `${maxKB / 1024}MB` : `${maxKB}KB`;
    }

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
        const contentLength = parseInt(request.headers['content-length'] || '0', 10);

        if (contentLength > this.maxSizeBytes) {
            const receivedSize = this.formatBytes(contentLength);

            this.logger.warn(
                `⚠️ PAYLOAD TOO LARGE: Received ${receivedSize}, max allowed ${this.maxSizeLabel}. ` +
                `Source IP: ${request.ip}, Path: ${request.path}`
            );

            throw new PayloadTooLargeException({
                statusCode: 413,
                error: 'Payload Too Large',
                message: `Request body size (${receivedSize}) exceeds maximum allowed size (${this.maxSizeLabel})`,
                maxAllowed: this.maxSizeLabel,
                received: receivedSize,
            });
        }

        return true;
    }

    private formatBytes(bytes: number): string {
        if (bytes >= 1024 * 1024) {
            return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
        } else if (bytes >= 1024) {
            return `${(bytes / 1024).toFixed(2)}KB`;
        }
        return `${bytes}B`;
    }
}
