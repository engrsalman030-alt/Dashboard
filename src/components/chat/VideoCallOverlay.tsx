import { useRef, useEffect } from 'react';
import { useChat } from '../../context/ChatContext';
import { useData } from '../../context/DataContext';
import { PhoneOff, Video, Mic } from 'lucide-react';

export default function VideoCallOverlay() {
    const { incomingCall, endCall, acceptCall, localStream, remoteStream } = useChat();
    const { users } = useData();
    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
        }
    }, [localStream]);

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
        }
    }, [remoteStream]);

    if (!incomingCall) return null;

    const otherUser = users.find(u =>
        u.id === (incomingCall.callerId === incomingCall.receiverId ? incomingCall.receiverId :
            (incomingCall.status === 'offering' ? incomingCall.callerId : incomingCall.receiverId))
    );

    return (
        <div className="call-overlay">
            <div className="call-window">
                {incomingCall.status === 'offering' ? (
                    <div className="call-incoming">
                        <div className="call-incoming__avatar">
                            <img src={otherUser?.avatar} alt="" />
                        </div>
                        <h3>{otherUser?.name}</h3>
                        <p>Incoming {incomingCall.type} call...</p>
                        <div className="call-incoming__actions">
                            <button className="call-btn btn--accept" onClick={acceptCall}>
                                <Video size={24} />
                            </button>
                            <button className="call-btn btn--decline" onClick={endCall}>
                                <PhoneOff size={24} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="call-active">
                        <video
                            ref={remoteVideoRef}
                            autoPlay
                            playsInline
                            className="video-remote"
                        />
                        <div className="video-local-container">
                            <video
                                ref={localVideoRef}
                                autoPlay
                                playsInline
                                muted
                                className="video-local"
                            />
                        </div>

                        <div className="call-controls">
                            <button className="call-ctrl-btn"><Mic size={20} /></button>
                            <button className="call-ctrl-btn"><Video size={20} /></button>
                            <button className="call-ctrl-btn btn--hangup" onClick={endCall}>
                                <PhoneOff size={20} />
                            </button>
                        </div>

                        <div className="call-info">
                            <span>{otherUser?.name}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
