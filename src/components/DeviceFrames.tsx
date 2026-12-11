import { ReactNode } from 'react';
import {
  Wifi,
  Battery,
  Signal,
  Lock,
  RotateCw,
  Smartphone,
  Monitor,
} from 'lucide-react';
import { AppTheme, getThemeStyle } from '../themes/appThemes';

interface MobilePhoneFrameProps {
  title: string;
  theme: AppTheme;
  children: ReactNode;
}

export function MobilePhoneFrame({ title, theme, children }: MobilePhoneFrameProps) {
  return (
    <div className="flex flex-col items-center">
      {/* Device Type Label */}
      <div className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-xs border border-slate-700/80">
        <Smartphone className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        <span className="whitespace-nowrap">{title}</span>
      </div>

      {/* Hardware Smartphone Chassis */}
      <div
        className="relative w-[376px] max-w-full rounded-[48px] bg-gradient-to-b from-[#33343D] via-[#18181D] to-[#0A0A0D] p-[12px] shadow-[0_28px_65px_-16px_rgba(15,23,42,0.48)] ring-1 ring-white/15 border border-slate-800 transition-shadow duration-200"
        aria-label={`${title} mobile frame`}
      >
        {/* Outer Metallic Rim Highlights */}
        <div className="pointer-events-none absolute inset-[3px] rounded-[45px] border border-white/10" />

        {/* Subtle Theme Accent Rim Line */}
        <div
          style={{ backgroundColor: theme.swatch }}
          className="pointer-events-none absolute top-[1px] left-1/2 -translate-x-1/2 w-24 h-[2px] rounded-full opacity-55"
        />

        {/* Left Side Hardware Buttons (Mute + Volume) */}
        <div className="absolute -left-[4px] top-24 w-[4px] h-7 bg-slate-600 rounded-l-sm border-y border-l border-slate-400/30" />
        <div className="absolute -left-[4px] top-36 w-[4px] h-12 bg-slate-600 rounded-l-sm border-y border-l border-slate-400/30" />
        <div className="absolute -left-[4px] top-52 w-[4px] h-12 bg-slate-600 rounded-l-sm border-y border-l border-slate-400/30" />

        {/* Right Side Hardware Power Button */}
        <div className="absolute -right-[4px] top-40 w-[4px] h-16 bg-slate-600 rounded-r-sm border-y border-r border-slate-400/30" />

        {/* Inner Mobile Screen Window */}
        <div
          style={getThemeStyle(theme)}
          className="relative w-full h-[736px] rounded-[36px] overflow-hidden flex flex-col bg-[var(--t-bg)] text-[var(--t-text)] ring-1 ring-black/60 transition-colors duration-200"
        >
          {/* Phone Top Status Bar + Dynamic Island */}
          <div className="shrink-0 h-11 px-6 flex items-center justify-between bg-[var(--t-card)] border-b border-[var(--t-border)] select-none transition-colors duration-200">
            <span className="text-[11px] font-mono tabular-nums font-semibold text-[var(--t-text)]">
              9:41
            </span>
            <div className="w-24 h-5 bg-[#09090B] rounded-full flex items-center justify-center gap-2 shadow-inner">
              <span className="w-2 h-2 rounded-full bg-[#1E293B] border border-slate-700" />
              <span className="w-8 h-1.5 rounded-full bg-slate-800" />
            </div>
            <div className="flex items-center gap-1.5 text-[var(--t-text)]">
              <Signal className="w-3 h-3" />
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Mobile App Viewport (strictly contained inside mobile window) */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">{children}</div>

          {/* Bottom Home Gesture Bar */}
          <div className="shrink-0 h-5 flex items-center justify-center bg-[var(--t-card)] border-t border-[var(--t-border)]/40 transition-colors duration-200">
            <div className="w-28 h-1 rounded-full bg-[var(--t-text)] opacity-25" />
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] font-mono text-slate-500 tabular-nums">
        Mobile Window · 376 × 736 · {theme.name}
      </p>
    </div>
  );
}

interface DesktopMonitorFrameProps {
  title: string;
  url: string;
  theme: AppTheme;
  children: ReactNode;
}

export function DesktopMonitorFrame({
  title,
  url,
  theme,
  children,
}: DesktopMonitorFrameProps) {
  return (
    <div className="w-full flex flex-col items-center">
      {/* Device Type Label */}
      <div className="mb-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium shadow-xs border border-slate-700/80">
        <Monitor className="w-3.5 h-3.5 text-slate-300 shrink-0" />
        <span className="whitespace-nowrap">{title}</span>
      </div>

      {/* Horizontal-safe Monitor Container so Website stays widescreen Monitor size */}
      <div className="w-full overflow-x-auto pb-2">
        <div className="w-full min-w-[780px] max-w-[1140px] mx-auto flex flex-col items-center">
          {/* Monitor Outer Display Bezel */}
          <div
            className="w-full rounded-[22px] bg-gradient-to-b from-[#2E2E36] via-[#16161A] to-[#0D0D10] p-3 sm:p-4 shadow-[0_30px_70px_-16px_rgba(15,23,42,0.45)] ring-1 ring-white/15 border border-slate-800 relative"
            aria-label={`${title} monitor screen`}
          >
            {/* Subtle Theme Accent Rim Line */}
            <div
              style={{ backgroundColor: theme.swatch }}
              className="pointer-events-none absolute top-[1px] left-1/2 -translate-x-1/2 w-36 h-[2px] rounded-full opacity-55"
            />

            {/* Top Webcam & Ambient Sensor */}
            <div className="flex items-center justify-center gap-2 pb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-slate-800 border border-slate-600 flex items-center justify-center">
                <span className="w-1 h-1 rounded-full bg-sky-900" />
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
            </div>

            {/* Inner LCD Display + Browser Window */}
            <div
              style={getThemeStyle(theme)}
              className="w-full rounded-lg overflow-hidden bg-[var(--t-bg)] text-[var(--t-text)] ring-1 ring-black/70 flex flex-col transition-colors duration-200"
            >
              {/* Desktop Browser Window Chrome */}
              <div className="shrink-0 h-10 px-4 bg-[#27272A] text-slate-300 flex items-center justify-between gap-4 border-b border-slate-700">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85" />
                </div>

                <div className="flex-1 max-w-lg mx-auto flex items-center justify-center gap-2 bg-[#18181B] border border-slate-700 rounded-md px-3 py-1 text-[11px] font-mono text-slate-300 truncate">
                  <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="truncate">{url}</span>
                </div>

                <div className="flex items-center gap-2 text-slate-400 shrink-0">
                  <RotateCw className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Website Viewport (strictly contained inside Monitor Screen) */}
              <div className="relative w-full h-[680px] overflow-hidden flex flex-col">
                {children}
              </div>
            </div>

            {/* Bottom Monitor Chin + Power Indicator LED */}
            <div className="pt-2.5 px-2 flex items-center justify-between text-[10px] font-mono tracking-widest text-slate-500 select-none">
              <span className="opacity-70">27" STUDIO DISPLAY</span>
              <span className="font-semibold text-slate-400 tracking-[0.2em]">CAKE SHOP 360</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
                <span className="opacity-70">ON</span>
              </span>
            </div>
          </div>

          {/* Brushed Metal Monitor Stand Neck & Desk Base */}
          <div className="flex flex-col items-center">
            <div className="w-28 h-9 bg-gradient-to-b from-slate-800 via-slate-600 to-slate-500 border-x border-slate-600 shadow-inner" />
            <div className="w-64 h-3 rounded-t-lg rounded-b-sm bg-gradient-to-b from-slate-500 to-slate-700 shadow-lg border border-slate-500" />
            <div className="w-72 h-1.5 rounded-full bg-slate-900/15 blur-[2px] mt-0.5" />
          </div>
        </div>
      </div>

      <p className="mt-1.5 text-[11px] font-mono text-slate-500">
        Monitor Screen · Desktop Web View · {theme.name}
      </p>
    </div>
  );
}
