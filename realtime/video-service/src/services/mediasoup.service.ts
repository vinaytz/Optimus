import * as mediasoup from 'mediasoup';
import { types as mediasoupTypes } from 'mediasoup';
import { config } from '../config';
import logger from '../config/logger';

/**
 * MediasoupService handles the creation and management of
 * Mediasoup workers, routers, and transports
 */
export class MediasoupService {
  private workers: mediasoupTypes.Worker[] = [];
  private nextWorkerIndex = 0;

  /**
   * Initialize Mediasoup workers
   */
  async initialize(): Promise<void> {
    const { numWorkers, worker: workerSettings } = config.mediasoup;

    logger.info(`Creating ${numWorkers} Mediasoup workers...`);

    for (let i = 0; i < numWorkers; i++) {
      const worker = await mediasoup.createWorker({
        logLevel: workerSettings.logLevel,
        logTags: workerSettings.logTags as any,
        rtcMinPort: workerSettings.rtcMinPort,
        rtcMaxPort: workerSettings.rtcMaxPort,
      });

      worker.on('died', (error) => {
        logger.error(`Mediasoup worker ${worker.pid} died:`, error);
        // In production, you might want to restart the worker
        setTimeout(() => {
          this.replaceDeadWorker(i);
        }, 2000);
      });

      this.workers.push(worker);
      logger.info(`✅ Mediasoup worker ${i + 1}/${numWorkers} created (PID: ${worker.pid})`);
    }

    logger.info(`✅ All ${numWorkers} Mediasoup workers initialized`);
  }

  /**
   * Replace a dead worker
   */
  private async replaceDeadWorker(index: number): Promise<void> {
    try {
      const { worker: workerSettings } = config.mediasoup;

      const worker = await mediasoup.createWorker({
        logLevel: workerSettings.logLevel,
        logTags: workerSettings.logTags as any,
        rtcMinPort: workerSettings.rtcMinPort,
        rtcMaxPort: workerSettings.rtcMaxPort,
      });

      worker.on('died', (error) => {
        logger.error(`Replacement Mediasoup worker ${worker.pid} died:`, error);
        setTimeout(() => this.replaceDeadWorker(index), 2000);
      });

      this.workers[index] = worker;
      logger.info(`✅ Replaced dead worker at index ${index} (new PID: ${worker.pid})`);
    } catch (error) {
      logger.error('Failed to replace dead worker:', error);
    }
  }

  /**
   * Get the next available worker (round-robin)
   */
  getNextWorker(): mediasoupTypes.Worker {
    const worker = this.workers[this.nextWorkerIndex];
    this.nextWorkerIndex = (this.nextWorkerIndex + 1) % this.workers.length;
    return worker;
  }

  /**
   * Create a new router for a room
   */
  async createRouter(): Promise<mediasoupTypes.Router> {
    const worker = this.getNextWorker();
    const router = await worker.createRouter({
      mediaCodecs: config.mediasoup.router.mediaCodecs as mediasoupTypes.RtpCodecCapability[],
    });

    logger.debug(`Created router ${router.id} on worker ${worker.pid}`);
    return router;
  }

  /**
   * Create WebRTC transport for a participant
   */
  async createWebRtcTransport(
    router: mediasoupTypes.Router
  ): Promise<mediasoupTypes.WebRtcTransport> {
    const { webRtcTransport: transportOptions } = config.mediasoup;

    const transport = await router.createWebRtcTransport({
    listenIps: transportOptions.listenIps as mediasoupTypes.TransportListenIp[],
    initialAvailableOutgoingBitrate: transportOptions.initialAvailableOutgoingBitrate,
    maxSctpMessageSize: transportOptions.maxSctpMessageSize,
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
    });

    // Set max incoming bitrate
    if (transportOptions.maxIncomingBitrate) {
      try {
        await transport.setMaxIncomingBitrate(transportOptions.maxIncomingBitrate);
      } catch (error) {
        logger.warn('Failed to set max incoming bitrate:', error);
      }
    }

    logger.debug(`Created WebRTC transport ${transport.id}`);
    return transport;
  }

  /**
   * Connect a transport
   */
  async connectTransport(
    transport: mediasoupTypes.WebRtcTransport,
    dtlsParameters: mediasoupTypes.DtlsParameters
  ): Promise<void> {
    await transport.connect({ dtlsParameters });
    logger.debug(`Connected transport ${transport.id}`);
  }

  /**
   * Create a producer (for sending media)
   */
  async createProducer(
    transport: mediasoupTypes.WebRtcTransport,
    kind: mediasoupTypes.MediaKind,
    rtpParameters: mediasoupTypes.RtpParameters,
    appData?: Record<string, unknown>
  ): Promise<mediasoupTypes.Producer> {
    const producer = await transport.produce({
      kind,
      rtpParameters,
      appData,
    });

    producer.on('transportclose', () => {
      logger.debug(`Producer ${producer.id} transport closed`);
    });

    producer.on('score', (score) => {
      logger.debug(`Producer ${producer.id} score:`, score);
    });

    logger.debug(`Created producer ${producer.id} (${kind})`);
    return producer;
  }

  /**
   * Create a consumer (for receiving media)
   */
  async createConsumer(
    router: mediasoupTypes.Router,
    transport: mediasoupTypes.WebRtcTransport,
    producer: mediasoupTypes.Producer,
    rtpCapabilities: mediasoupTypes.RtpCapabilities
  ): Promise<mediasoupTypes.Consumer | null> {
    // Check if the router can consume from this producer
    if (!router.canConsume({ producerId: producer.id, rtpCapabilities })) {
      logger.warn(`Router cannot consume from producer ${producer.id}`);
      return null;
    }

    const consumer = await transport.consume({
      producerId: producer.id,
      rtpCapabilities,
      paused: true, // Start paused, client will resume
    });

    consumer.on('transportclose', () => {
      logger.debug(`Consumer ${consumer.id} transport closed`);
    });

    consumer.on('producerclose', () => {
      logger.debug(`Consumer ${consumer.id} producer closed`);
    });

    logger.debug(`Created consumer ${consumer.id} for producer ${producer.id}`);
    return consumer;
  }

  /**
   * Close all workers
   */
  async close(): Promise<void> {
    for (const worker of this.workers) {
      worker.close();
    }
    this.workers = [];
    logger.info('All Mediasoup workers closed');
  }

  /**
   * Get worker stats
   */
  async getStats(): Promise<any[]> {
    const stats = [];
    for (const worker of this.workers) {
      const usage = await worker.getResourceUsage();
      stats.push({
        pid: worker.pid,
        ...usage,
      });
    }
    return stats;
  }
}

// Singleton instance
export const mediasoupService = new MediasoupService();
