import dotenv from 'dotenv';
import os from 'os';

dotenv.config();

// Get number of CPU cores for workers
const numCPUs = os.cpus().length;

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3005'),
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/video_db',
  
  // Redis
  redisHost: process.env.REDIS_HOST || 'localhost',
  redisPort: parseInt(process.env.REDIS_PORT || '6379'),
  
  // JWT
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
  
  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  
  // Room
  maxParticipantsPerRoom: parseInt(process.env.MAX_PARTICIPANTS_PER_ROOM || '50'),
  
  // Mediasoup
  mediasoup: {
    // Number of mediasoup workers (one per CPU core recommended)
    numWorkers: Math.min(
      parseInt(process.env.MEDIASOUP_NUM_WORKERS || '2'),
      numCPUs
    ),
    
    // Worker settings
    worker: {
      rtcMinPort: parseInt(process.env.MEDIASOUP_MIN_PORT || '10000'),
      rtcMaxPort: parseInt(process.env.MEDIASOUP_MAX_PORT || '10100'),
      logLevel: 'warn' as const,
      logTags: [
        'info',
        'ice',
        'dtls',
        'rtp',
        'srtp',
        'rtcp',
      ] as const,
    },
    
    // Router media codecs
    router: {
      mediaCodecs: [
        {
          kind: 'audio' as const,
          mimeType: 'audio/opus',
          clockRate: 48000,
          channels: 2,
        },
        {
          kind: 'video' as const,
          mimeType: 'video/VP8',
          clockRate: 90000,
          parameters: {
            'x-google-start-bitrate': 1000,
          },
        },
        {
          kind: 'video' as const,
          mimeType: 'video/VP9',
          clockRate: 90000,
          parameters: {
            'profile-id': 2,
            'x-google-start-bitrate': 1000,
          },
        },
        {
          kind: 'video' as const,
          mimeType: 'video/H264',
          clockRate: 90000,
          parameters: {
            'packetization-mode': 1,
            'profile-level-id': '4d0032',
            'level-asymmetry-allowed': 1,
            'x-google-start-bitrate': 1000,
          },
        },
        {
          kind: 'video' as const,
          mimeType: 'video/H264',
          clockRate: 90000,
          parameters: {
            'packetization-mode': 1,
            'profile-level-id': '42e01f',
            'level-asymmetry-allowed': 1,
            'x-google-start-bitrate': 1000,
          },
        },
      ],
    },
    
    // WebRTC transport settings
    webRtcTransport: {
      listenIps: [
        {
          ip: process.env.MEDIASOUP_LISTEN_IP || '0.0.0.0',
          announcedIp: process.env.MEDIASOUP_ANNOUNCED_IP || '127.0.0.1',
        },
      ],
      initialAvailableOutgoingBitrate: parseInt(process.env.WEBRTC_MAX_BITRATE || '1500000'),
      minimumAvailableOutgoingBitrate: parseInt(process.env.WEBRTC_MIN_BITRATE || '100000'),
      maxSctpMessageSize: 262144,
      maxIncomingBitrate: 1500000,
    },
  },
};
