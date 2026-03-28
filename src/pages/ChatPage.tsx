import React, { useState, useRef, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { Send, Phone, Video, Search, MoreVertical, X, Plus, MessageCircle, Paperclip, FileText, Download, Mic, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import * as db from '../data/db';

function getInitials(name: string): string {
    return name
        .split(' ')
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

function getAvatarColor(name: string): string {
    const colors = [
        '#4f46e5', '#7c3aed', '#2563eb', '#0891b2',
        '#059669', '#d97706', '#e11d48', '#9333ea'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

function Avatar({ src, name, size = 48 }: { src?: string; name: string; size?: number }) {
    if (src) {
        return <img src={src} alt={name} style={{ width: size, height: size, borderRadius: size > 44 ? 18 : 14, objectFit: 'cover' }} />;
    }
    const initials = getInitials(name);
    const bg = getAvatarColor(name);
    return (
        <div
            className="avatar-initials"
            style={{
                width: size,
                height: size,
                borderRadius: size > 44 ? 18 : 14,
                background: bg,
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: size * 0.38,
                flexShrink: 0,
                letterSpacing: '0.05em',
            }}
        >
            {initials}
        </div>
    );
}

export default function ChatPage() {
    const { currentUser } = useAuth();
    const { users } = useData();
    const {
        conversations,
        activeConversation,
        setActiveConversation,
        messages,
        sendMessage,
        deleteMessage,
        startCall
    } = useChat();

    const [messageText, setMessageText] = useState('');
    const [showUserSearch, setShowUserSearch] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.stop();
                mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedFile(file);
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = () => setFilePreview(reader.result as string);
            reader.readAsDataURL(file);
        } else {
            setFilePreview(null);
        }
    };

    const clearFile = () => {
        setSelectedFile(null);
        setFilePreview(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunksRef.current.push(e.data);
            };

            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);

            timerRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (err) {
            console.error('Error accessing microphone', err);
            alert('Microphone access is required to record audio.');
        }
    };

    const stopRecording = (send: boolean = true) => {
        if (!mediaRecorderRef.current) return;

        mediaRecorderRef.current.onstop = async () => {
            if (send && audioChunksRef.current.length > 0) {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.onload = async () => {
                    const dataUrl = reader.result as string;
                    await sendMessage('', {
                        fileName: `Voice Message.webm`,
                        fileUrl: dataUrl,
                        fileType: 'audio/webm',
                        fileSize: audioBlob.size,
                    });
                };
                reader.readAsDataURL(audioBlob);
            }
            audioChunksRef.current = [];
        };

        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        if (timerRef.current) clearInterval(timerRef.current);
    };

    const cancelRecording = () => {
        stopRecording(false);
    };

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!messageText.trim() && !selectedFile) return;

        if (selectedFile) {
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = reader.result as string;
                await sendMessage(messageText, {
                    fileName: selectedFile.name,
                    fileUrl: dataUrl,
                    fileType: selectedFile.type,
                    fileSize: selectedFile.size,
                });
                setMessageText('');
                clearFile();
            };
            reader.readAsDataURL(selectedFile);
        } else {
            await sendMessage(messageText);
            setMessageText('');
        }
    };

    const getOtherParticipant = (participants: string[]) => {
        const otherId = participants.find(id => id !== currentUser?.id);
        return users.find(u => u.id === otherId);
    };

    const filteredUsers = users.filter(u =>
        u.id !== currentUser?.id &&
        u.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="chat-page">
            <div className="chat-container">
                {/* Sidebar */}
                <div className="chat-sidebar">
                    <div className="chat-sidebar__header">
                        <h2>Messages</h2>
                        <button
                            className="chat-new-btn"
                            onClick={() => setShowUserSearch(true)}
                            title="New Conversation"
                        >
                            <Plus size={20} />
                        </button>
                    </div>

                    <div className="chat-list">
                        {conversations.length === 0 ? (
                            <div className="chat-list__empty">
                                <div className="chat-list__empty-icon">
                                    <MessageCircle size={40} strokeWidth={1.5} />
                                </div>
                                <p className="chat-list__empty-title">No conversations yet</p>
                                <p className="chat-list__empty-desc">Click the + button above to start chatting with a teammate</p>
                            </div>
                        ) : (
                            conversations.map(conv => {
                                const otherUser = getOtherParticipant(conv.participants);
                                const isActive = activeConversation?.id === conv.id;

                                return (
                                    <div
                                        key={conv.id}
                                        className={`chat-item ${isActive ? 'chat-item--active' : ''}`}
                                        onClick={() => setActiveConversation(conv)}
                                    >
                                        <div className="chat-item__avatar">
                                            <Avatar src={otherUser?.avatar} name={otherUser?.name || '?'} size={48} />
                                            {otherUser?.isActive && <span className="status-indicator status-indicator--online" />}
                                        </div>
                                        <div className="chat-item__info">
                                            <div className="chat-item__top">
                                                <span className="chat-item__name">{otherUser?.name}</span>
                                                {conv.lastMessage && (
                                                    <span className="chat-item__time">
                                                        {format(new Date(conv.lastMessage.createdAt), 'HH:mm')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="chat-item__preview">
                                                {conv.lastMessage?.text || 'Started a conversation'}
                                            </p>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Chat Area */}
                <div className="chat-main">
                    {activeConversation ? (
                        <>
                            <div className="chat-header">
                                <div className="chat-header__user">
                                    <div className="chat-header__avatar">
                                        <Avatar
                                            src={getOtherParticipant(activeConversation.participants)?.avatar}
                                            name={getOtherParticipant(activeConversation.participants)?.name || '?'}
                                            size={44}
                                        />
                                    </div>
                                    <div>
                                        <span className="chat-header__name">
                                            {getOtherParticipant(activeConversation.participants)?.name}
                                        </span>
                                        <span className="chat-header__status">
                                            {getOtherParticipant(activeConversation.participants)?.isActive ? '● Online' : '○ Offline'}
                                        </span>
                                    </div>
                                </div>
                                <div className="chat-header__actions">
                                    <button onClick={() => startCall(getOtherParticipant(activeConversation.participants)!.id, 'voice')} title="Voice Call">
                                        <Phone size={18} />
                                    </button>
                                    <button onClick={() => startCall(getOtherParticipant(activeConversation.participants)!.id, 'video')} title="Video Call">
                                        <Video size={18} />
                                    </button>
                                    <button title="More options">
                                        <MoreVertical size={18} />
                                    </button>
                                </div>
                            </div>

                            <div className="chat-messages">
                                {messages.length === 0 && (
                                    <div className="chat-messages__empty">
                                        <MessageCircle size={48} strokeWidth={1} />
                                        <p>No messages yet. Say hello! 👋</p>
                                    </div>
                                )}
                                {messages.map((msg, idx) => {
                                    const isMine = msg.senderId === currentUser?.id;
                                    return (
                                        <div
                                            key={msg.id || idx}
                                            className={`chat-msg ${isMine ? 'chat-msg--mine' : 'chat-msg--theirs'}`}
                                            onMouseEnter={() => setHoveredMessageId(msg.id)}
                                            onMouseLeave={() => setHoveredMessageId(null)}
                                            style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}
                                        >
                                            {isMine && hoveredMessageId === msg.id && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (window.confirm('Delete this message?')) {
                                                            deleteMessage(msg.id);
                                                        }
                                                    }}
                                                    title="Delete message"
                                                    style={{
                                                        background: 'none',
                                                        border: 'none',
                                                        color: '#ef4444',
                                                        cursor: 'pointer',
                                                        padding: '6px',
                                                        borderRadius: '50%',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        marginLeft: isMine ? 0 : 'auto',
                                                        marginRight: isMine ? 'auto' : 0,
                                                    }}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                            <div className="chat-msg__bubble">
                                                {msg.type === 'image' && msg.fileUrl && (
                                                    <div className="chat-msg__image">
                                                        <img src={msg.fileUrl} alt={msg.fileName || 'image'} />
                                                    </div>
                                                )}
                                                {msg.type === 'file' && msg.fileUrl && (
                                                    <a href={msg.fileUrl} download={msg.fileName} className="chat-msg__file">
                                                        <div className="chat-msg__file-icon">
                                                            <FileText size={22} />
                                                        </div>
                                                        <div className="chat-msg__file-info">
                                                            <span className="chat-msg__file-name">{msg.fileName}</span>
                                                            <span className="chat-msg__file-size">{msg.fileSize ? formatFileSize(msg.fileSize) : ''}</span>
                                                        </div>
                                                        <Download size={16} />
                                                    </a>
                                                )}
                                                {msg.type === 'audio' && msg.fileUrl && (
                                                    <div className="chat-msg__audio" style={{ padding: '4px 0', minWidth: '220px' }}>
                                                        <audio controls src={msg.fileUrl} style={{ width: '100%', height: '36px', outline: 'none' }} />
                                                    </div>
                                                )}
                                                {msg.text && <p>{msg.text}</p>}
                                                <span className="chat-msg__time">
                                                    {format(new Date(msg.createdAt), 'HH:mm')}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            <div className="chat-input-container">
                                {selectedFile && (
                                    <div className="chat-attachment-preview">
                                        {filePreview ? (
                                            <img src={filePreview} alt="preview" className="chat-attachment-preview__img" />
                                        ) : (
                                            <div className="chat-attachment-preview__file">
                                                <FileText size={20} />
                                                <span>{selectedFile.name}</span>
                                            </div>
                                        )}
                                        <span className="chat-attachment-preview__size">{formatFileSize(selectedFile.size)}</span>
                                        <button className="chat-attachment-preview__remove" onClick={clearFile} type="button">
                                            <X size={16} />
                                        </button>
                                    </div>
                                )}
                                <form className="chat-input" onSubmit={handleSend}>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        onChange={handleFileSelect}
                                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
                                        style={{ display: 'none' }}
                                    />
                                    {isRecording ? (
                                        <div style={{ display: 'flex', alignItems: 'center', flex: 1, gap: '12px', padding: '0 12px', color: '#e11d48' }}>
                                            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#e11d48', opacity: recordingTime % 2 === 0 ? 1 : 0.5, transition: 'opacity 0.5s' }} />
                                            <span style={{ fontWeight: 600, flex: 1 }}>Recording... {formatTime(recordingTime)}</span>
                                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <button type="button" onClick={cancelRecording} style={{ background: 'rgba(100, 116, 139, 0.1)', border: 'none', color: '#64748b', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex' }} title="Cancel">
                                                    <Trash2 size={18} />
                                                </button>
                                                <button type="button" onClick={() => stopRecording(true)} style={{ background: '#e11d48', border: 'none', color: '#fff', cursor: 'pointer', padding: '8px', borderRadius: '50%', display: 'flex' }} title="Send Voice Message">
                                                    <Send size={18} />
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <input
                                                type="text"
                                                placeholder={selectedFile ? 'Add a caption...' : 'Type a message...'}
                                                value={messageText}
                                                onChange={(e) => setMessageText(e.target.value)}
                                            />
                                            <div className="chat-input__actions">
                                                <button
                                                    type="button"
                                                    className="chat-input__attach"
                                                    onClick={() => fileInputRef.current?.click()}
                                                    title="Attach file or screenshot"
                                                >
                                                    <Paperclip size={20} />
                                                </button>
                                                {messageText.trim() || selectedFile ? (
                                                    <button type="submit">
                                                        <Send size={18} />
                                                    </button>
                                                ) : (
                                                    <button type="button" onClick={startRecording} style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '8px', display: 'flex', outline: 'none' }} title="Record Voice Message">
                                                        <Mic size={20} />
                                                    </button>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="chat-empty-state">
                            <div className="chat-empty-state__illus">
                                <div className="chat-empty-state__circle" />
                                <div className="chat-empty-state__icon">
                                    <MessageCircle size={80} strokeWidth={1.2} />
                                </div>
                            </div>
                            <h3>Your Messages</h3>
                            <p>Select a teammate from your directory to start chatting</p>
                            <button className="chat-start-btn" onClick={() => setShowUserSearch(true)}>
                                <Plus size={18} />
                                Start New Chat
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* User Search Modal */}
            {showUserSearch && (
                <div className="chat-modal-overlay" onClick={() => setShowUserSearch(false)}>
                    <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="chat-modal__header">
                            <h3>New Conversation</h3>
                            <button className="chat-modal__close" onClick={() => setShowUserSearch(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="chat-modal__search">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search teammates..."
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="chat-modal__list">
                            {filteredUsers.map(user => (
                                <div
                                    key={user.id}
                                    className="chat-modal__item"
                                    onClick={async () => {
                                        const existing = conversations.find(c => c.participants.includes(user.id));
                                        if (existing) {
                                            setActiveConversation(existing);
                                        } else if (currentUser) {
                                            const newConv = await db.createConversation([currentUser.id, user.id]);
                                            setActiveConversation(newConv);
                                        }
                                        setShowUserSearch(false);
                                    }}
                                >
                                    <Avatar src={user.avatar} name={user.name} size={44} />
                                    <div className="chat-modal__user-info">
                                        <span className="chat-modal__name">{user.name}</span>
                                        <span className="chat-modal__desc">{user.designation}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
