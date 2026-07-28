import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { useViews } from "@/context/ViewContext"
import { ACTIVITY_STATE } from "@/types/app"
import { SocketEvent } from "@/types/socket"
import { VIEWS } from "@/types/view"
import { IoCodeSlash } from "react-icons/io5"
import { MdOutlineDraw } from "react-icons/md"
import { PiPlay, PiUsers, PiChats } from "react-icons/pi"
import { LuFiles } from "react-icons/lu"
import { IoSettingsOutline } from "react-icons/io5"
import cn from "classnames"
import { Tooltip } from "react-tooltip"

function Navbar() {
    const {
        activeView,
        setActiveView,
        isSidebarOpen,
        setIsSidebarOpen,
    } = useViews()
    const { activityState, setActivityState } = useAppContext()
    const { socket } = useSocket()
    
    // Instead of just clicking to open/close the active view, we toggle
    const handleToggleView = (viewName: VIEWS) => {
        if (viewName === activeView) {
            setIsSidebarOpen(!isSidebarOpen)
        } else {
            setIsSidebarOpen(true)
            setActiveView(viewName)
        }
    }

    const changeActivityState = () => {
        if (activityState === ACTIVITY_STATE.CODING) {
            setActivityState(ACTIVITY_STATE.DRAWING)
            socket.emit(SocketEvent.REQUEST_DRAWING)
        } else {
            setActivityState(ACTIVITY_STATE.CODING)
        }
    }

    const NavItem = ({ name, icon, view }: { name: string, icon: JSX.Element, view: VIEWS }) => {
        const isActive = activeView === view && isSidebarOpen
        return (
            <button
                onClick={() => handleToggleView(view)}
                className={cn(
                    "relative flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm transition-all duration-200 hover:scale-[1.02]",
                    isActive 
                        ? "text-primary font-semibold" 
                        : "text-gray-400 hover:text-white"
                )}
            >
                {icon}
                <span className="hidden sm:block">{name}</span>
                {isActive && (
                    <span className="absolute -bottom-1 left-0 w-full h-[2px] rounded-t-lg bg-gradient-to-r from-accentCyan to-primary shadow-[0_-2px_10px_rgba(99,102,241,0.8)]" />
                )}
            </button>
        )
    }

    return (
        <header className="flex h-16 w-full items-center justify-between border-b border-white/5 bg-white/5 backdrop-blur-xl px-6 shadow-sm z-50 shrink-0">
            {/* Left: Branding & Room ID */}
            <div className="flex items-center gap-4">
                <div className="text-xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-accentCyan to-primary">CodeHub</div>
                <div className="hidden md:flex ml-4 px-3 py-1 rounded-md bg-white/5 border border-white/10 text-xs font-medium text-gray-300">
                    Workspace • Main
                </div>
            </div>

            {/* Middle: Navigation Items */}
            <div className="flex items-center justify-center gap-2">
                <NavItem name="Files" icon={<LuFiles size={20} />} view={VIEWS.FILES} />
                <NavItem name="Chat" icon={<PiChats size={20} />} view={VIEWS.CHATS} />
                <NavItem name="Users" icon={<PiUsers size={20} />} view={VIEWS.CLIENTS} />
                <NavItem name="Run" icon={<PiPlay size={20} />} view={VIEWS.RUN} />
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-4">
                 <button className="hidden sm:flex items-center justify-center px-4 py-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-white hover:shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all duration-200 text-sm font-medium hover:scale-[1.02]">
                    Share
                 </button>

                 <button
                    onClick={changeActivityState}
                    className="flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 text-white hover:bg-white/10 border border-white/10 transition-all text-sm font-medium hover:scale-[1.02]"
                    data-tooltip-id="activity-state-tooltip"
                    data-tooltip-content={
                        activityState === ACTIVITY_STATE.CODING
                            ? "Switch to Whiteboard"
                            : "Switch to IDE"
                    }
                >
                    {activityState === ACTIVITY_STATE.CODING ? (
                        <MdOutlineDraw size={18} />
                    ) : (
                        <IoCodeSlash size={18} />
                    )}
                    <span className="hidden sm:block">
                        {activityState === ACTIVITY_STATE.CODING ? "Whiteboard" : "IDE"}
                    </span>
                </button>

                <button
                    onClick={() => handleToggleView(VIEWS.SETTINGS)}
                    className={cn(
                        "p-1.5 rounded-md transition-colors",
                        activeView === VIEWS.SETTINGS && isSidebarOpen ? "bg-primary/10 text-primary" : "text-gray-400 hover:bg-darkHover hover:text-white"
                    )}
                >
                    <IoSettingsOutline size={22} />
                </button>

                <Tooltip 
                    id="activity-state-tooltip"
                    place="bottom"
                    className="!z-50 text-xs"
                />
            </div>
        </header>
    )
}

export default Navbar