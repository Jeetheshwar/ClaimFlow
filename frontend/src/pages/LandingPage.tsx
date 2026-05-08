import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, Layers, ShieldCheck, Zap } from "lucide-react";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-900 selection:bg-blue-200 selection:text-slate-900 relative overflow-hidden font-goga">
      
      {/* --- LIGHT THEME AURA BACKGROUND --- */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Soft Peach Aura - Top Right */}
        <div className="absolute top-[-20%] right-[-10%] w-[70vw] h-[70vw] rounded-full bg-indigo-300/30 blur-[140px] mix-blend-multiply animate-slow-pan" style={{ animationDelay: '-5s' }}></div>
        
        {/* Sky Blue Aura - Bottom Left */}
        <div className="absolute bottom-[-20%] left-[-20%] w-[80vw] h-[80vw] rounded-full bg-fuchsia-300/20 blur-[150px] mix-blend-multiply animate-slow-pan" style={{ animationDelay: '-15s' }}></div>
        
        {/* Mint Green Core - Center */}
        <div className="absolute top-[40%] left-[30%] w-[40vw] h-[40vw] rounded-full bg-rose-300/25 blur-[130px] mix-blend-multiply animate-pulse"></div>

        {/* Very subtle grain overlay to prevent color banding */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] animate-grain mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-50/60 to-slate-50"></div>
      </div>

      {/* 1. NAV (Floating Light Glass Island) */}
      <nav className="absolute top-0 inset-x-0 z-50 pt-8 animate-fade-up" style={{ animationDelay: '0.1s' }}>
        <div className="max-w-[95%] mx-auto flex items-start justify-between">
          
          {/* Logo - Top Left */}
          <div className="w-48 pt-2">
            <span className="font-alro text-xl tracking-[0.2em] text-slate-900 uppercase">ClaimFlow</span>
          </div>

          {/* Centered Floating Pill */}
          <div className="hidden md:flex items-center gap-8 px-8 py-3.5 rounded-full bg-white/40 border border-white/60 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.8)] transition-all hover:bg-white/80 hover:shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
            <a href="#features" className="font-george text-[11px] text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-[0.15em]">Platform</a>
            <a href="#demo" className="font-george text-[11px] text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-[0.15em]">Workflow</a>
            <a href="#pricing" className="font-george text-[11px] text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-[0.15em]">Pricing</a>
          </div>

          {/* Actions - Top Right */}
          <div className="w-48 flex gap-6 items-center justify-end pt-1">
            <Link to="/login" className="hidden lg:block font-george text-[10px] text-slate-500 hover:text-slate-900 transition-colors uppercase tracking-[0.15em]">Client Login</Link>
            <Link to="/register" className="relative group flex items-center justify-center font-george text-[10px] text-white hover:text-white transition-all uppercase tracking-[0.15em] bg-slate-900 hover:bg-slate-800 px-6 py-3 rounded-full overflow-hidden shadow-[0_8px_20px_rgba(0,0,0,0.15)] hover:shadow-[0_8px_25px_rgba(0,0,0,0.25)]">
              <span className="relative z-10 font-bold tracking-[0.2em]">Deploy</span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:animate-[sweep_1.5s_ease-in-out_infinite]"></div>
            </Link>
          </div>

        </div>
      </nav>

      <main className="flex-1 relative z-10">
        {/* 2. HERO (Crisp Light Typography) */}
        <section className="relative min-h-screen flex items-center justify-center px-4 pt-32 pb-16">
          <div className="max-w-6xl mx-auto text-center flex flex-col items-center">
            
            <div className="animate-fade-up inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 bg-white/50 text-slate-700 text-[10px] font-george uppercase tracking-[0.2em] mb-12 shadow-[0_4px_15px_rgba(59,130,246,0.08)] backdrop-blur-md" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>
              <Sparkles className="w-3 h-3 animate-pulse" /> System Operational // V2.4.1
            </div>
            
            <h1 className="font-george text-7xl md:text-[11rem] tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-slate-900 via-slate-800 to-slate-600 leading-[0.85] mb-8 animate-fade-up drop-shadow-sm" style={{ animationDelay: '0.4s', animationFillMode: 'both' }}>
              Valuate.<br />Instantly.
            </h1>
            
            <p className="text-lg md:text-xl text-slate-500 max-w-2xl leading-relaxed tracking-wide mb-16 animate-fade-up font-light" style={{ animationDelay: '0.6s', animationFillMode: 'both' }}>
              The uncompromising valuation engine for high-volume adjusting firms. Turn raw field assets into carrier-compliant PDF reports in exactly 12 seconds.
            </p>
            
            <div className="animate-fade-up" style={{ animationDelay: '0.8s', animationFillMode: 'both' }}>
              <Link to="/register" className="group relative inline-flex items-center justify-center gap-4 font-george text-sm uppercase tracking-widest text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 px-8 py-4 rounded-full transition-all backdrop-blur-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.06)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)]">
                <span className="relative z-10 flex items-center gap-3">Initialize Workflow <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform duration-300" /></span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-100/50 to-transparent -translate-x-full group-hover:animate-[sweep_2s_ease-in-out_infinite]"></div>
              </Link>
            </div>
          </div>
        </section>

        {/* 3. WORKFLOW SECTION (Light Frosted Cards) */}
        <section id="demo" className="py-32 px-4 relative">
          <div className="max-w-[90%] mx-auto">
            <h2 className="font-george text-4xl md:text-6xl tracking-tighter text-slate-900 mb-20 text-center animate-fade-up" style={{ animationDelay: '0.2s', animationFillMode: 'both' }}>The Pipeline.</h2>
            
            <div className="grid md:grid-cols-3 gap-8 relative">
              {/* Connecting Line */}
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-slate-200 to-transparent -translate-y-1/2 z-0"></div>
              
              {[
                { step: '01', title: 'Ingestion', desc: 'Transmit unstructured field assets securely to the proprietary engine. No data retention, zero compromise.', icon: Layers },
                { step: '02', title: 'Analysis', desc: 'Advanced heuristics segment damage zones and compute exact severity index vectors instantly.', icon: Zap },
                { step: '03', title: 'Output', desc: 'Strictly formatted PDF compilation embedding the calculated liability data ready for the carrier.', icon: ShieldCheck }
              ].map((item, i) => (
                <div key={item.step} className={`group relative z-10 p-10 rounded-[2rem] bg-white/50 border border-white/80 backdrop-blur-2xl hover:bg-white/80 hover:border-slate-300 transition-all duration-500 shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,1)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] hover:-translate-y-2 animate-fade-up overflow-hidden`} style={{ animationDelay: `${0.4 + (i * 0.2)}s`, animationFillMode: 'both' }}>
                  
                  {/* Subtle inner hover glow */}
                  <div className="absolute inset-0 bg-gradient-to-br from-slate-50/0 to-indigo-50/0 group-hover:from-slate-100/50 group-hover:to-indigo-100/50 transition-colors duration-500"></div>

                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-12">
                      <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 flex items-center justify-center text-indigo-600 shadow-md shadow-indigo-100/50 transition-colors">
                        <item.icon className="w-6 h-6" />
                      </div>
                      <div className="font-george text-5xl text-slate-200 group-hover:text-slate-300 transition-colors">{item.step}</div>
                    </div>
                    <h3 className="font-george text-2xl text-slate-900 uppercase tracking-widest mb-4">{item.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed tracking-wide font-light">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PRICING (Spatial Light Glass) */}
        <section id="pricing" className="py-32 px-4 relative mt-24">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[1px] bg-gradient-to-r from-transparent via-slate-200 to-transparent"></div>
          
          {/* Section Specific Aura Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[400px] bg-indigo-400/15 blur-[160px] pointer-events-none rounded-full mix-blend-multiply"></div>

          <div className="max-w-[85%] mx-auto relative z-10">
            <h2 className="font-george text-4xl md:text-6xl tracking-tighter text-slate-900 mb-20 text-center drop-shadow-sm">Licensing.</h2>
            
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto items-center relative">
              
              <div className="p-10 rounded-[2rem] bg-white/40 border border-white/60 backdrop-blur-2xl hover:bg-white/60 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.8)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)]">
                <h3 className="font-george text-xs text-slate-500 uppercase tracking-widest mb-6">Solo Node</h3>
                <div className="font-george text-5xl text-slate-900 mb-8">$89<span className="text-xl text-slate-400">/mo</span></div>
                <div className="space-y-4 text-sm text-slate-500 tracking-wide font-light mb-12">
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Single Adjuster Seat</p>
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Unlimited Execution</p>
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Standard Export</p>
                </div>
                <Link to="/register" className="block text-center font-george text-xs uppercase tracking-widest text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-white hover:border-slate-300 py-4 rounded-full transition-all backdrop-blur-md shadow-sm">Initialize</Link>
              </div>
              
              <div className="relative p-12 rounded-[2.5rem] bg-white/80 border border-white backdrop-blur-3xl shadow-[0_20px_60px_rgba(79,70,229,0.12),inset_0_1px_0_rgba(255,255,255,1)] transform md:scale-105 z-20 overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-indigo-400 via-purple-500 to-rose-400"></div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-george text-xs text-indigo-600 uppercase tracking-widest drop-shadow-sm">Team Cluster</h3>
                  <span className="px-3 py-1 rounded-full bg-indigo-50 text-[9px] font-mono uppercase tracking-[0.2em] text-indigo-600 border border-indigo-100 shadow-sm">Standard</span>
                </div>
                <div className="font-george text-6xl text-slate-900 mb-8 drop-shadow-sm">$199<span className="text-xl text-slate-400">/mo</span></div>
                <div className="space-y-4 text-sm text-slate-600 tracking-wide font-light mb-12">
                  <p className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]"></span> Up to 5 Seats</p>
                  <p className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]"></span> Shared Pipeline</p>
                  <p className="flex items-center gap-3"><span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]"></span> Manager Control Plane</p>
                </div>
                <Link to="/register" className="block text-center font-george text-xs uppercase tracking-widest text-white bg-slate-900 hover:bg-slate-800 py-4 rounded-full transition-all shadow-[0_8px_20px_rgba(15,23,42,0.2)] hover:shadow-[0_8px_30px_rgba(15,23,42,0.3)]">Initialize</Link>
              </div>
              
              <div className="p-10 rounded-[2rem] bg-white/40 border border-white/60 backdrop-blur-2xl hover:bg-white/60 transition-all shadow-[0_8px_32px_rgba(0,0,0,0.04),inset_0_1px_0_rgba(255,255,255,0.8)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)]">
                <h3 className="font-george text-xs text-slate-500 uppercase tracking-widest mb-6">Enterprise</h3>
                <div className="font-george text-4xl text-slate-400 mb-10 mt-2">Custom</div>
                <div className="space-y-4 text-sm text-slate-500 tracking-wide font-light mb-12">
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> Volume Licensing</p>
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> API Access</p>
                  <p className="flex items-center gap-3"><span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span> 99.9% SLA</p>
                </div>
                <Link to="/login" className="block text-center font-george text-xs uppercase tracking-widest text-slate-500 hover:text-slate-900 border border-slate-200 hover:bg-white hover:border-slate-300 py-4 rounded-full transition-all backdrop-blur-md shadow-sm">Contact Sales</Link>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* 8. FOOTER */}
      <footer className="relative z-10 border-t border-slate-200 mt-24 bg-white/40 backdrop-blur-xl">
        <div className="max-w-[90%] mx-auto flex flex-col md:flex-row justify-between items-center gap-6 py-12">
          <div className="flex items-center gap-2">
            <span className="font-alro tracking-widest text-slate-400 uppercase">ClaimFlow // Infrastructure</span>
          </div>
          <div className="flex gap-12 font-george text-xs uppercase tracking-widest">
            <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">Privacy</a>
            <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">Terms</a>
            <a href="#" className="text-slate-400 hover:text-slate-600 transition-colors">Status</a>
          </div>
        </div>
      </footer>

      {/* Tailwind Custom Keyframes Extension */}
      <style>{`
        @keyframes sweep {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}
