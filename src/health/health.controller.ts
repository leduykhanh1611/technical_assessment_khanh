import { Controller, Get } from '@nestjs/common';
import {
    HealthCheck,
    HealthCheckService,
    HealthCheckResult,
    PrismaHealthIndicator,
} from '@nestjs/terminus';
import { PrismaService } from '../common/prisma/prisma.service';

@Controller('health')
export class HealthController {
    constructor(
        private health: HealthCheckService,
        private prismaHealth: PrismaHealthIndicator,
        private prisma: PrismaService,
    ) { }

    /**
     * GET /health
     * Returns health status of the service and dependencies
     */
    @Get()
    @HealthCheck()
    check(): Promise<HealthCheckResult> {
        return this.health.check([
            // Database health check
            () => this.prismaHealth.pingCheck('database', this.prisma),
        ]);
    }

    /**
     * GET /health/live
     * Simple liveness probe for k8s
     */
    @Get('live')
    live(): { status: string; timestamp: string } {
        return {
            status: 'ok',
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /health/ready
     * Readiness probe for k8s
     */
    @Get('ready')
    @HealthCheck()
    ready(): Promise<HealthCheckResult> {
        return this.health.check([
            () => this.prismaHealth.pingCheck('database', this.prisma),
        ]);
    }
}
