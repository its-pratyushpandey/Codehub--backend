import { Socket } from "socket.io-client"

type SocketId = string

enum SocketEvent {
    JOIN_REQUEST = "join-request",
    JOIN_ACCEPTED = "join-accepted",
    USER_JOINED = "user-joined",
    USER_DISCONNECTED = "user-disconnected",
    SYNC_FILE_STRUCTURE = "sync-file-structure",
    DIRECTORY_CREATED = "directory-created",
    DIRECTORY_UPDATED = "directory-updated",
    DIRECTORY_RENAMED = "directory-renamed",
    DIRECTORY_DELETED = "directory-deleted",
    FILE_CREATED = "file-created",
    FILE_UPDATED = "file-updated",
    FILE_RENAMED = "file-renamed",
    FILE_DELETED = "file-deleted",
    USER_OFFLINE = "offline",
    USER_ONLINE = "online",
    SEND_MESSAGE = "send-message",
    RECEIVE_MESSAGE = "receive-message",
    TYPING_START = "typing-start",
    TYPING_PAUSE = "typing-pause",
    USERNAME_EXISTS = "username-exists",
    REQUEST_DRAWING = "request-drawing",
    SYNC_DRAWING = "sync-drawing",
    DRAWING_UPDATE = "drawing-update",
    WEBRTC_SIGNAL = "webrtc-signal",
    WEBRTC_RETURN_SIGNAL = "webrtc-returning-signal",
    WEBRTC_RECEIVE_SIGNAL = "webrtc-receiving-returned-signal",
    WEBRTC_USER_JOINED = "webrtc-user-joined",
    WEBRTC_SCREEN_SIGNAL = "webrtc-screen-signal",
    WEBRTC_SCREEN_RETURN_SIGNAL = "webrtc-screen-returning-signal",
    WEBRTC_SCREEN_RECEIVE_SIGNAL = "webrtc-screen-receiving-returned-signal",
    WEBRTC_SCREEN_USER_JOINED = "webrtc-screen-user-joined",
    SCREEN_SHARE_STOPPED = "screen-share-stopped",
}

interface SocketContext {
    socket: Socket
}

export { SocketEvent, SocketContext, SocketId }
