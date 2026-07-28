import { DrawingData } from "@/types/app"
import {
    SocketEvent,
    SocketContext as SocketContextType,
    SocketId,
} from "@/types/socket"
import { RemoteUser, USER_STATUS, User } from "@/types/user"
import {
    ReactNode,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react"
import { toast } from "react-hot-toast"
import { Socket, io } from "socket.io-client"
import { useAppContext } from "./AppContext"

const SocketContext = createContext<SocketContextType | null>(null)

export const useSocket = (): SocketContextType => {
    const context = useContext(SocketContext)
    if (!context) {
        throw new Error("useSocket must be used within a SocketProvider")
    }
    return context
}

const DEFAULT_BACKEND_PORT = 3000
const DEV_BACKEND_PORT_SEARCH_RANGE = 10 // 3000..3010

function getBackendUrlCandidates(): string[] {
    const explicit = import.meta.env.VITE_BACKEND_URL as string | undefined
    if (explicit && explicit.trim().length > 0) return [explicit]

    // SSR/Tests safety: fall back to localhost.
    if (typeof window === "undefined") {
        return [`http://localhost:${DEFAULT_BACKEND_PORT}`]
    }

    const base = `${window.location.protocol}//${window.location.hostname}`

    // In dev we may auto-fallback across a small port range.
    const ports = import.meta.env.DEV
        ? Array.from(
              { length: DEV_BACKEND_PORT_SEARCH_RANGE + 1 },
              (_, i) => DEFAULT_BACKEND_PORT + i,
          )
        : [DEFAULT_BACKEND_PORT]

    return ports.map((p) => `${base}:${p}`)
}

const SocketProvider = ({ children }: { children: ReactNode }) => {
    const {
        setUsers,
        status,
        setStatus,
        currentUser,
        setCurrentUser,
        drawingData,
        setDrawingData,
    } = useAppContext()

    const backendUrlCandidates = useMemo(() => getBackendUrlCandidates(), [])
    const candidateIndexRef = useRef(0)
    const hasConnectedRef = useRef(false)
    const switchingRef = useRef(false)
    const currentUserRef = useRef(currentUser)
    const statusRef = useRef(status)
    const drawingDataRef = useRef(drawingData)

    const [backendUrl, setBackendUrl] = useState<string>(
        backendUrlCandidates[0],
    )

    const socket: Socket = useMemo(
		() =>
			io(backendUrl, {
				autoConnect: false,
				timeout: 5000,
				reconnection: true,
				reconnectionAttempts: Number.POSITIVE_INFINITY,
				reconnectionDelay: 500,
				reconnectionDelayMax: 5000,
			}),
		[backendUrl],
	)

    const isExplicitBackendUrl = backendUrlCandidates.length === 1

    useEffect(() => {
        currentUserRef.current = currentUser
    }, [currentUser])

    useEffect(() => {
        statusRef.current = status
    }, [status])

    useEffect(() => {
        drawingDataRef.current = drawingData
    }, [drawingData])

    const handleConnect = useCallback(() => {
        hasConnectedRef.current = true
        switchingRef.current = false

        const latestUser = currentUserRef.current

        // If we were already in a room and the socket reconnected (server restart,
        // flaky network, etc.), re-join so the backend can rebuild room state.
        if (
            statusRef.current === USER_STATUS.JOINED &&
            latestUser.username.trim().length > 0 &&
            latestUser.roomId.trim().length > 0
        ) {
            socket.emit(SocketEvent.JOIN_REQUEST, latestUser)
        }
    }, [socket])

    const handleDisconnect = useCallback((reason: string) => {
        switchingRef.current = false

        if (
            reason !== "io client disconnect" &&
            hasConnectedRef.current &&
            statusRef.current === USER_STATUS.JOINED
        ) {
            toast.loading("Reconnecting to the server...")
        }
    }, [])

    const handleError = useCallback(
        (err: any) => {
            console.log("socket error", err)

            // If no explicit backend URL is configured, try a small port range in dev.
            if (
                import.meta.env.DEV &&
                !isExplicitBackendUrl &&
                !hasConnectedRef.current
            ) {
                const nextIndex = candidateIndexRef.current + 1
                if (
                    !switchingRef.current &&
                    nextIndex < backendUrlCandidates.length
                ) {
                    switchingRef.current = true
                    candidateIndexRef.current = nextIndex
                    const nextUrl = backendUrlCandidates[nextIndex]
                    console.warn(
                        `Failed to connect to ${backendUrl}. Trying ${nextUrl}...`,
                    )

                    socket.disconnect()
                    setBackendUrl(nextUrl)
                    return
                }
            }

            if (!hasConnectedRef.current) {
                setStatus(USER_STATUS.CONNECTION_FAILED)
                toast.dismiss()
                toast.error("Failed to connect to the server")
            }
        },
        [
            backendUrl,
            backendUrlCandidates,
            isExplicitBackendUrl,
            setStatus,
            socket,
        ],
    )

    const handleUsernameExist = useCallback(() => {
        toast.dismiss()
        setStatus(USER_STATUS.INITIAL)
        toast.error(
            "The username you chose already exists in the room. Please choose a different username.",
        )
    }, [setStatus])

    const handleJoiningAccept = useCallback(
        ({ user, users }: { user: User; users: RemoteUser[] }) => {
            setCurrentUser(user)
            setUsers(users)
            toast.dismiss()
            setStatus(USER_STATUS.JOINED)

            if (users.length > 1) {
                toast.loading("Syncing data, please wait...")
            }
        },
        [setCurrentUser, setStatus, setUsers],
    )

    const handleUserLeft = useCallback(
        ({ user }: { user: User }) => {
            toast.success(`${user.username} left the room`)
            setUsers((prev) =>
                prev.filter((u: User) => u.username !== user.username),
            )
        },
        [setUsers],
    )

    const handleRequestDrawing = useCallback(
        ({ socketId }: { socketId: SocketId }) => {
            socket.emit(SocketEvent.SYNC_DRAWING, {
                socketId,
                drawingData: drawingDataRef.current,
            })
        },
        [socket],
    )

    const handleDrawingSync = useCallback(
        ({ drawingData }: { drawingData: DrawingData }) => {
            setDrawingData(drawingData)
        },
        [setDrawingData],
    )

    useEffect(() => {
        switchingRef.current = false
        socket.on("connect", handleConnect)
        socket.on("disconnect", handleDisconnect)
        socket.on("connect_error", handleError)
        socket.on("connect_failed", handleError)
        socket.on(SocketEvent.USERNAME_EXISTS, handleUsernameExist)
        socket.on(SocketEvent.JOIN_ACCEPTED, handleJoiningAccept)
        socket.on(SocketEvent.USER_DISCONNECTED, handleUserLeft)
        socket.on(SocketEvent.REQUEST_DRAWING, handleRequestDrawing)
        socket.on(SocketEvent.SYNC_DRAWING, handleDrawingSync)

        socket.connect()

        return () => {
            socket.off("connect", handleConnect)
            socket.off("disconnect", handleDisconnect)
            socket.off("connect_error", handleError)
            socket.off("connect_failed", handleError)
            socket.off(SocketEvent.USERNAME_EXISTS, handleUsernameExist)
            socket.off(SocketEvent.JOIN_ACCEPTED, handleJoiningAccept)
            socket.off(SocketEvent.USER_DISCONNECTED, handleUserLeft)
            socket.off(SocketEvent.REQUEST_DRAWING, handleRequestDrawing)
            socket.off(SocketEvent.SYNC_DRAWING, handleDrawingSync)

            socket.disconnect()
        }
    }, [
        handleDrawingSync,
        handleConnect,
        handleDisconnect,
        handleError,
        handleJoiningAccept,
        handleRequestDrawing,
        handleUserLeft,
        handleUsernameExist,
        setUsers,
        socket,
    ])

    return (
        <SocketContext.Provider
            value={{
                socket,
            }}
        >
            {children}
        </SocketContext.Provider>
    )
}

export { SocketProvider }
export default SocketContext
