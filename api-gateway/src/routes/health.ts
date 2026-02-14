import axios from 'axios';
import { Request, Response } from 'express';
import { restServices, ServiceEntry } from '../config/service-registry';
import { config } from '../config';
import logger from '../config/logger';

interface ServiceHealth {
  name: string;
  url: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  responseTime: number;
  statusCode?: number;
  error?: string;
}

/**
 * Aggregate health check endpoint.
 *
 * Pings every registered REST backend at /api/health (or /)
 * and reports combined gateway status.
 */
export async function healthCheck(_req: Request, res: Response): Promise<void> {
  const checks: ServiceHealth[] = [];

  const promises = restServices.map(async (service: ServiceEntry) => {
    const start = Date.now();
    try {
      const response = await axios.get(`${service.url}/api/health`, {
        timeout: 5000,
      });
      checks.push({
        name: service.name,
        url: service.url,
        status: 'healthy',
        responseTime: Date.now() - start,
        statusCode: response.status,
      });
    } catch (error: any) {
      // Try root path as fallback
      try {
        const response = await axios.get(`${service.url}/`, {
          timeout: 5000,
        });
        checks.push({
          name: service.name,
          url: service.url,
          status: 'degraded',
          responseTime: Date.now() - start,
          statusCode: response.status,
        });
      } catch (fallbackError: any) {
        checks.push({
          name: service.name,
          url: service.url,
          status: 'unhealthy',
          responseTime: Date.now() - start,
          error:
            fallbackError.code === 'ECONNREFUSED'
              ? 'Service unreachable'
              : fallbackError.message,
        });
      }
    }
  });

  await Promise.allSettled(promises);

  const allHealthy = checks.every((c) => c.status === 'healthy');
  const anyUnhealthy = checks.some((c) => c.status === 'unhealthy');
  const overallStatus = allHealthy ? 'healthy' : anyUnhealthy ? 'degraded' : 'healthy';

  const statusCode = overallStatus === 'healthy' ? 200 : 207;

  res.status(statusCode).json({
    success: true,
    status: overallStatus,
    gateway: {
      name: 'api-gateway',
      version: '1.0.0',
      port: config.port,
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage().rss,
      timestamp: new Date().toISOString(),
    },
    services: checks,
    summary: {
      total: checks.length,
      healthy: checks.filter((c) => c.status === 'healthy').length,
      degraded: checks.filter((c) => c.status === 'degraded').length,
      unhealthy: checks.filter((c) => c.status === 'unhealthy').length,
    },
  });
}

/**
 * Lightweight liveness probe for the gateway itself.
 */
export function livenessProbe(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    status: 'alive',
    timestamp: new Date().toISOString(),
  });
}
