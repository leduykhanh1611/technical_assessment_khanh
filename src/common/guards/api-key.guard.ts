import {
    Injectable,
    CanActivate,
    ExecutionContext,
    UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class ApiKeyGuard implements CanActivate {
    private readonly apiKey: string;

    constructor() {
        this.apiKey = process.env.API_KEY || '';
        if (!this.apiKey) {
            console.warn('⚠️  WARNING: API_KEY is not set. All requests will be rejected.');
        }
    }

    canActivate(context: ExecutionContext): boolean {
        const request = context.switchToHttp().getRequest<Request>();
        const providedKey = this.extractApiKey(request);

        if (!this.apiKey) {
            throw new UnauthorizedException('API key not configured on server');
        }

        if (!providedKey) {
            throw new UnauthorizedException('API key is required. Provide it via X-API-Key header or api_key query parameter.');
        }

        if (providedKey !== this.apiKey) {
            throw new UnauthorizedException('Invalid API key');
        }

        return true;
    }

    private extractApiKey(request: Request): string | undefined {
        // Check header first (preferred)
        const headerKey = request.headers['x-api-key'];
        if (headerKey) {
            return Array.isArray(headerKey) ? headerKey[0] : headerKey;
        }

        // Check query parameter as fallback
        const queryKey = request.query['api_key'];
        if (queryKey && typeof queryKey === 'string') {
            return queryKey;
        }

        return undefined;
    }
}
