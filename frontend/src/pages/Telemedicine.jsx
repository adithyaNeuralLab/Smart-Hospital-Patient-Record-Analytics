import React, { useEffect, useRef, useState } from 'react';
import { Video, VideoOff, Mic, MicOff, PhoneCall, PhoneOff, Send, FileText } from 'lucide-react';
import { createPrescriptionApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import PatientSelector from '../components/PatientSelector';

const Telemedicine = () => {
  const { user, isStaff } = useAuth();
  const { socket, connected } = useSocket();
  const { showToast } = useToast();

  const [roomId, setRoomId] = useState('CONSULT-ROOM-101');
  const [inCall, setInCall] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([]);
  const [peers, setPeers] = useState([]);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);
  const streamRef = useRef(null);

  // Digital Rx + consultation summary inside video session
  const [rxForm, setRxForm] = useState({
    patientId: user?.patientId || '',
    medicineName: 'Paracetamol',
    dosage: '500mg',
    frequency: 'Twice daily',
    duration: '5 days',
    instructions: 'Telemedicine e-Rx: hydrate and review if fever persists >48h.',
  });

  useEffect(() => {
    if (!socket) return undefined;

    const onPeerJoined = ({ userName, role }) => {
      setPeers((prev) => [...prev, `${userName} (${role})`]);
      showToast(`${userName} joined room ${roomId}`, 'info');
      initiateWebRtcOffer();
    };

    const onOffer = async ({ offer }) => {
      try {
        const pc = ensurePeerConnection();
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('telemedicine:answer', { roomId, answer });
      } catch {}
    };

    const onAnswer = async ({ answer }) => {
      try {
        if (pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch {}
    };

    const onIce = async ({ candidate }) => {
      try {
        if (pcRef.current && candidate) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch {}
    };

    const onChat = (msg) => {
      setChatLog((prev) => [...prev, msg]);
    };

    socket.on('telemedicine:peer-joined', onPeerJoined);
    socket.on('telemedicine:offer', onOffer);
    socket.on('telemedicine:answer', onAnswer);
    socket.on('telemedicine:ice-candidate', onIce);
    socket.on('telemedicine:chat', onChat);

    return () => {
      socket.off('telemedicine:peer-joined', onPeerJoined);
      socket.off('telemedicine:offer', onOffer);
      socket.off('telemedicine:answer', onAnswer);
      socket.off('telemedicine:ice-candidate', onIce);
      socket.off('telemedicine:chat', onChat);
    };
  }, [socket, roomId]);

  const ensurePeerConnection = () => {
    if (pcRef.current) return pcRef.current;
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    pc.onicecandidate = (evt) => {
      if (evt.candidate && socket) {
        socket.emit('telemedicine:ice-candidate', { roomId, candidate: evt.candidate });
      }
    };
    pc.ontrack = (evt) => {
      if (remoteVideoRef.current && evt.streams[0]) {
        remoteVideoRef.current.srcObject = evt.streams[0];
      }
    };
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => pc.addTrack(track, streamRef.current));
    }
    pcRef.current = pc;
    return pc;
  };

  const initiateWebRtcOffer = async () => {
    try {
      const pc = ensurePeerConnection();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket?.emit('telemedicine:offer', { roomId, offer });
    } catch {}
  };

  const joinRoom = async () => {
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          streamRef.current = stream;
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        } catch {
          showToast('Camera/mic unavailable in browser — joined in signaling/chat mode', 'info');
        }
      }
      ensurePeerConnection();
      socket?.emit('telemedicine:join', { roomId, userName: user?.name, role: user?.role });
      setInCall(true);
      showToast(`Connected to Telemedicine Room ${roomId}`, 'success');
    } catch (err) {
      showToast('Failed to start video session', 'error');
    }
  };

  const leaveRoom = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    socket?.emit('telemedicine:leave', { roomId });
    setInCall(false);
    setPeers([]);
    showToast('Left telemedicine consultation', 'info');
  };

  const toggleTrack = (kind) => {
    const stream = streamRef.current;
    if (!stream) return;
    if (kind === 'audio') {
      stream.getAudioTracks().forEach((t) => {
        t.enabled = !micOn;
      });
      setMicOn(!micOn);
    } else {
      stream.getVideoTracks().forEach((t) => {
        t.enabled = !camOn;
      });
      setCamOn(!camOn);
    }
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msgObj = { sender: user?.name || 'User', message: chatInput.trim(), sentAt: new Date().toISOString() };
    setChatLog((prev) => [...prev, msgObj]);
    socket?.emit('telemedicine:chat', { roomId, sender: msgObj.sender, message: msgObj.message });
    setChatInput('');
  };

  const handleIssueDigitalRx = async (e) => {
    e.preventDefault();
    try {
      await createPrescriptionApi({
        ...rxForm,
        doctorName: user?.name || 'Dr. Sunita Rao',
      });
      showToast('Digital Telemedicine Prescription saved to patient chart', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not create e-Rx', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Video className="h-6 w-6 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            WebRTC Video Telemedicine & Digital e-Prescription
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Peer-to-peer doctor-patient video consultations via Socket.IO signaling ({connected ? 'Signaling Online' : 'Offline'}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            aria-label="Consultation Room ID"
            value={roomId}
            disabled={inCall}
            onChange={(e) => setRoomId(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono"
          />
          {!inCall ? (
            <button
              type="button"
              onClick={joinRoom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              <PhoneCall className="h-4 w-4" aria-hidden="true" /> Join Consultation
            </button>
          ) : (
            <button
              type="button"
              onClick={leaveRoom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              <PhoneOff className="h-4 w-4" aria-hidden="true" /> End Call
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 relative aspect-video flex flex-col justify-between overflow-hidden">
              <video ref={localVideoRef} autoPlay muted playsInline className="absolute inset-0 w-full h-full object-cover" />
              <div className="relative z-10 flex justify-between text-[11px] text-white">
                <span className="rounded-lg bg-black/60 px-2 py-0.5">Local: {user?.name}</span>
                {inCall && <span className="rounded-lg bg-emerald-600/80 px-2 py-0.5">Live</span>}
              </div>
              {inCall && (
                <div className="relative z-10 flex gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => toggleTrack('audio')}
                    aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                    className="rounded-full bg-slate-900/80 p-2 text-white"
                  >
                    {micOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4 text-rose-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleTrack('video')}
                    aria-label={camOn ? 'Turn camera off' : 'Turn camera on'}
                    className="rounded-full bg-slate-900/80 p-2 text-white"
                  >
                    {camOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4 text-rose-400" />}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 p-3 relative aspect-video flex items-center justify-center overflow-hidden">
              <video ref={remoteVideoRef} autoPlay playsInline className="absolute inset-0 w-full h-full object-cover" />
              <div className="relative z-10 text-center text-xs text-slate-300 bg-black/50 rounded-xl px-3 py-2">
                {peers.length > 0 ? `Connected Peer: ${peers[peers.length - 1]}` : 'Waiting for remote clinician/patient to join room...'}
              </div>
            </div>
          </div>

          {isStaff && (
            <form onSubmit={handleIssueDigitalRx} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-sky-500" aria-hidden="true" /> Issue Digital Telemedicine e-Prescription & Summary
              </h2>
              <PatientSelector value={rxForm.patientId} onChange={(val) => setRxForm({ ...rxForm, patientId: val })} />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input required placeholder="Medicine" value={rxForm.medicineName} onChange={(e) => setRxForm({ ...rxForm, medicineName: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                <input required placeholder="Dosage" value={rxForm.dosage} onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                <input required placeholder="Frequency" value={rxForm.frequency} onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
                <input required placeholder="Duration" value={rxForm.duration} onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              </div>
              <input placeholder="Consultation summary & advice" value={rxForm.instructions} onChange={(e) => setRxForm({ ...rxForm, instructions: e.target.value })} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2" />
              <button type="submit" className="rounded-xl bg-sky-600 px-4 py-2 font-bold text-white hover:bg-sky-500">
                Save Digital e-Prescription
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col h-[420px] text-xs">
          <h2 className="text-sm font-bold border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
            Consultation Live Chat
          </h2>
          <div className="flex-1 overflow-y-auto space-y-2">
            {chatLog.length === 0 ? (
              <div className="text-slate-400 text-center pt-10">Messages shared in {roomId} appear here live.</div>
            ) : (
              chatLog.map((m, idx) => (
                <div key={idx} className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2.5">
                  <div className="font-bold text-sky-600 dark:text-sky-400">{m.sender}</div>
                  <div className="mt-0.5">{m.message}</div>
                </div>
              ))
            )}
          </div>
          <form onSubmit={sendChat} className="pt-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type clinical chat note..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <button type="submit" aria-label="Send chat" className="rounded-xl bg-sky-600 p-2 text-white">
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Telemedicine;
