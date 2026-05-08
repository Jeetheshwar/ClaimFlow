with open('frontend/src/pages/LandingPage.tsx', 'r') as f:
    content = f.read()

# Make the enterprise and solo node cards cleaner
content = content.replace('bg-white/60 border border-slate-200/60 backdrop-blur-2xl hover:bg-white/80 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)]', 'bg-white/40 border border-white/60 backdrop-blur-2xl hover:bg-white/60 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.8)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)]')

with open('frontend/src/pages/LandingPage.tsx', 'w') as f:
    f.write(content)
