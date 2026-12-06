import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);

  useEffect(() => {
    if (!user?.token) {
      setConnected(false);
      return undefined;
    }

    const s = io({
      auth: { token: user.token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    const pushEvent = (type, data) => {
      setLiveEvents((prev) => [{ type, ...data, id: Date.now() + Math.random() }, ...prev.slice(0, 24)]);
    };

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));

    s.on('admission:created', (data) => {
      pushEvent('Admission', data);
      showToast(`New admission ${data.admissionId} (${data.department})`, 'info');
    });
    s.on('bed:updated', (data) => pushEvent('Bed Update', data));
    s.on('appointment:updated', (data) => pushEvent('Appointment', data));
    s.on('lab:critical', (data) => {
      pushEvent('Critical Lab', data);
      showToast(data.message || `Critical lab alert: ${data.testId}`, 'error', 6000);
    });
    s.on('emergency:triage', (data) => {
      pushEvent('Emergency', data);
      if (data.message) showToast(data.message, 'error', 5500);
    });
    s.on('billing:transaction', (data) => pushEvent('Billing', data));
    s.on('notification:new', (data) => {
      pushEvent('Notification', data);
      showToast(data.title || 'New hospital notification', 'info');
    });

    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user?.token]);

  return (
    <SocketContext.Provider value={{ socket, connected, liveEvents }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
