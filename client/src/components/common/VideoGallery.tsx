import { useEffect, useMemo, useRef, type ComponentType, type ReactNode } from "react";
import Draggable from "react-draggable";
import screenfull from "screenfull";
import { useAppContext } from "@/context/AppContext";
import { useWebRTC } from "@/context/WebRTCContext";
import {
    FiMaximize2,
    FiMic,
    FiMicOff,
    FiMonitor,
    FiStopCircle,
    FiVideo,
    FiVideoOff,
} from "react-icons/fi";
import useWindowDimensions from "@/hooks/useWindowDimensions";
import cn from "classnames";

const DraggableContainer = Draggable as unknown as ComponentType<{
    children?: ReactNode
    bounds?: string
    disabled?: boolean
}>

const VideoPlayer = ({
    stream,
    isLocal = false,
}: {
    stream: MediaStream | null;
    isLocal?: boolean;
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    if (!stream) return null;

    return (
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={isLocal}
            className={cn(
                "w-full h-full object-cover rounded-lg transform mt-1 shadow-md border border-white/10",
                {
                    "scale-x-[-1]": isLocal,
                },
            )}
        />
    );
};

const ScreenShareTile = ({
    stream,
    label,
    isLocal = false,
}: {
    stream: MediaStream | null;
    label: string;
    isLocal?: boolean;
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
        }
    }, [stream]);

    if (!stream) return null;

    const requestFullScreen = () => {
        if (!videoRef.current) return;

        if (screenfull.isEnabled) {
            screenfull.request(videoRef.current);
            return;
        }

        if (videoRef.current.requestFullscreen) {
            videoRef.current.requestFullscreen();
        }
    };

    return (
        <div className="relative group w-full h-full overflow-hidden rounded-xl border border-white/10 bg-black/50 shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted={isLocal}
                className="h-full w-full object-contain"
            />
            <div className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white/90">
                {label}
            </div>
            <button
                type="button"
                onClick={requestFullScreen}
                className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white/90 opacity-100 transition md:opacity-0 md:group-hover:opacity-100"
                aria-label="Open fullscreen"
                title="Open fullscreen"
            >
                <FiMaximize2 size={14} />
            </button>
        </div>
    );
};

function VideoGallery() {
    const {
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
    } = useWebRTC();
    const { users, currentUser } = useAppContext();
    const { isMobile } = useWindowDimensions();

    const remoteUserIds = Object.keys(remoteStreams);
    const remoteScreenIds = Object.keys(remoteScreenStreams);
    const hasAnyStream =
        Boolean(localStream) ||
        Boolean(localScreenStream) ||
        remoteUserIds.length > 0 ||
        remoteScreenIds.length > 0;
    const totalScreenTiles =
        (localScreenStream ? 1 : 0) + remoteScreenIds.length;
    const canShareScreen = Boolean(
        typeof navigator !== "undefined" &&
            navigator.mediaDevices?.getDisplayMedia,
    );

    const userLabelById = useMemo(() => {
        const map = new Map<string, string>();
        users.forEach((user) => {
            map.set(user.socketId, user.username);
        });
        return map;
    }, [users]);

    const getUserLabel = (socketId: string) => {
        return userLabelById.get(socketId) || "Guest";
    };
    
    if (!hasAnyStream) return null;

    return (
        <>
            {totalScreenTiles > 0 && (
                <div
                    className={cn(
                        "fixed z-40 flex flex-col gap-2 rounded-2xl border border-white/10 bg-[#0B0F1A]/85 p-2 shadow-[0_16px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl",
                        {
                            "left-1/2 top-20 h-[48vh] w-[min(1080px,90vw)] -translate-x-1/2":
                                !isMobile,
                            "left-2 right-2 top-16 h-[45vh]": isMobile,
                        },
                    )}
                >
                    <div className="flex items-center justify-between px-1 text-[11px] uppercase tracking-[0.24em] text-white/60">
                        <span>Screen share</span>
                        <span className="text-white/50">{totalScreenTiles} active</span>
                    </div>
                    <div
                        className={cn("grid flex-1 gap-2", {
                            "grid-cols-1": totalScreenTiles <= 1,
                            "sm:grid-cols-2": totalScreenTiles > 1,
                            "lg:grid-cols-3": totalScreenTiles > 2,
                        })}
                    >
                        {localScreenStream && (
                            <ScreenShareTile
                                stream={localScreenStream}
                                isLocal
                                label={`${
                                    currentUser.username || "You"
                                } - Screen`}
                            />
                        )}
                        {remoteScreenIds.map((socketId) => (
                            <ScreenShareTile
                                key={socketId}
                                stream={remoteScreenStreams[socketId]}
                                label={`${getUserLabel(socketId)} - Screen`}
                            />
                        ))}
                    </div>
                </div>
            )}

            <DraggableContainer bounds="parent" disabled={isMobile}>
                <div
                    className={cn(
                        "absolute z-50 flex flex-col gap-2 rounded-xl border border-white/5 bg-[#0B0F1A]/80 p-2 shadow-[4px_0_24px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all cursor-grab active:cursor-grabbing",
                        {
                            "bottom-4 right-4 w-[220px] max-h-[80vh] overflow-y-auto":
                                !isMobile,
                            "top-20 right-2 w-[140px] max-h-[50vh] overflow-y-auto":
                                isMobile,
                        },
                    )}
                >
                    {localStream && (
                        <div className="relative group">
                            <VideoPlayer stream={localStream} isLocal />
                            <div className="absolute left-2 bottom-2 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white/90">
                                {currentUser.username || "You"}
                            </div>
                            <div className="absolute bottom-2 right-2 flex items-center justify-center gap-2 rounded-full bg-black/60 px-2.5 py-1.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                                <button
                                    type="button"
                                    onClick={toggleAudio}
                                    className={cn(
                                        "rounded-full p-1.5 text-white transition-colors",
                                        {
                                            "bg-red-500 hover:bg-red-600": isAudioMuted,
                                            "bg-white/20 hover:bg-white/30": !isAudioMuted,
                                        },
                                    )}
                                    aria-label="Toggle microphone"
                                    title="Toggle microphone"
                                >
                                    {isAudioMuted ? (
                                        <FiMicOff size={14} />
                                    ) : (
                                        <FiMic size={14} />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={toggleVideo}
                                    className={cn(
                                        "rounded-full p-1.5 text-white transition-colors",
                                        {
                                            "bg-red-500 hover:bg-red-600": isVideoMuted,
                                            "bg-white/20 hover:bg-white/30": !isVideoMuted,
                                        },
                                    )}
                                    aria-label="Toggle camera"
                                    title="Toggle camera"
                                >
                                    {isVideoMuted ? (
                                        <FiVideoOff size={14} />
                                    ) : (
                                        <FiVideo size={14} />
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={
                                        isScreenSharing
                                            ? stopScreenShare
                                            : startScreenShare
                                    }
                                    className={cn(
                                        "rounded-full p-1.5 text-white transition-colors",
                                        {
                                            "bg-red-500 hover:bg-red-600": isScreenSharing,
                                            "bg-white/20 hover:bg-white/30": !isScreenSharing,
                                            "opacity-50 cursor-not-allowed":
                                                !canShareScreen,
                                        },
                                    )}
                                    aria-label={
                                        isScreenSharing
                                            ? "Stop screen share"
                                            : "Start screen share"
                                    }
                                    title={
                                        isScreenSharing
                                            ? "Stop screen share"
                                            : "Start screen share"
                                    }
                                    disabled={!canShareScreen}
                                >
                                    {isScreenSharing ? (
                                        <FiStopCircle size={14} />
                                    ) : (
                                        <FiMonitor size={14} />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}

                    {remoteUserIds.map((socketId) => (
                        <div key={socketId} className="relative">
                            <VideoPlayer stream={remoteStreams[socketId]} />
                            <div className="absolute left-2 bottom-2 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white/90">
                                {getUserLabel(socketId)}
                            </div>
                        </div>
                    ))}
                </div>
            </DraggableContainer>
        </>
    );
}

export default VideoGallery;
