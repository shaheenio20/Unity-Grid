import { Link } from 'react-router-dom'
import unityGridLogo from '../../../assets/unity-grid.png'
import {
  Droplet,
  ShieldCheck,
  PhoneCall,
  MapPin,
  ArrowUpRight,
  Waves,
  MessageSquare,
} from 'lucide-react'

const platformLinks = [
  { label: 'Home', to: '/' },
  { label: 'Blood Network', to: '/blood' },
  { label: 'Crisis & Relief Hub', to: '/crisis' },
  { label: 'Public Relief Ledger', to: '/ledger' },
]

const communityLinks = [
  { label: 'Events & Hackathons', to: '/events' },
  { label: 'Clubs & Departments', to: '/departments' },
  { label: 'Live Dispatch Desk', to: '/messages' },
  { label: 'Sign In / Demo Access', to: '/login' },
]

function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-slate-200 dark:border-slate-800 bg-gradient-to-br from-blue-100/80 via-slate-100 to-teal-100/75 dark:from-[#0b1326] dark:via-[#0f172a] dark:to-[#091a1d] text-slate-600 dark:text-slate-300 transition-colors">
      {/* Soft Pastel Ambient Glows */}
      <div className="absolute -top-16 -left-16 size-72 rounded-full bg-blue-400/15 dark:bg-blue-500/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-16 right-1/4 size-72 rounded-full bg-teal-400/15 dark:bg-teal-500/10 blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-12 size-60 rounded-full bg-rose-400/10 dark:bg-rose-500/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Column 1: Brand & Live Status */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <img
                src={unityGridLogo}
                alt="UnityGrid Logo"
                className="size-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shadow-xs group-hover:scale-105 transition"
              />
              <div>
                <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white block leading-none">
                  UnityGrid
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Campus &amp; Community Network
                </span>
              </div>
            </Link>

            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-xs">
              Connecting Metropolitan University students, civic responders, and verified blood donors across the Sylhet basin for faster crisis coordination and transparent relief.
            </p>

            {/* Operational Status Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Emergency Dispatch Online · 24/7</span>
            </div>
          </div>

          {/* Column 2: Platform Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#173b69] dark:text-blue-300 mb-4 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              Platform
            </h3>
            <ul className="space-y-2.5 text-xs">
              {platformLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-[#173b69] dark:hover:text-white font-medium transition group"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight
                      size={12}
                      className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Campus & Support Links */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-teal-800 dark:text-teal-300 mb-4 flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-teal-600 dark:bg-teal-400" />
              Campus &amp; Support
            </h3>
            <ul className="space-y-2.5 text-xs">
              {communityLinks.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400 hover:text-[#173b69] dark:hover:text-white font-medium transition group"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight
                      size={12}
                      className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: 24/7 Emergency Contact Card */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/70 shadow-2xs p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#173b69] dark:text-blue-400" />
                  Emergency Hotlines
                </span>
                <span className="text-[10px] font-bold text-slate-400">Sylhet</span>
              </div>

              <div className="space-y-2">
                <a
                  href="tel:01792345238"
                  className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-[#173b69] dark:hover:border-blue-500 transition"
                >
                  <span className="flex items-center gap-1.5">
                    <PhoneCall size={13} className="text-emerald-600 dark:text-emerald-400" />
                    Campus Relief
                  </span>
                  <span className="font-mono text-[#173b69] dark:text-blue-300">01792-345238</span>
                </a>

                <a
                  href="tel:999"
                  className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-red-400 transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Droplet size={13} className="text-red-500 fill-red-500" />
                    National SOS
                  </span>
                  <span className="font-mono text-red-600 dark:text-red-400">999</span>
                </a>
              </div>

              <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <MapPin size={12} className="shrink-0 text-slate-400" />
                <span className="truncate">Metropolitan University, Bateshwar, Sylhet</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal & Theme Strip */}
      <div className="relative z-10 border-t border-slate-200/80 dark:border-slate-800/80 bg-white/50 dark:bg-[#070b14]/80 backdrop-blur-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span>&copy; {new Date().getFullYear()} UnityGrid.</span>
            <span className="hidden sm:inline">·</span>
            <span>Built for campus &amp; community resilience.</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <Link to="/crisis" className="inline-flex items-center gap-1 hover:text-[#173b69] dark:hover:text-white transition">
              <Waves size={12} className="text-teal-600 dark:text-teal-400" />
              <span>River Watch</span>
            </Link>
            <Link to="/messages" className="inline-flex items-center gap-1 hover:text-[#173b69] dark:hover:text-white transition">
              <MessageSquare size={12} className="text-blue-600 dark:text-blue-400" />
              <span>Live Desk</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
