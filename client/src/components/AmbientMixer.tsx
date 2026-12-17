'use client';

import { CloudRain, SlidersHorizontal, Volume1, Volume2, VolumeX, Waves, Wind } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getAmbientEngine, type AmbientChannel } from '@/lib/ambient';
import type { RoomTheme } from '@/lib/rooms';
import { getMixerSettings, saveMixerSettings, type MixerSettings } from '@/lib/storage';

const CHANNELS: { id: AmbientChannel; label: string; hint: string; icon: typeof Waves }[] = [
  { id: 'rain', label: 'Hujan', hint: 'Rain noise', icon: CloudRain },
  { id: 'brown', label: 'Brown Noise', hint: 'Rendah & hangat', icon: Waves },
  { id: 'white', label: 'White Noise', hint: 'Netral & rata', icon: Wind },
];

const DEFAULT: MixerSettings = { master: 0.7, muted: false, channels: { rain: 0, brown: 0, white: 0 } };

function Slider({
  value,
  onChange,
  label,
  className = '',
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  className?: string;
}) {
  return (
    <input
      type="range"
      min={0}
      max={100}
      step={1}
      value={Math.round(value * 100)}
      onChange={(e) => onChange(Number(e.target.value) / 100)}
      aria-label={label}
      className={`ks-range ${className}`}
      style={{ ['--fill' as string]: `${Math.round(value * 100)}%` }}
    />
  );
}

export default function AmbientMixer({ room }: { room: RoomTheme }) {
  const [settings, setSettings] = useState<MixerSettings>(DEFAULT);
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = getMixerSettings();
    const master = saved?.master && saved.master > 0 ? saved.master : DEFAULT.master;
    const initial: MixerSettings = {
      master,
      muted: false,
      channels: {
        rain: 0,
        brown: 0,
        white: 0,
        [room.defaultAmbient]: 0.55,
      },
    };

    const audio = getAmbientEngine();
    audio.unlock();
    audio.setMasterVolume(initial.master);
    audio.setMuted(false);
    audio.setChannelVolume(room.defaultAmbient, 0.55);

    setSettings(initial);
    setLoaded(true);

    // Fallback bila halaman di-refresh langsung dan browser menahan autoplay sampai interaksi pertama.
    const resumeOnGesture = () => audio.unlock();
    window.addEventListener('pointerdown', resumeOnGesture, { once: true });
    window.addEventListener('keydown', resumeOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', resumeOnGesture);
      window.removeEventListener('keydown', resumeOnGesture);
      audio.stopAll();
    };
  }, [room.defaultAmbient]);

  useEffect(() => {
    if (loaded) saveMixerSettings(settings);
  }, [settings, loaded]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const engine = getAmbientEngine();
  const anyPlaying = Object.values(settings.channels).some((v) => v > 0);

  const setChannel = (id: AmbientChannel, v: number) => {
    engine.unlock();
    engine.setMasterVolume(settings.master);
    engine.setMuted(settings.muted);
    engine.setChannelVolume(id, v);
    setSettings((s) => ({ ...s, channels: { ...s.channels, [id]: v } }));
  };

  const setMaster = (v: number) => {
    engine.unlock();
    engine.setMasterVolume(v);
    if (settings.muted && v > 0) engine.setMuted(false);
    if (!anyPlaying && v > 0) {
      engine.setChannelVolume(room.defaultAmbient, 0.6);
      setSettings((s) => ({ ...s, master: v, muted: false, channels: { ...s.channels, [room.defaultAmbient]: 0.6 } }));
      return;
    }
    setSettings((s) => ({ ...s, master: v, muted: v > 0 ? false : s.muted }));
  };

  const toggleMute = () => {
    engine.unlock();
    if (!anyPlaying) {
      engine.setMasterVolume(settings.master || 0.7);
      engine.setMuted(false);
      engine.setChannelVolume(room.defaultAmbient, 0.6);
      setSettings((s) => ({
        ...s,
        muted: false,
        master: s.master || 0.7,
        channels: { ...s.channels, [room.defaultAmbient]: 0.6 },
      }));
      return;
    }
    const muted = !settings.muted;
    engine.setMuted(muted);
    setSettings((s) => ({ ...s, muted }));
  };

  const silent = settings.muted || !anyPlaying || settings.master === 0;
  const VolumeIcon = silent ? VolumeX : settings.master < 0.45 ? Volume1 : Volume2;

  return (
    <div ref={panelRef} className="relative flex items-center gap-3">
      <button
        type="button"
        onClick={toggleMute}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8E877D] transition-all duration-500 ease-out hover:bg-[#22201D] hover:text-[#EAE4D9]"
        aria-label={silent ? 'Nyalakan suara latar' : 'Bisukan suara latar'}
        title={silent ? 'Nyalakan suara latar' : 'Bisukan'}
      >
        <VolumeIcon
          className="h-4 w-4 transition-colors duration-500"
          strokeWidth={1.5}
          style={{ color: silent ? undefined : '#C88A55' }}
        />
      </button>

      <div className="hidden items-center sm:flex">
        <Slider
          value={settings.muted ? 0 : settings.master}
          onChange={setMaster}
          label="Volume utama"
          className="w-20 lg:w-24"
        />
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-all duration-500 ease-out ${
          open
            ? 'border-[#C88A55]/50 bg-[#22201D] text-[#EAE4D9]'
            : 'border-transparent text-[#8E877D] hover:border-[#ebe4d8]/[0.08] hover:text-[#EAE4D9]'
        }`}
        aria-label="Buka mixer suara"
        aria-expanded={open}
        title="Mixer suara ambien"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
        <span className="hidden lg:inline">Audio</span>
      </button>

      {open && (
        <div className="fade-in absolute bottom-[calc(100%+16px)] left-0 z-40 w-[min(300px,calc(100vw-2rem))] rounded-xl border border-[#ebe4d8]/[0.1] bg-[#1F1D1A] p-4 shadow-xl">
          <div className="flex items-baseline justify-between border-b border-[#ebe4d8]/[0.08] pb-3">
            <p className="font-serif text-lg text-[#EAE4D9]">Ambient Mixer</p>
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#8E877D]">Web Audio</span>
          </div>

          <div className="mt-4 space-y-4">
            {CHANNELS.map(({ id, label, hint, icon: Icon }) => {
              const v = settings.channels[id];
              return (
                <div key={id}>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setChannel(id, v > 0 ? 0 : 0.6)}
                      className="flex items-center gap-2.5 text-[#EAE4D9] transition-colors duration-300 hover:text-[#C88A55]"
                      aria-pressed={v > 0}
                    >
                      <Icon
                        className="h-3.5 w-3.5"
                        strokeWidth={1.5}
                        style={{ color: v > 0 ? '#C88A55' : '#8E877D' }}
                      />
                      <span className="text-left">
                        <span className="block font-medium">{label}</span>
                        <span className="block text-[10px] text-[#8E877D]">{hint}</span>
                      </span>
                    </button>
                    <span className="font-mono text-[11px] tabular-nums text-[#8E877D]">{Math.round(v * 100)}%</span>
                  </div>
                  <Slider value={v} onChange={(nv) => setChannel(id, nv)} label={`Volume ${label}`} className="mt-2.5 w-full" />
                </div>
              );
            })}
          </div>

          <div className="mt-5 border-t border-[#ebe4d8]/[0.08] pt-3.5">
            <div className="flex items-center justify-between text-xs text-[#8E877D]">
              <span>Volume utama</span>
              <span className="font-mono text-[11px] tabular-nums">
                {settings.muted ? 'bisu' : `${Math.round(settings.master * 100)}%`}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <button
                type="button"
                onClick={toggleMute}
                className="text-[#8E877D] transition-colors hover:text-[#EAE4D9]"
                aria-label="Bisukan / nyalakan"
              >
                <VolumeIcon className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
              <Slider
                value={settings.muted ? 0 : settings.master}
                onChange={setMaster}
                label="Volume utama"
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
