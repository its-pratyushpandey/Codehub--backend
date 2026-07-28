import FormComponent from "@/components/forms/FormComponent"
import { FiCheckCircle } from "react-icons/fi"
import { motion } from "framer-motion"
import { useEffect, useRef } from "react"
import gsap from "gsap"

function HomePage() {
    const titleRef = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (titleRef.current) {
            gsap.fromTo(titleRef.current, 
                { opacity: 0, y: 30 }, 
                { opacity: 1, y: 0, duration: 1, ease: "power3.out", delay: 0.2 }
            );
        }
    }, []);

    return (
        <div className="relative min-h-screen flex flex-col bg-[#0b0c10] text-gray-100 overflow-hidden">
            {/* Ambient Background Glows */}
            <motion.div 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="absolute top-[-20%] left-[-10%] h-[700px] w-[700px] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none"
            ></motion.div>
            <motion.div 
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 1.5, ease: "easeOut", delay: 0.2 }}
                className="absolute bottom-[-20%] right-[-10%] h-[700px] w-[700px] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none"
            ></motion.div>

            {/* Navigation/Header area */}
            <motion.header 
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="w-full flex items-center justify-between p-6 md:px-12 z-10 sticky top-0 bg-[#0b0c10]/80 backdrop-blur-md border-b border-white/5"
            >
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-500/20">C</div>
                    <div className="text-2xl font-extrabold tracking-tighter text-white">
                        Code<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">Hub</span>
                    </div>
                </div>
            </motion.header>

            {/* Main Hero Content */}
            <div className="flex flex-1 flex-col lg:flex-row items-center justify-between p-6 md:p-14 lg:px-24 gap-12 lg:gap-8 z-10 max-w-7xl mx-auto w-full">
                {/* Left Text / Info */}
                <div className="w-full lg:w-1/2 flex flex-col gap-8 text-center lg:text-left z-10 items-center lg:items-start">
                    <motion.div 
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
                        className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 w-fit"
                    >
                        <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
                        <span className="text-xs font-semibold tracking-wide text-blue-300 uppercase">Workspace Engine 2.0</span>
                    </motion.div>

                    <h1 ref={titleRef} className="text-5xl sm:text-6xl lg:text-7xl font-extrabold leading-[1.15] tracking-tight">
                        Transform Your <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
                            Development Workflow
                        </span>
                    </h1>

                    <motion.p 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut", delay: 0.5 }}
                        className="text-gray-400 text-lg sm:text-xl max-w-xl leading-relaxed font-light"
                    >
                        State-of-the-art real-time collaborative code editor and whiteboard. 
                        Engineered for elite remote teams to write, execute, and map out concepts instantly.
                    </motion.p>

                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut", delay: 0.6 }}
                        className="flex flex-col sm:flex-row gap-6 mt-2"
                    >
                        <div className="flex items-center gap-2">
                            <FiCheckCircle className="text-blue-400 w-5 h-5 flex-shrink-0" />
                            <span className="text-gray-300 font-medium">Real-time Sync</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <FiCheckCircle className="text-purple-400 w-5 h-5 flex-shrink-0" />
                            <span className="text-gray-300 font-medium">Integrated Whiteboard</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <FiCheckCircle className="text-indigo-400 w-5 h-5 flex-shrink-0" />
                            <span className="text-gray-300 font-medium">Instant Execution</span>
                        </div>
                    </motion.div>
                </div>

                {/* Right Hero Visual & Form */}
                <motion.div 
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
                    className="w-full lg:w-1/2 flex flex-col items-center lg:items-end xl:items-center justify-center relative gap-8 z-10"
                >
                    {/* Glassmorphic Form Card */}
                    <div className="w-full max-w-[420px] rounded-3xl border border-white/10 bg-[#161821]/90 backdrop-blur-2xl p-8 py-10 shadow-[0_0_40px_rgba(0,0,0,0.5)]">
                        <FormComponent />
                    </div>
                </motion.div>
            </div>
        </div>
    )
}

export default HomePage;