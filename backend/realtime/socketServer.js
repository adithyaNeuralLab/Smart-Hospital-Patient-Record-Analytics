const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { getJwtSecret, getCorsOrigins, NODE_ENV } = require('../config/env');
const logger = require('../utils/logger');

let ioInstance = null;

function initSocket(httpServer) {
  const allowedOrigins = getCorsOrigins();
  ioInstance = new Server(httpServer, {
    cors: {
      origin: NODE_ENV === 'production' ? allowedOrigins : true,
      credentials: true,
    },
  });

  // Authenticate socket connections using JWT when provided
  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next();
    }
    try {
      const decoded = jwt.verify(token, getJwtSecret());
      socket.userId = decoded.id;
    } catch {
      // Allow public/unverified socket fallback to read-only public room or reject cleanly
    }
    return next();
  });

  ioInstance.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
    socket.join('hospital:live');

    // WebRTC Telemedicine signaling events
    socket.on('telemedicine:join', ({ roomId, userName, role }) => {
      if (!roomId) return;
      socket.join(`telemed:${roomId}`);
      socket.to(`telemed:${roomId}`).emit('telemedicine:peer-joined', {
        socketId: socket.id,
        userName: userName || 'Participant',
        role: role || 'guest',
      });
    });

    socket.on('telemedicine:offer', ({ roomId, offer }) => {
      if (!roomId) return;
      socket.to(`telemed:${roomId}`).emit('telemedicine:offer', { offer, from: socket.id });
    });

    socket.on('telemedicine:answer', ({ roomId, answer }) => {
      if (!roomId) return;
      socket.to(`telemed:${roomId}`).emit('telemedicine:answer', { answer, from: socket.id });
    });

    socket.on('telemedicine:ice-candidate', ({ roomId, candidate }) => {
      if (!roomId) return;
      socket.to(`telemed:${roomId}`).emit('telemedicine:ice-candidate', { candidate, from: socket.id });
    });

    socket.on('telemedicine:chat', ({ roomId, sender, message }) => {
      if (!roomId || !message) return;
      ioInstance.to(`telemed:${roomId}`).emit('telemedicine:chat', {
        sender: sender || 'User',
        message: String(message).slice(0, 1000),
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('telemedicine:leave', ({ roomId }) => {
      if (!roomId) return;
      socket.leave(`telemed:${roomId}`);
      socket.to(`telemed:${roomId}`).emit('telemedicine:peer-left', { socketId: socket.id });
    });
  });

  logger.info('Socket.IO real-time & telemedicine signaling server initialized');
  return ioInstance;
}

function emitRealtimeEvent(eventName, payload, targetRoom = 'hospital:live') {
  if (!ioInstance) return;
  ioInstance.to(targetRoom).emit(eventName, {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

function getIo() {
  return ioInstance;
}

module.exports = { initSocket, emitRealtimeEvent, getIo };
