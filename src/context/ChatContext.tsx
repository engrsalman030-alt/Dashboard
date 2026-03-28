import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy, doc } from 'firebase/firestore';
import { db as firestoreDb } from '../firebase';
import { useAuth } from './AuthContext';
import type { ChatMessage, Conversation, CallSession } from '../data/types';
import * as db from '../data/db';

interface ChatContextType {
    conversations: Conversation[];
    activeConversation: Conversation | null;
    messages: ChatMessage[];
    incomingCall: CallSession | null;
    localStream: MediaStream | null;
    remoteStream: MediaStream | null;
    setActiveConversation: (conv: Conversation | null) => void;
    sendMessage: (text: string, attachment?: { fileName: string; fileUrl: string; fileType: string; fileSize: number }) => Promise<void>;
    deleteMessage: (messageId: string) => Promise<void>;
    startCall: (receiverId: string, type: 'voice' | 'video') => Promise<void>;
    acceptCall: () => void;
    endCall: () => void;
    setIncomingCall: (call: CallSession | null) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
    const { currentUser } = useAuth();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [incomingCall, setIncomingCall] = useState<CallSession | null>(null);

    // Subscribe to Conversations
    useEffect(() => {
        if (!currentUser) return;

        let unsubscribe: (() => void) | undefined;

        const loadConvsFromLocalStorage = () => {
            try {
                const lsConvs = JSON.parse(localStorage.getItem('dashboard_conversations') || '[]') as Conversation[];
                const lsFiltered = lsConvs.filter(c => c.participants.includes(currentUser.id));
                setConversations(lsFiltered.sort((a, b) =>
                    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
                ));
            } catch {
                setConversations([]);
            }
        };

        try {
            const q = query(
                collection(firestoreDb!, 'conversations'),
                where('participants', 'array-contains', currentUser.id)
            );

            unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const firestoreConvs = snapshot.docs.map(doc => doc.data() as Conversation);
                    
                    let merged = firestoreConvs;
                    try {
                        const lsConvs = JSON.parse(localStorage.getItem('dashboard_conversations') || '[]') as Conversation[];
                        const lsFiltered = lsConvs.filter(c => c.participants.includes(currentUser.id));
                        
                        const mergedMap = new Map();
                        lsFiltered.forEach(c => mergedMap.set(c.id, c));
                        firestoreConvs.forEach(c => mergedMap.set(c.id, c));
                        merged = Array.from(mergedMap.values());
                    } catch {}

                    setConversations(merged.sort((a, b) =>
                        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
                    ));
                },
                (_error) => {
                    console.warn('Firestore conversation query failed, using localStorage fallback:', _error.message);
                    loadConvsFromLocalStorage();
                }
            );
        } catch {
            loadConvsFromLocalStorage();
        }

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [currentUser]);
    // Subscribe to Messages for Active Conversation
    useEffect(() => {
        // Always clear messages immediately when conversation changes
        setMessages([]);

        if (!activeConversation) {
            return;
        }

        const convId = activeConversation.id;
        let unsubscribe: (() => void) | undefined;

        try {
            const q = query(
                collection(firestoreDb!, 'messages'),
                where('conversationId', '==', convId),
                orderBy('createdAt', 'asc')
            );

            unsubscribe = onSnapshot(
                q,
                (snapshot) => {
                    const firestoreMsgs = snapshot.docs.map(doc => doc.data() as ChatMessage);
                    
                    let merged = firestoreMsgs;
                    try {
                        const lsMessages = JSON.parse(localStorage.getItem('dashboard_messages') || '[]') as ChatMessage[];
                        const lsFiltered = lsMessages.filter(m => m.conversationId === convId);
                        
                        const mergedMap = new Map();
                        lsFiltered.forEach(m => mergedMap.set(m.id, m));
                        firestoreMsgs.forEach(m => mergedMap.set(m.id, m));
                        
                        merged = Array.from(mergedMap.values()).sort((a, b) => 
                            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                        );
                    } catch {}

                    setMessages(merged);
                },
                (_error) => {
                    // Firestore query failed (likely missing composite index)
                    // Fall back to localStorage
                    console.warn('Firestore message query failed, using localStorage fallback:', _error.message);
                    loadMessagesFromLocalStorage(convId);
                }
            );
        } catch {
            // Firestore not available at all, use localStorage
            loadMessagesFromLocalStorage(convId);
        }

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [activeConversation?.id]);

    // Helper to load messages from localStorage filtered by conversationId
    const loadMessagesFromLocalStorage = (convId: string) => {
        try {
            const allMessages = JSON.parse(localStorage.getItem('dashboard_messages') || '[]') as ChatMessage[];
            const filtered = allMessages
                .filter(m => m.conversationId === convId)
                .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
            setMessages(filtered);
        } catch {
            setMessages([]);
        }
    };

    // Subscribe to Incoming Calls
    useEffect(() => {
        if (!currentUser) return;

        const q = query(
            collection(firestoreDb!, 'calls'),
            where('receiverId', '==', currentUser.id),
            where('status', '==', 'offering')
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (!snapshot.empty) {
                setIncomingCall(snapshot.docs[0].data() as CallSession);
            } else {
                setIncomingCall(null);
            }
        });

        return () => unsubscribe();
    }, [currentUser]);

    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [pc, setPc] = useState<RTCPeerConnection | null>(null);

    const servers = {
        iceServers: [
            { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] },
        ],
        iceCandidatePoolSize: 10,
    };

    // Initialize Peer Connection
    const initPC = () => {
        const _pc = new RTCPeerConnection(servers);

        _pc.ontrack = (event) => {
            setRemoteStream(event.streams[0]);
        };

        setPc(_pc);
        return _pc;
    };

    // Subscribe to Active Call Signaling
    useEffect(() => {
        if (!incomingCall && !pc) return;
        const callId = incomingCall?.id;
        if (!callId) return;

        const unsubscribe = onSnapshot(doc(firestoreDb!, 'calls', callId), async (snapshot: any) => {
            const data = snapshot.data() as CallSession;
            if (!data || !pc) return;

            // Handle Answer
            if (data.status === 'connected' && data.answer && !pc.currentRemoteDescription) {
                const answerDescription = new RTCSessionDescription(data.answer as RTCSessionDescriptionInit);
                await pc.setRemoteDescription(answerDescription);
            }

            // Handle ICE Candidates
            if (data.iceCandidates && data.iceCandidates.length > 0) {
                data.iceCandidates.forEach(candidate => {
                    pc.addIceCandidate(new RTCIceCandidate(candidate));
                });
            }

            if (data.status === 'ended') {
                cleanupCall();
            }
        });

        return () => unsubscribe();
    }, [incomingCall, pc]);

    const cleanupCall = () => {
        localStream?.getTracks().forEach(track => track.stop());
        pc?.close();
        setLocalStream(null);
        setRemoteStream(null);
        setPc(null);
        setIncomingCall(null);
    };

    const handleSendMessage = async (text: string, attachment?: { fileName: string; fileUrl: string; fileType: string; fileSize: number }) => {
        if (!activeConversation || !currentUser) return;
        
        let type: 'text' | 'image' | 'file' | 'audio' | 'video' = 'text';
        if (attachment) {
            if (attachment.fileType.startsWith('image/')) type = 'image';
            else if (attachment.fileType.startsWith('audio/')) type = 'audio';
            else if (attachment.fileType.startsWith('video/')) type = 'video';
            else type = 'file';
        }

        const sentMsg = await db.sendMessage({
            conversationId: activeConversation.id,
            senderId: currentUser.id,
            text: text || (attachment ? attachment.fileName : ''),
            type,
            ...(attachment && {
                fileName: attachment.fileName,
                fileUrl: attachment.fileUrl,
                fileType: attachment.fileType,
                fileSize: attachment.fileSize,
            })
        });
        
        // Optimistically update the local state so the message appears immediately
        setMessages((prev) => {
            if (prev.find(m => m.id === sentMsg.id)) return prev;
            return [...prev, sentMsg];
        });
    };

    const handleDeleteMessage = async (messageId: string) => {
        if (!activeConversation) return;

        // Optimistically remove the message from local state
        setMessages(prev => prev.filter(m => m.id !== messageId));

        await db.deleteMessage(messageId);
    };

    const startCall = async (receiverId: string, type: 'voice' | 'video') => {
        if (!currentUser) return;
        const stream = await navigator.mediaDevices.getUserMedia({
            video: type === 'video',
            audio: true
        });
        setLocalStream(stream);

        const _pc = initPC();
        stream.getTracks().forEach(track => _pc.addTrack(track, stream));

        _pc.onicecandidate = (event) => {
            if (event.candidate) {
                db.addIceCandidate(session.id, event.candidate.toJSON());
            }
        };

        const offerDescription = await _pc.createOffer();
        await _pc.setLocalDescription(offerDescription);

        const session = await db.createCallSession(currentUser.id, receiverId, type, {
            type: offerDescription.type,
            sdp: offerDescription.sdp
        });
        setIncomingCall(session); // Treat as outbound but reuse state
    };

    const acceptCall = async () => {
        if (!incomingCall || !currentUser) return;

        const stream = await navigator.mediaDevices.getUserMedia({
            video: incomingCall.type === 'video',
            audio: true
        });
        setLocalStream(stream);

        const _pc = initPC();
        stream.getTracks().forEach(track => _pc.addTrack(track, stream));

        _pc.onicecandidate = (event) => {
            if (event.candidate) {
                db.addIceCandidate(incomingCall.id, event.candidate.toJSON());
            }
        };

        const offerDescription = new RTCSessionDescription(incomingCall.offer as RTCSessionDescriptionInit);
        await _pc.setRemoteDescription(offerDescription);

        const answerDescription = await _pc.createAnswer();
        await _pc.setLocalDescription(answerDescription);

        await db.updateCallSession(incomingCall.id, {
            answer: {
                type: answerDescription.type,
                sdp: answerDescription.sdp
            },
            status: 'connected'
        });
    };

    const endCall = () => {
        if (!incomingCall) return;
        db.updateCallSession(incomingCall.id, { status: 'ended', endedAt: new Date().toISOString() });
        cleanupCall();
    };

    return (
        <ChatContext.Provider value={{
            conversations,
            activeConversation,
            messages,
            incomingCall,
            localStream,
            remoteStream,
            setActiveConversation,
            sendMessage: handleSendMessage,
            deleteMessage: handleDeleteMessage,
            startCall,
            acceptCall,
            endCall,
            setIncomingCall
        }}>
            {children}
            {/* We'll inject the overlay here or in App.tsx */}
        </ChatContext.Provider>
    );
}

export const useChat = () => {
    const context = useContext(ChatContext);
    if (context === undefined) {
        throw new Error('useChat must be used within a ChatProvider');
    }
    return context;
};
