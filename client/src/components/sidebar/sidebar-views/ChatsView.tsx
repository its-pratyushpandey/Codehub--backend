import ChatInput from "@/components/chats/ChatInput"
import ChatList from "@/components/chats/ChatList"

const ChatsView = () => {

    return (
        <div
            className="flex h-full w-full flex-col gap-2 p-4"
        >
            <h1 className="view-title">Group Chat</h1>
            {/* Chat list */}
            <ChatList />
            {/* Chat input */}
            <ChatInput />
        </div>
    )
}

export default ChatsView
