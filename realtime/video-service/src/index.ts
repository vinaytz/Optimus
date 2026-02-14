import express from 'express';
import { createServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import cors from 'cors';
import { config } from './config';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import logger from './config/logger';
import routes from './routes';
import { errorHandler, notFound } from './middleware/error.middleware';
import { authenticateSocket } from './middleware/auth.middleware';
import { mediasoupService } from './services/mediasoup.service';
import { VideoSocketHandler } from './sockets/video.socket';

class VideoService {
  private app: express.Application;
  private httpServer: ReturnType<typeof createServer>;
  private io: SocketServer;

  constructor() {
    this.app = express();
    this.httpServer = createServer(this.app);
    this.io = new SocketServer(this.httpServer, {
      cors: {
        origin: config.corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeSocketHandlers();
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    // Body parser
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));

    // CORS
    this.app.use(
      cors({
        origin: config.corsOrigin,
        credentials: true,
      })
    );

    // Request logging
    this.app.use((req, res, next) => {
      logger.debug(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      next();
    });
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use('/api', routes);

    // Root endpoint
    this.app.get('/', (req, res) => {
      res.json({
        service: 'Video Streaming Service',
        version: '1.0.0',
        status: 'running',
        features: [
          'WebRTC video/audio streaming',
          'Mediasoup SFU',
          'Screen sharing',
          'Participant management',
          'Media controls',
        ],
        timestamp: new Date().toISOString(),
      });
    });
  }

  private initializeSocketHandlers(): void {
    // Socket authentication middleware
    this.io.use(authenticateSocket);

    // Initialize video socket handler
    const videoHandler = new VideoSocketHandler(this.io);
    videoHandler.initialize();

    logger.info('✅ Socket.io handlers initialized');
  }

  private initializeErrorHandling(): void {
    this.app.use(notFound);
    this.app.use(errorHandler);
  }

  public async start(): Promise<void> {
    try {
      // Connect to MongoDB
      await connectDatabase();

      // Connect to Redis (optional)
      await connectRedis().catch((err) => {
        logger.warn('Redis connection failed, continuing without cache:', err.message);
      });

      // Initialize Mediasoup workers
      await mediasoupService.initialize();

      // Start server
      this.httpServer.listen(config.port, () => {
        logger.info(`🚀 Video Service running on port ${config.port}`);
        logger.info(`📝 Environment: ${config.nodeEnv}`);
        logger.info(`🌐 CORS enabled for: ${config.corsOrigin}`);
        logger.info(`🎥 Mediasoup workers: ${config.mediasoup.numWorkers}`);
        logger.info(`🔊 WebRTC ports: ${config.mediasoup.worker.rtcMinPort}-${config.mediasoup.worker.rtcMaxPort}`);
      });

      // Graceful shutdown
      this.setupGracefulShutdown();
    } catch (error) {
      logger.error('Failed to start server:', error);
      process.exit(1);
    }
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received, shutting down gracefully...`);

      // Close HTTP server
      this.httpServer.close(() => {
        logger.info('HTTP server closed');
      });

      // Close Socket.io
      this.io.close(() => {
        logger.info('Socket.io server closed');
      });

      // Close Mediasoup workers
      await mediasoupService.close();

      // Close database connections
      try {
        const mongoose = require('mongoose');
        await mongoose.connection.close();
        logger.info('MongoDB connection closed');
      } catch (error) {
        logger.error('Error closing MongoDB:', error);
      }

      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

// Start the service
const service = new VideoService();
service.start();

export default VideoService;
