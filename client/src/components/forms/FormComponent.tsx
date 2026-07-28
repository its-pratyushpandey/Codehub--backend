import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { SocketEvent } from "@/types/socket"
import { USER_STATUS } from "@/types/user"
import { ChangeEvent, FormEvent, useEffect, useRef } from "react"
import { toast } from "react-hot-toast"
import { useLocation, useNavigate } from "react-router-dom"
import { v4 as uuidv4 } from "uuid"
import { FiHash, FiUser, FiZap } from "react-icons/fi"

const FormComponent = () => {
    const location = useLocation()
    const { currentUser, setCurrentUser, status, setStatus } = useAppContext()
    const { socket } = useSocket()

    const usernameRef = useRef<HTMLInputElement | null>(null)
    const navigate = useNavigate()

    const createNewRoomId = () => {
        setCurrentUser({ ...currentUser, roomId: uuidv4() })
        toast.success("Created a new Room Id")
        usernameRef.current?.focus()
    }

    const handleInputChanges = (e: ChangeEvent<HTMLInputElement>) => {
        const name = e.target.name
        const value = e.target.value
        setCurrentUser({ ...currentUser, [name]: value })
    }

    const validateForm = () => {
        if (currentUser.username.trim().length === 0) {
            toast.error("Enter your username")
            return false
        } else if (currentUser.roomId.trim().length === 0) {
            toast.error("Enter a room id")
            return false
        } else if (currentUser.roomId.trim().length < 5) {
            toast.error("ROOM Id must be at least 5 characters long")
            return false
        } else if (currentUser.username.trim().length < 3) {
            toast.error("Username must be at least 3 characters long")
            return false
        }
        return true
    }

    const joinRoom = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (status === USER_STATUS.ATTEMPTING_JOIN) return
        if (!validateForm()) return
        toast.loading("Joining room...")
        setStatus(USER_STATUS.ATTEMPTING_JOIN)
        socket.emit(SocketEvent.JOIN_REQUEST, currentUser)
    }

    useEffect(() => {
        if (currentUser.roomId.length > 0) return
        if (location.state?.roomId) {
            setCurrentUser({ ...currentUser, roomId: location.state.roomId })
            if (currentUser.username.length === 0) {
                toast.success("Enter your username")
            }
        }
    }, [currentUser, location.state?.roomId, setCurrentUser])

    useEffect(() => {
        if (status === USER_STATUS.DISCONNECTED && !socket.connected) {
            socket.connect()
            return
        }

        if (status === USER_STATUS.JOINED) {
            const username = currentUser.username
            navigate(`/editor/${currentUser.roomId}`, {
                state: {
                    username,
                },
            })
        }
    }, [currentUser, navigate, socket, status])

    return (
        <div className="flex w-full flex-col items-center justify-center">
            <div className="flex flex-col items-center gap-1 mb-6 w-full">
                <div className="flex items-center justify-center gap-2 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-extrabold text-2xl shadow-lg shadow-blue-500/30">
                        C
                    </div>
                    <div className="text-4xl font-extrabold tracking-tighter text-white">
                        Code<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Hub</span>
                    </div>
                </div>
                <p className="text-sm text-gray-400 text-center font-medium">Join your collaborative workspace</p>
            </div>
            
            <form onSubmit={joinRoom} className="flex w-full flex-col gap-6">
                <div className="flex flex-col gap-1.5 text-left w-full">
                    <label htmlFor="roomId" className="text-xs font-semibold tracking-wide text-gray-300 uppercase">Room ID</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <FiHash className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            name="roomId"
                            id="roomId"
                            placeholder="Enter or generate ID"
                            autoComplete="off"
                            className="w-full rounded-xl border border-gray-700/50 bg-[#1e212f] pl-10 pr-3 py-3.5 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:bg-[#232738] focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all font-mono shadow-sm"
                            onChange={handleInputChanges}
                            value={currentUser.roomId}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5 text-left w-full">
                    <label htmlFor="username" className="text-xs font-semibold tracking-wide text-gray-300 uppercase">Username</label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <FiUser className="text-gray-500" />
                        </div>
                        <input
                            type="text"
                            name="username"
                            id="username"
                            placeholder="Enter your display name"
                            autoComplete="off"
                            className="w-full rounded-xl border border-gray-700/50 bg-[#1e212f] pl-10 pr-3 py-3.5 text-sm text-gray-100 placeholder-gray-500 focus:border-blue-500 focus:bg-[#232738] focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-all shadow-sm"
                            onChange={handleInputChanges}
                            value={currentUser.username}
                            ref={usernameRef}
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3.5 text-sm font-bold text-white shadow-[0_4px_14px_rgba(37,99,235,0.4)] hover:bg-blue-500 hover:shadow-[0_6px_20px_rgba(37,99,235,0.5)] hover:-translate-y-[1px] transition-all flex items-center justify-center gap-2"
                >
                    Join Workspace
                </button>
            </form>
            
            <div className="mt-6 flex items-center justify-center w-full relative">
                <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-700/50"></div>
                </div>
                <div className="relative bg-[#161821] px-4 text-xs font-semibold text-gray-500 uppercase">Or</div>
            </div>

            <div className="mt-6 flex items-center justify-center w-full">
                <button
                    className="flex items-center justify-center gap-2 w-full rounded-xl border border-white/10 bg-white/5 py-3 hover:bg-white/10 transition-colors cursor-pointer select-none text-sm text-gray-300 font-medium"
                    onClick={createNewRoomId}
                    type="button"
                >
                    <FiZap className="w-4 h-4 text-yellow-400" />
                    Generate Unique ID
                </button>
            </div>
        </div>
    )
}

export default FormComponent
