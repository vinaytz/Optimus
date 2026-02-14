import { types as mediasoupTypes } from 'mediasoup';

// User payload from JWT
export interface UserPayload {
  userId: string;
  email?: string;
  role: 'teacher' | 'student';
  name?: string;
}

// Participant in a video room
export interface Participant {
  odekId: string;
  username: string;
  role: 'teacher' | 'student';
  joinedAt: Date;
  
  // Media state
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
  
  // Mediasoup transports
  producerTransport?: mediasoupTypes.WebRtcTransport;
  consumerTransport?: mediasoupTypes.WebRtcTransport;
  
  // Producers (outgoing media)
  producers: Map<string, mediasoupTypes.Producer>;
  
  // Consumers (incoming media)
  consumers: Map<string, mediasoupTypes.Consumer>;
}

// Video room
export interface VideoRoom {
  roomId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  createdAt: Date;
  
  // Mediasoup router
  router?: mediasoupTypes.Router;
  
  // Participants
  participants: Map<string, Participant>;
  
  // Room settings
  settings: RoomSettings;
}

// Room settings
export interface RoomSettings {
  maxParticipants: number;
  allowStudentVideo: boolean;
  allowStudentAudio: boolean;
  allowStudentScreenShare: boolean;
  isRecording: boolean;
}

// Join room payload
export interface JoinRoomPayload {
  roomId: string;
  classId: string;
  userId: string;
  userName: string;
  role: 'teacher' | 'student';
}

// Media state update
export interface MediaStateUpdate {
  roomId: string;
  userId: string;
  isVideoEnabled?: boolean;
  isAudioEnabled?: boolean;
  isScreenSharing?: boolean;
}

// Transport options for client
export interface TransportOptions {
  id: string;
  iceParameters: mediasoupTypes.IceParameters;
  iceCandidates: mediasoupTypes.IceCandidate[];
  dtlsParameters: mediasoupTypes.DtlsParameters;
  sctpParameters?: mediasoupTypes.SctpParameters;
}

// Producer options
export interface ProduceOptions {
  roomId: string;
  transportId: string;
  kind: mediasoupTypes.MediaKind;
  rtpParameters: mediasoupTypes.RtpParameters;
  appData?: Record<string, unknown>;
}

// Consumer options
export interface ConsumeOptions {
  roomId: string;
  producerId: string;
  rtpCapabilities: mediasoupTypes.RtpCapabilities;
}

// Room info for API response
export interface RoomInfo {
  roomId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  participantCount: number;
  participants: {
    odekId: string;
    username: string;
    role: string;
    isVideoEnabled: boolean;
    isAudioEnabled: boolean;
    isScreenSharing: boolean;
  }[];
  settings: RoomSettings;
  createdAt: Date;
}

// Socket events
export type SocketEvent =
  | 'join-room'
  | 'leave-room'
  | 'get-router-rtp-capabilities'
  | 'create-webrtc-transport'
  | 'connect-transport'
  | 'produce'
  | 'consume'
  | 'resume-consumer'
  | 'close-producer'
  | 'toggle-video'
  | 'toggle-audio'
  | 'toggle-screen-share'
  | 'mute-participant'
  | 'kick-participant';
