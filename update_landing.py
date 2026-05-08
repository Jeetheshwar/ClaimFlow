import re

with open('frontend/src/pages/LandingPage.tsx', 'r') as f:
    content = f.read()

# Update aura colors to be more premium
content = content.replace('bg-[#FAFAFA]', 'bg-slate-50')
content = content.replace('via-[#FAFAFA]/60 to-[#FAFAFA]', 'via-slate-50/60 to-slate-50')

content = content.replace('bg-orange-300/30 blur-[140px]', 'bg-indigo-400/20 blur-[160px]')
content = content.replace('bg-sky-300/30 blur-[160px]', 'bg-purple-400/20 blur-[180px]')
content = content.replace('bg-emerald-300/20 blur-[120px]', 'bg-rose-400/20 blur-[140px]')
content = content.replace('animate-pulse', 'animate-aura-pulse')

# Update Nav styles
content = content.replace('bg-white/60 border border-slate-200/60 backdrop-blur-3xl shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)]', 'bg-white/40 border border-white/60 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.8)]')

# Update Hero text gradient
content = content.replace('from-slate-900 via-slate-700 to-slate-500', 'from-slate-900 via-slate-800 to-slate-600')

# Update buttons
content = content.replace('bg-blue-600 hover:bg-blue-700', 'bg-slate-900 hover:bg-slate-800')
content = content.replace('shadow-[0_8px_20px_rgba(37,99,235,0.25)] hover:shadow-[0_8px_25px_rgba(37,99,235,0.4)]', 'shadow-[0_8px_20px_rgba(0,0,0,0.15)] hover:shadow-[0_8px_25px_rgba(0,0,0,0.25)]')
content = content.replace('border-blue-200 bg-blue-50/50 text-blue-600', 'border-slate-200 bg-white/50 text-slate-700')

# Pipeline cards
content = content.replace('bg-white/60 border border-slate-200/60 backdrop-blur-3xl', 'bg-white/50 border border-white/80 backdrop-blur-2xl')
content = content.replace('bg-blue-50/0 to-indigo-50/0 group-hover:from-blue-100/50 group-hover:to-indigo-100/50', 'bg-slate-50/0 to-slate-100/0 group-hover:from-indigo-50/40 group-hover:to-purple-50/40')
content = content.replace('text-blue-500 shadow-sm', 'text-indigo-600 shadow-md shadow-indigo-100/50')

# Pricing aura
content = content.replace('bg-blue-400/10 blur-[150px]', 'bg-indigo-400/15 blur-[160px]')
content = content.replace('from-sky-400 via-blue-500 to-indigo-500', 'from-indigo-400 via-purple-500 to-rose-400')
content = content.replace('text-blue-600 uppercase tracking-widest', 'text-indigo-600 uppercase tracking-widest')
content = content.replace('bg-blue-50 text-[9px] font-mono uppercase tracking-[0.2em] text-blue-600 border border-blue-100', 'bg-indigo-50 text-[9px] font-mono uppercase tracking-[0.2em] text-indigo-600 border border-indigo-100')
content = content.replace('bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]', 'bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]')
content = content.replace('shadow-[0_20px_60px_rgba(37,99,235,0.08),inset_0_1px_0_rgba(255,255,255,1)]', 'shadow-[0_20px_60px_rgba(79,70,229,0.12),inset_0_1px_0_rgba(255,255,255,1)]')
content = content.replace('shadow-[0_8px_20px_rgba(37,99,235,0.25)] hover:shadow-[0_8px_30px_rgba(37,99,235,0.4)]', 'shadow-[0_8px_20px_rgba(15,23,42,0.2)] hover:shadow-[0_8px_30px_rgba(15,23,42,0.3)]')
content = content.replace('bg-blue-600 hover:bg-blue-700', 'bg-slate-900 hover:bg-slate-800')

with open('frontend/src/pages/LandingPage.tsx', 'w') as f:
    f.write(content)
