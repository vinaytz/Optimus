'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/auth-store';
import api from '@/lib/api';
import { Button, Badge, Spinner } from '@/components/ui';
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff,
  MessageSquare, Pencil, Users, Phone, Send,
  ChevronLeft, Settings, Hand, MoreVertical,
  Maximize2, Minimize2,
} from 'lucide-react';
import toast from 'react-hot-toast';

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost';

interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: string;
}

interface Participant {
  userId: string;
  userName: string;
  isMuted: boolean;
  isVideoOff: boolean;
}

export default function ClassroomPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const sessionId = params.sessionId as string;

  // ── Connection state ─────────────────────────
  const [loading, setLoading] = useState(true);
  const [sessionInfo, setSessionInfo] = useState<any>(null);

  // ── Media controls ───────────────────────────
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);

  // ── Panels ──────────────────────────────────
  const [activePanel, setActivePanel] = useState<'chat' | 'whiteboard' | 'participants' | null>('chat');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ── Chat ────────────────────────────────────
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // ── Participants ─────────────────────────────
  const [participants, setParticipants] = useState<Participant[]>([]);

  // ── Sockets ─────────────────────────────────
  const videoSocketRef = useRef<Socket | null>(null);
  const chatSocketRef = useRef<Socket | null>(null);
  const whiteboardSocketRef = useRef<Socket | null>(null);

  // ── Video ───────────────────────────────────
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // ── Whiteboard canvas ───────────────────────
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const [brushColor, setBrushColor] = useState('#4F46E5');
  const [brushSize, setBrushSize] = useState(3);

  /* ═══════════════════════════════════════════════
     Initialize
  ═══════════════════════════════════════════════ */
  useEffect(() => {
    initSession();
    return () => {
      cleanup();
    };
  }, [sessionId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const initSession = async () => {
    try {
      const { data } = await api.get(`/api/classes/sessions/${sessionId}`);
      setSessionInfo(data.data);
      await initMedia();
      initSockets();
    } catch {
      toast.error('Failed to join session');
    } finally {
      setLoading(false);
    }
  };

  /* ═══════════════════════════════════════════════
     Media
  ═══════════════════════════════════════════════ */
  const initMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch {
      toast.error('Camera/mic access denied');
    }
  };

  const toggleMute = () => {
    localStreamRef.current?.getAudioTracks().forEach((t) => (t.enabled = !t.enabled));
    setIsMuted((v) => !v);
  };

  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach((t) => (t.enabled = !t.enabled));
    setIsVideoOff((v) => !v);
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      await initMedia();
      setIsScreenSharing(false);
    } else {
      try {
        const screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
        if (localVideoRef.current) localVideoRef.current.srcObject = screen;
        localStreamRef.current = screen;
        screen.getVideoTracks()[0].onended = () => {
          initMedia();
          setIsScreenSharing(false);
        };
        setIsScreenSharing(true);
      } catch {
        // User cancelled
      }
    }
  };

  /* ═══════════════════════════════════════════════
     Sockets
  ═══════════════════════════════════════════════ */
  const initSockets = () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : '';

    // Video socket
    videoSocketRef.current = io(`${WS_BASE}:3005`, {
      auth: { token },
      query: { sessionId },
      transports: ['websocket'],
    });
    videoSocketRef.current.on('participant-joined', (p: Participant) => {
      setParticipants((prev) => [...prev.filter((x) => x.userId !== p.userId), p]);
    });
    videoSocketRef.current.on('participant-left', (userId: string) => {
      setParticipants((prev) => prev.filter((x) => x.userId !== userId));
    });

    // Chat socket
    chatSocketRef.current = io(`${WS_BASE}:3006`, {
      auth: { token },
      query: { sessionId },
      transports: ['websocket'],
    });
    chatSocketRef.current.on('message', (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });
    chatSocketRef.current.on('history', (msgs: ChatMessage[]) => {
      setMessages(msgs);
    });
    chatSocketRef.current.emit('join', { sessionId, userName: user?.name });

    // Whiteboard socket
    whiteboardSocketRef.current = io(`${WS_BASE}:3007`, {
      auth: { token },
      query: { sessionId },
      transports: ['websocket'],
    });
    whiteboardSocketRef.current.on('draw', (data: any) => {
      drawLine(data.x0, data.y0, data.x1, data.y1, data.color, data.size, false);
    });
    whiteboardSocketRef.current.on('clear', () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    });
  };

  const cleanup = () => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    videoSocketRef.current?.disconnect();
    chatSocketRef.current?.disconnect();
    whiteboardSocketRef.current?.disconnect();
  };

  /* ═══════════════════════════════════════════════
     Chat
  ═══════════════════════════════════════════════ */
  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    chatSocketRef.current?.emit('message', {
      sessionId,
      content: chatInput.trim(),
      userName: user?.name,
    });
    setChatInput('');
  };

  /* ═══════════════════════════════════════════════
     Whiteboard
  ═══════════════════════════════════════════════ */
  const drawLine = (x0: number, y0: number, x1: number, y1: number, color: string, size: number, emit: boolean) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (emit) {
      whiteboardSocketRef.current?.emit('draw', { sessionId, x0, y0, x1, y1, color, size });
    }
  };

  const onCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    isDrawingRef.current = true;
    lastPosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    drawLine(lastPosRef.current.x, lastPosRef.current.y, x, y, brushColor, brushSize, true);
    lastPosRef.current = { x, y };
  };

  const onCanvasMouseUp = () => { isDrawingRef.current = false; };

  const clearCanvas = () => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && canvasRef.current) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      whiteboardSocketRef.current?.emit('clear', { sessionId });
    }
  };

  const leaveSession = () => {
    cleanup();
    router.push('/dashboard/sessions');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  /* ═══════════════════════════════════════════════
     Render
  ═══════════════════════════════════════════════ */
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface-950">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-surface-950 text-white overflow-hidden">
      {/* ── Top Bar ──────────────────────────────── */}
      <header className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 bg-surface-900/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <button onClick={leaveSession} className="rounded-lg p-1.5 hover:bg-white/10 transition-colors">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-body-sm font-semibold">{sessionInfo?.title || 'Live Session'}</h1>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-danger-500 animate-pulse" />
              <span className="text-caption text-white/60">Live · {participants.length + 1} participants</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleFullscreen} className="rounded-lg p-2 hover:bg-white/10 transition-colors">
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* ── Main Area ────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video / Whiteboard area */}
        <div className="flex-1 flex flex-col relative">
          {/* Main video feed */}
          <div className={`flex-1 relative ${activePanel === 'whiteboard' ? 'hidden' : ''}`}>
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 h-full w-full object-cover"
            />
            {isVideoOff && (
              <div className="absolute inset-0 flex items-center justify-center bg-surface-900">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-surface-700 text-heading-2 font-bold">
                  {user?.name?.[0]?.toUpperCase() || '?'}
                </div>
              </div>
            )}

            {/* Participant thumbnails */}
            <div className="absolute bottom-4 right-4 flex gap-2">
              {participants.slice(0, 4).map((p) => (
                <div key={p.userId} className="h-24 w-32 rounded-lg bg-surface-800 border border-white/10 flex items-center justify-center overflow-hidden">
                  {p.isVideoOff ? (
                    <span className="text-body-sm font-medium">{p.userName?.[0] || '?'}</span>
                  ) : (
                    <span className="text-caption text-white/60">{p.userName}</span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Whiteboard canvas */}
          {activePanel === 'whiteboard' && (
            <div className="flex-1 relative bg-white">
              {/* Toolbar */}
              <div className="absolute top-3 left-3 z-10 flex items-center gap-2 rounded-lg bg-surface-900/90 backdrop-blur-sm p-2">
                {['#4F46E5', '#EF4444', '#10B981', '#F59E0B', '#000000'].map((color) => (
                  <button
                    key={color}
                    onClick={() => setBrushColor(color)}
                    className={`h-6 w-6 rounded-full border-2 transition-transform ${
                      brushColor === color ? 'border-white scale-125' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <div className="w-px h-6 bg-white/20 mx-1" />
                <select
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="bg-transparent text-white text-caption border border-white/20 rounded px-1.5 py-0.5"
                >
                  <option value="2">2px</option>
                  <option value="3">3px</option>
                  <option value="5">5px</option>
                  <option value="8">8px</option>
                </select>
                <button onClick={clearCanvas} className="text-caption text-white/70 hover:text-white transition-colors px-2">
                  Clear
                </button>
              </div>
              <canvas
                ref={canvasRef}
                width={1920}
                height={1080}
                className="h-full w-full cursor-crosshair"
                onMouseDown={onCanvasMouseDown}
                onMouseMove={onCanvasMouseMove}
                onMouseUp={onCanvasMouseUp}
                onMouseLeave={onCanvasMouseUp}
              />
            </div>
          )}

          {/* ── Bottom Controls ──────────────────── */}
          <div className="flex items-center justify-center gap-3 py-3 bg-surface-900/50 backdrop-blur-sm border-t border-white/10">
            <ControlBtn active={!isMuted} icon={isMuted ? MicOff : Mic} onClick={toggleMute} label={isMuted ? 'Unmute' : 'Mute'} />
            <ControlBtn active={!isVideoOff} icon={isVideoOff ? VideoOff : Video} onClick={toggleVideo} label={isVideoOff ? 'Start video' : 'Stop video'} />
            <ControlBtn active={isScreenSharing} icon={isScreenSharing ? MonitorOff : Monitor} onClick={toggleScreenShare} label="Share screen" />
            <ControlBtn active={isHandRaised} icon={Hand} onClick={() => setIsHandRaised(!isHandRaised)} label="Raise hand" variant="warning" />

            <div className="w-px h-8 bg-white/20 mx-1" />

            <ControlBtn
              active={activePanel === 'chat'}
              icon={MessageSquare}
              onClick={() => setActivePanel(activePanel === 'chat' ? null : 'chat')}
              label="Chat"
            />
            <ControlBtn
              active={activePanel === 'whiteboard'}
              icon={Pencil}
              onClick={() => setActivePanel(activePanel === 'whiteboard' ? null : 'whiteboard')}
              label="Whiteboard"
            />
            <ControlBtn
              active={activePanel === 'participants'}
              icon={Users}
              onClick={() => setActivePanel(activePanel === 'participants' ? null : 'participants')}
              label="Participants"
              badge={participants.length + 1}
            />

            <div className="w-px h-8 bg-white/20 mx-1" />

            <button onClick={leaveSession} className="flex h-10 items-center gap-2 rounded-full bg-danger-600 px-5 text-body-sm font-medium hover:bg-danger-700 transition-colors">
              <Phone className="h-4 w-4 rotate-[135deg]" /> Leave
            </button>
          </div>
        </div>

        {/* ── Side Panel ──────────────────────────── */}
        {(activePanel === 'chat' || activePanel === 'participants') && (
          <aside className="w-80 border-l border-white/10 bg-surface-900/50 backdrop-blur-sm flex flex-col">
            {/* Chat Panel */}
            {activePanel === 'chat' && (
              <>
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h2 className="text-body-sm font-semibold">Chat</h2>
                  <Badge variant="default">{messages.length}</Badge>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg, i) => (
                    <div key={msg.id || i}>
                      <div className="flex items-baseline gap-2">
                        <span className="text-caption font-semibold text-brand-400">{msg.userName}</span>
                        <span className="text-caption text-white/30">
                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-body-sm text-white/80 mt-0.5">{msg.content}</p>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={sendMessage} className="p-3 border-t border-white/10">
                  <div className="flex gap-2">
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 rounded-lg bg-white/10 px-3 py-2 text-body-sm text-white placeholder:text-white/40 outline-none focus:bg-white/15 transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={!chatInput.trim()}
                      className="rounded-lg bg-brand-600 p-2.5 text-white hover:bg-brand-700 disabled:opacity-40 transition-colors"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              </>
            )}

            {/* Participants Panel */}
            {activePanel === 'participants' && (
              <>
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <h2 className="text-body-sm font-semibold">Participants</h2>
                  <Badge variant="default">{participants.length + 1}</Badge>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {/* Self */}
                  <div className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-caption font-bold">
                      {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <p className="text-body-sm font-medium">{user?.name} <span className="text-caption text-white/40">(You)</span></p>
                    </div>
                    <div className="flex gap-1">
                      {isMuted && <MicOff className="h-3.5 w-3.5 text-danger-400" />}
                      {isVideoOff && <VideoOff className="h-3.5 w-3.5 text-danger-400" />}
                    </div>
                  </div>
                  {/* Others */}
                  {participants.map((p) => (
                    <div key={p.userId} className="flex items-center gap-3 rounded-lg bg-white/5 p-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-600 text-caption font-bold">
                        {p.userName?.[0]?.toUpperCase() || '?'}
                      </div>
                      <p className="text-body-sm flex-1">{p.userName}</p>
                      <div className="flex gap-1">
                        {p.isMuted && <MicOff className="h-3.5 w-3.5 text-danger-400" />}
                        {p.isVideoOff && <VideoOff className="h-3.5 w-3.5 text-danger-400" />}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

/* ── Control Button ─────────────────────────── */
function ControlBtn({
  icon: Icon,
  onClick,
  label,
  active = false,
  variant,
  badge,
}: {
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  label: string;
  active?: boolean;
  variant?: 'warning';
  badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
        variant === 'warning' && active
          ? 'bg-warning-600 hover:bg-warning-700'
          : active
          ? 'bg-white/15 hover:bg-white/25'
          : 'bg-white/5 hover:bg-white/10'
      }`}
    >
      <Icon className="h-5 w-5" />
      {badge !== undefined && badge > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold px-1">
          {badge}
        </span>
      )}
    </button>
  );
}
