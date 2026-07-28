import { useViews } from "@/context/ViewContext"
import cn from "classnames"

function SidebarPanel() {
    const { activeView, isSidebarOpen, viewComponents } = useViews()

    return (
        <aside
            className={cn(
                "flex h-full flex-col bg-white/5 backdrop-blur-xl border-r border-white/10 transition-all duration-300 ease-in-out z-20 shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.2)]",
                {
                    "w-0 border-r-0 overflow-hidden opacity-0": !isSidebarOpen,
                    "w-full sm:min-w-[340px] sm:max-w-[340px] p-2": isSidebarOpen,
                }
            )}
        >
            <div className="flex flex-1 w-full flex-col h-full bg-[#0B0F1A]/80 rounded-xl border border-white/5 p-4 shadow-inner overflow-hidden">
                {viewComponents[activeView]}
            </div>
        </aside>
    )
}

export default SidebarPanel