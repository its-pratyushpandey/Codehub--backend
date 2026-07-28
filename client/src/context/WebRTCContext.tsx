import { ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Peer from "simple-peer";
import { useSocket } from "./SocketContext";

import { SocketEvent } from "@/types/socket";
import { RemoteUser } from "@/types/user";

interface WebRTCContextType {
    localStream: MediaStream | null;
    remoteStreams: Record<string, MediaStream>;
    localScreenStream: MediaStream | null;
    remoteScreenStreams: Record<string, MediaStream>;
    toggleAudio: () => void;
    toggleVideo: () => void;
    startScreenShare: () => Promise<void>;
    stopScreenShare: () => void;
    isAudioMuted: boolean;
    isVideoMuted: boolean;
    isScreenSharing: boolean;
}

const WebRTCContext = createContext<WebRTCContextType | null>(null);

export const useWebRTC = (): WebRTCContextType => {
    const context = useContext(WebRTCContext);
    if (!context) {
        throw new Error("useWebRTC must be used within a WebRTCProvider");
    }
    return context;
};

const WebRTCProvider = ({ children }: { children: ReactNode }) => {
    const { socket } = useSocket();
    
    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
    const [peers, setPeers] = useState<Record<string, Peer.Instance>>({});
    const [joinAcceptedUsers, setJoinAcceptedUsers] = useState<RemoteUser[]>([]);

    const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
    const [remoteScreenStreams, setRemoteScreenStreams] = useState<Record<string, MediaStream>>({});
    const [, setScreenSendPeers] = useState<Record<string, Peer.Instance>>({});
    const [, setScreenReceivePeers] = useState<Record<string, Peer.Instance>>({});
    
    const [isAudioMuted, setIsAudioMuted] = useState(false);
    const [isVideoMuted, setIsVideoMuted] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    const localStreamRef = useRef<MediaStream | null>(null);
    const pendingCameraSignalsRef = useRef<
        Array<{ signal: Peer.SignalData; callerID: string }>
    >([]);

    // Initialize local stream
    useEffect(() => {
        navigator.mediaDevices
            .getUserMedia({ video: true, audio: true })
            .then((stream) => {
                setLocalStream(stream);
            })
            .catch((err) => {
                console.error("Error accessing media devices.", err);
            });

        return () => {
            if (localStream) {
                localStream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    useEffect(() => {
        localStreamRef.current = localStream;
    }, [localStream]);

    const toggleAudio = useCallback(() => {
        if (localStream) {
            const audioTrack = localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsAudioMuted(!audioTrack.enabled);
            }
        }
    }, [localStream]);

    const toggleVideo = useCallback(() => {
        if (localStream) {
            const videoTrack = localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsVideoMuted(!videoTrack.enabled);
            }
        }
    }, [localStream]);

    const createPeer = useCallback(
        (userToSignal: string, callerID: string, stream: MediaStream) => {
            if (!socket) return null;

            const peer = new Peer({
                initiator: true,
                trickle: false,
                stream,
            });

            peer.on("signal", (signal) => {
                socket.emit(SocketEvent.WEBRTC_SIGNAL, {
                    userToSignal,
                    callerID,
                    signal,
                });
            });

            return peer;
        },
        [socket],
    );

    const addPeer = useCallback(
        (incomingSignal: Peer.SignalData, callerID: string, stream: MediaStream) => {
            if (!socket) return null;

            const peer = new Peer({
                initiator: false,
                trickle: false,
                stream,
            });

            peer.on("signal", (signal) => {
                socket.emit(SocketEvent.WEBRTC_RETURN_SIGNAL, { signal, callerID });
            });

            peer.signal(incomingSignal);

            return peer;
        },
        [socket],
    );

    const createScreenPeer = useCallback(
        (userToSignal: string, callerID: string, stream: MediaStream) => {
            if (!socket) return null;

            const peer = new Peer({
                initiator: true,
                trickle: false,
                stream,
            });

            peer.on("signal", (signal) => {
                socket.emit(SocketEvent.WEBRTC_SCREEN_SIGNAL, {
                    userToSignal,
                    callerID,
                    signal,
                });
            });

            return peer;
        },
        [socket],
    );

    const addScreenPeer = useCallback(
        (incomingSignal: Peer.SignalData, callerID: string) => {
            if (!socket) return null;

            const peer = new Peer({
                initiator: false,
                trickle: false,
            });

            peer.on("signal", (signal) => {
                socket.emit(SocketEvent.WEBRTC_SCREEN_RETURN_SIGNAL, {
                    signal,
                    callerID,
                });
            });

            peer.signal(incomingSignal);

            return peer;
        },
        [socket],
    );

    const stopScreenShare = useCallback(() => {
        if (localScreenStream) {
            localScreenStream.getTracks().forEach((track) => track.stop());
        }

        setLocalScreenStream(null);
        setIsScreenSharing(false);

        setScreenSendPeers((prev) => {
            Object.values(prev).forEach((peer) => peer.destroy());
            return {};
        });

        if (socket?.id) {
            socket.emit(SocketEvent.SCREEN_SHARE_STOPPED, { socketId: socket.id });
        }
    }, [localScreenStream, socket]);

    const startScreenShare = useCallback(async () => {
        if (!socket || isScreenSharing) return;

        if (!navigator.mediaDevices?.getDisplayMedia) {
            console.error("Screen sharing is not supported in this browser.");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });
            setLocalScreenStream(stream);
            setIsScreenSharing(true);

            const [track] = stream.getVideoTracks();
            if (track) {
                track.onended = () => {
                    stopScreenShare();
                };
            }

            if (!socket.id) return;

            const peersToCreate: Record<string, Peer.Instance> = {};
            Object.keys(peers).forEach((socketId) => {
                const peer = createScreenPeer(
                    socketId,
                    socket.id as string,
                    stream,
                );
                if (!peer) return;
                peersToCreate[socketId] = peer;
            });

            if (Object.keys(peersToCreate).length > 0) {
                setScreenSendPeers((prev) => ({ ...prev, ...peersToCreate }));
            }
        } catch (err) {
            console.error("Error sharing screen.", err);
        }
    }, [createScreenPeer, isScreenSharing, peers, socket, stopScreenShare]);

    useEffect(() => {
        if (!socket) return;

        const handleJoinAccepted = ({ users }: { users: RemoteUser[] }) => {
            setJoinAcceptedUsers(users);
        };

        socket.on(SocketEvent.JOIN_ACCEPTED, handleJoinAccepted);

        return () => {
            socket.off(SocketEvent.JOIN_ACCEPTED, handleJoinAccepted);
        };
    }, [socket]);

    useEffect(() => {
        if (!socket || !localStream || !socket.id || joinAcceptedUsers.length === 0) return;

        setPeers((prev) => {
            let updatedPeers = prev;
            joinAcceptedUsers.forEach((user) => {
                if (user.socketId === socket.id) return;
                if (updatedPeers[user.socketId]) return;

                const peer = createPeer(user.socketId, socket.id as string, localStream);
                if (!peer) return;

                peer.on("stream", (currentStream) => {
                    setRemoteStreams((current) => ({
                        ...current,
                        [user.socketId]: currentStream,
                    }));
                });

                if (updatedPeers === prev) {
                    updatedPeers = { ...prev };
                }
                updatedPeers[user.socketId] = peer;
            });

            return updatedPeers;
        });
    }, [createPeer, joinAcceptedUsers, localStream, socket]);

    useEffect(() => {
        if (!socket) return;

        const handleUserJoined = (payload: { signal: Peer.SignalData; callerID: string }) => {
            const stream = localStreamRef.current;
            if (!stream) {
                pendingCameraSignalsRef.current.push(payload);
                return;
            }

            const peer = addPeer(payload.signal, payload.callerID, stream);
            if (!peer) return;

            peer.on("stream", (currentStream) => {
                setRemoteStreams((prev) => ({
                    ...prev,
                    [payload.callerID]: currentStream,
                }));
            });

            setPeers((prev) => ({ ...prev, [payload.callerID]: peer }));
        };

        const handleReceivingSignal = (payload: { signal: Peer.SignalData; id: string }) => {
            setPeers((prev) => {
                const item = prev[payload.id];
                if (item) {
                    item.signal(payload.signal);
                }
                return prev;
            });
        };

        const handleUserDisconnected = ({ user }: { user: RemoteUser }) => {
            const socketId = user?.socketId;
            if (!socketId) return;
            setPeers((prev) => {
                if (prev[socketId]) {
                    prev[socketId].destroy();
                    const newPeers = { ...prev };
                    delete newPeers[socketId];
                    return newPeers;
                }
                return prev;
            });

            setRemoteStreams((prev) => {
                if (prev[socketId]) {
                    const newStreams = { ...prev };
                    delete newStreams[socketId];
                    return newStreams;
                }
                return prev;
            });
        };

        socket.on(SocketEvent.WEBRTC_USER_JOINED, handleUserJoined);
        socket.on(SocketEvent.WEBRTC_RECEIVE_SIGNAL, handleReceivingSignal);
        socket.on(SocketEvent.USER_DISCONNECTED, handleUserDisconnected);

        return () => {
            socket.off(SocketEvent.WEBRTC_USER_JOINED, handleUserJoined);
            socket.off(SocketEvent.WEBRTC_RECEIVE_SIGNAL, handleReceivingSignal);
            socket.off(SocketEvent.USER_DISCONNECTED, handleUserDisconnected);
        };
    }, [addPeer, socket]);

    useEffect(() => {
        if (!localStream || pendingCameraSignalsRef.current.length === 0) return;

        const pendingSignals = [...pendingCameraSignalsRef.current];
        pendingCameraSignalsRef.current = [];

        pendingSignals.forEach((payload) => {
            setPeers((prev) => {
                if (prev[payload.callerID]) return prev;

                const peer = addPeer(payload.signal, payload.callerID, localStream);
                if (!peer) return prev;

                peer.on("stream", (currentStream) => {
                    setRemoteStreams((current) => ({
                        ...current,
                        [payload.callerID]: currentStream,
                    }));
                });

                return { ...prev, [payload.callerID]: peer };
            });
        });
    }, [addPeer, localStream]);

    useEffect(() => {
        if (!socket) return;

        const handleScreenUserJoined = (payload: { signal: Peer.SignalData; callerID: string }) => {
            const peer = addScreenPeer(payload.signal, payload.callerID);
            if (!peer) return;

            peer.on("stream", (currentStream) => {
                setRemoteScreenStreams((prev) => ({
                    ...prev,
                    [payload.callerID]: currentStream,
                }));
            });

            setScreenReceivePeers((prev) => ({ ...prev, [payload.callerID]: peer }));
        };

        const handleScreenReceivingSignal = (payload: { signal: Peer.SignalData; id: string }) => {
            setScreenSendPeers((prev) => {
                const item = prev[payload.id];
                if (item) {
                    item.signal(payload.signal);
                }
                return prev;
            });
        };

        const handleUserJoined = ({ user }: { user: RemoteUser }) => {
            if (!isScreenSharing || !localScreenStream || !socket.id) return;
            if (user.socketId === socket.id) return;

            const peer = createScreenPeer(
                user.socketId,
                socket.id as string,
                localScreenStream,
            );
            if (!peer) return;

            setScreenSendPeers((prev) => ({ ...prev, [user.socketId]: peer }));
        };

        const handleScreenShareStopped = ({ socketId }: { socketId: string }) => {
            setRemoteScreenStreams((prev) => {
                if (!prev[socketId]) return prev;
                const updatedStreams = { ...prev };
                delete updatedStreams[socketId];
                return updatedStreams;
            });

            setScreenReceivePeers((prev) => {
                if (!prev[socketId]) return prev;
                prev[socketId].destroy();
                const updatedPeers = { ...prev };
                delete updatedPeers[socketId];
                return updatedPeers;
            });
        };

        const handleUserDisconnected = ({ user }: { user: RemoteUser }) => {
            const socketId = user?.socketId;
            if (!socketId) return;

            setRemoteScreenStreams((prev) => {
                if (!prev[socketId]) return prev;
                const updatedStreams = { ...prev };
                delete updatedStreams[socketId];
                return updatedStreams;
            });

            setScreenSendPeers((prev) => {
                if (!prev[socketId]) return prev;
                prev[socketId].destroy();
                const updatedPeers = { ...prev };
                delete updatedPeers[socketId];
                return updatedPeers;
            });

            setScreenReceivePeers((prev) => {
                if (!prev[socketId]) return prev;
                prev[socketId].destroy();
                const updatedPeers = { ...prev };
                delete updatedPeers[socketId];
                return updatedPeers;
            });
        };

        socket.on(SocketEvent.WEBRTC_SCREEN_USER_JOINED, handleScreenUserJoined);
        socket.on(SocketEvent.WEBRTC_SCREEN_RECEIVE_SIGNAL, handleScreenReceivingSignal);
        socket.on(SocketEvent.SCREEN_SHARE_STOPPED, handleScreenShareStopped);
        socket.on(SocketEvent.USER_JOINED, handleUserJoined);
        socket.on(SocketEvent.USER_DISCONNECTED, handleUserDisconnected);

        return () => {
            socket.off(SocketEvent.WEBRTC_SCREEN_USER_JOINED, handleScreenUserJoined);
            socket.off(SocketEvent.WEBRTC_SCREEN_RECEIVE_SIGNAL, handleScreenReceivingSignal);
            socket.off(SocketEvent.SCREEN_SHARE_STOPPED, handleScreenShareStopped);
            socket.off(SocketEvent.USER_JOINED, handleUserJoined);
            socket.off(SocketEvent.USER_DISCONNECTED, handleUserDisconnected);
        };
    }, [
        addScreenPeer,
        createScreenPeer,
        isScreenSharing,
        localScreenStream,
        socket,
    ]);

    return (
        <WebRTCContext.Provider
            value={{
                localStream,
                remoteStreams,
                localScreenStream,
                remoteScreenStreams,
                toggleAudio,
                toggleVideo,
                startScreenShare,
                stopScreenShare,
                isAudioMuted,
                isVideoMuted,
                isScreenSharing,
            }}
        >
            {children}
        </WebRTCContext.Provider>
    );
};

export { WebRTCProvider };
export default WebRTCContext;
