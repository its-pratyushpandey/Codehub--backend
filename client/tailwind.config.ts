/** @type {import('tailwindcss').Config} */
export default {
    content: ["./src/**/*.{jsx,tsx}", "./*.html"],
    theme: {
        extend: {
            colors: {
                dark: "#0B0F1A",          
                darkHover: "rgba(255, 255, 255, 0.05)", 
                darker: "#0D1117",
                darkest: "#111827",
                light: "#F8FAFC",         
                primary: "#6366F1",       
                primaryGlow: "rgba(99, 102, 241, 0.15)",
                accentCyan: "#22D3EE",
                accentPurple: "#A78BFA",
                danger: "#EF4444",        
                success: "#10B981",       
            },
            fontFamily: {
                poppins: ["Inter", "sans-serif"],
            },
            animation: {
                "up-down": "up-down 4s ease-in-out infinite alternate",
                "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
            },
        },
    },
    plugins: [],
}
