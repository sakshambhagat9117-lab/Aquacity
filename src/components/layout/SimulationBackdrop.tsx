import React, { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SimulationLevel } from '../../types/water';
import type { LiveHydrologyData } from '../../lib/realIndiaWaterService';

interface SimulationBackdropProps {
  level: SimulationLevel;
  weather?: LiveHydrologyData | null;
}

interface TelemetryMetrics {
  rainIntensity: number;
  windFactor: number;
  dischargeRatio: number;
  soilMoisture: number;
  tempC: number;
  hasThunderstorm: boolean;
  hasLightRain: boolean;
  floodHeightPct: number;
  hazeOpacity: number;
}

function deriveMetrics(level: SimulationLevel, weather?: LiveHydrologyData | null): TelemetryMetrics {
  const rainMm = weather?.rainMm ?? (level === 'high' ? 8.5 : 0);
  const precipMm = weather?.precipitationMm ?? (level === 'high' ? 9.5 : 0);
  const windKmh = weather?.windKmh ?? (level === 'high' ? 24 : level === 'low' ? 16 : 11);
  const discharge = weather?.riverDischargeM3s ?? (level === 'high' ? 185 : level === 'low' ? 28 : 92);
  const dischargeMean = Math.max(1, weather?.riverDischargeMeanM3s ?? 95);
  const soilMoisture = weather?.soilMoisturePct ?? (level === 'high' ? 78 : level === 'low' ? 22 : 52);
  const tempC = weather?.temperatureC ?? (level === 'low' ? 40 : level === 'high' ? 24 : 29);
  const weatherCode = weather?.weatherCode ?? (level === 'high' ? 65 : level === 'low' ? 0 : 2);

  const rainIntensity = Math.min(1, Math.max(0, (rainMm + precipMm * 0.45) / 15));
  const windFactor = Math.min(1, Math.max(0.08, windKmh / 48));
  const dischargeRatio = Math.min(2.4, Math.max(0.25, discharge / dischargeMean));
  const floodHeightPct = Math.round(
    Math.min(36, Math.max(20, 17 + dischargeRatio * 6.5 + (soilMoisture / 100) * 5.5))
  );
  const hazeOpacity = Math.min(0.82, Math.max(0.28, (tempC - 26) / 18));

  return {
    rainIntensity,
    windFactor,
    dischargeRatio,
    soilMoisture,
    tempC,
    hasThunderstorm: weatherCode >= 95,
    hasLightRain: rainMm > 0.25 || precipMm > 0.25,
    floodHeightPct,
    hazeOpacity,
  };
}

/**
 * Ambient full-screen atmospheric backdrop driven by real-time weather, river discharge,
 * soil moisture, wind speed, and temperature of the user-entered Indian city or village.
 */
export const SimulationBackdrop: React.FC<SimulationBackdropProps> = ({ level, weather }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const metrics = useMemo(() => deriveMetrics(level, weather), [level, weather]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
      length: number;
      phase: number;
    }

    interface SplashRipple {
      x: number;
      y: number;
      r: number;
      maxR: number;
      alpha: number;
    }

    const rainCount =
      level === 'high'
        ? Math.round(85 + metrics.rainIntensity * 125)
        : level === 'moderate' && metrics.hasLightRain
        ? Math.round(28 + metrics.rainIntensity * 55)
        : 0;

    const moteCount =
      level === 'high'
        ? 0
        : level === 'low'
        ? Math.round(38 + metrics.windFactor * 36 + Math.max(0, 60 - metrics.soilMoisture) * 0.4)
        : Math.round(28 + metrics.windFactor * 16);

    const windSlant = -1.1 - metrics.windFactor * 3.2;

    const rainDrops: Particle[] = Array.from({ length: rainCount }, () => ({
      x: Math.random() * (width + 120),
      y: Math.random() * height,
      vx: windSlant,
      vy: (level === 'high' ? 11.5 : 8.5) + metrics.rainIntensity * 6 + Math.random() * 5,
      size: 1 + Math.random() * 0.8,
      alpha: (level === 'high' ? 0.16 : 0.11) + Math.random() * 0.24,
      length: (level === 'high' ? 15 : 10) + metrics.rainIntensity * 14 + Math.random() * 10,
      phase: Math.random() * Math.PI * 2,
    }));

    const motes: Particle[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx:
        level === 'low'
          ? 0.45 + metrics.windFactor * 1.4 + Math.random() * 0.55
          : 0.2 + metrics.windFactor * 0.55 + Math.random() * 0.3,
      vy:
        level === 'low'
          ? -0.25 - Math.random() * 0.45
          : -0.1 + Math.random() * 0.24,
      size: level === 'low' ? 1.5 + Math.random() * 2.4 : 1.8 + Math.random() * 2.6,
      alpha: level === 'low' ? 0.15 + Math.random() * 0.26 : 0.14 + Math.random() * 0.22,
      length: 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const ripples: SplashRipple[] = [];
    let tick = 0;

    const draw = () => {
      animId = requestAnimationFrame(draw);
      tick += 0.022;
      ctx.clearRect(0, 0, width, height);

      const waterlineY = height * (1 - metrics.floodHeightPct / 100);

      // Rain streaks (both high monsoon regime and moderate drizzle if weather reports rain)
      if (rainDrops.length > 0) {
        ctx.lineCap = 'round';
        for (const p of rainDrops) {
          ctx.strokeStyle =
            level === 'high'
              ? `rgba(186, 230, 253, ${p.alpha})`
              : `rgba(56, 189, 248, ${p.alpha})`;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.45, p.y + p.length);
          ctx.stroke();

          p.x += p.vx;
          p.y += p.vy;

          if (level === 'high' && p.y >= waterlineY && p.y - p.vy < waterlineY && ripples.length < 28 && Math.random() < 0.28) {
            ripples.push({
              x: p.x,
              y: waterlineY + Math.random() * 14,
              r: 2,
              maxR: 12 + metrics.rainIntensity * 14,
              alpha: 0.34,
            });
          }

          if (p.y > height + 10) {
            p.y = -24;
            p.x = Math.random() * (width + 140);
          }
          if (p.x < -40) p.x = width + 40;
        }
      }

      if (level === 'high') {
        // Floodwater surface splash ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          ctx.strokeStyle = `rgba(165, 243, 252, ${rp.alpha})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
          rp.r += 0.55;
          rp.alpha *= 0.93;
          if (rp.r >= rp.maxR || rp.alpha < 0.03) {
            ripples.splice(i, 1);
          }
        }

        // Flowing surge current bands scaled by river discharge ratio
        const bandCount = Math.round(12 + metrics.dischargeRatio * 6);
        const speed = 7 + metrics.dischargeRatio * 5;
        for (let i = 0; i < bandCount; i++) {
          const ry = waterlineY + ((i * 21 + tick * speed) % (height - waterlineY));
          const rx = ((i * 193 + Math.sin(tick + i) * 44) % width + width) % width;
          ctx.fillStyle = 'rgba(103, 232, 249, 0.11)';
          ctx.fillRect(rx, ry, 44 + (i % 4) * 20, 2);
        }

        // Subtle ambient sheet lightning flash only during active thunderstorm WMO codes
        if (metrics.hasThunderstorm) {
          const flashCycle = (Math.sin(tick * 1.9) + Math.sin(tick * 4.7)) * 0.5;
          if (flashCycle > 0.92) {
            const flashAlpha = (flashCycle - 0.92) * 1.6;
            ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.14, flashAlpha)})`;
            ctx.fillRect(0, 0, width, waterlineY);
          }
        }
      } else if (level === 'low') {
        // Wind-blown arid dust and thermal shimmer motes
        for (const p of motes) {
          const drift = Math.sin(tick + p.phase) * 0.22;
          ctx.fillStyle = `rgba(245, 158, 11, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx;
          p.y += p.vy + drift;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
        }

        // Convective thermal distortion ribbons above arid terrain when temperature is elevated
        if (metrics.tempC >= 31) {
          const ribbonAlpha = Math.min(0.12, 0.04 + (metrics.tempC - 31) * 0.006);
          ctx.strokeStyle = `rgba(251, 191, 36, ${ribbonAlpha})`;
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) {
            const baseY = height * (0.74 + i * 0.036);
            ctx.beginPath();
            for (let x = 0; x <= width; x += 48) {
              const wy = baseY + Math.sin(x * 0.012 + tick * 2.1 + i) * 3.5;
              if (x === 0) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }
        }
      } else {
        // Moderate balanced watershed: canopy mist motes + river current sparkles
        for (const p of motes) {
          const sway = Math.sin(tick * 0.9 + p.phase) * 0.25;
          ctx.fillStyle = `rgba(16, 185, 129, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx;
          p.y += p.vy + sway;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;
        }

        const riverTop = height * 0.85;
        const sparkleCount = Math.round(10 + metrics.dischargeRatio * 8);
        for (let i = 0; i < sparkleCount; i++) {
          const rx = ((i * 157 + tick * (22 + metrics.dischargeRatio * 14)) % width + width) % width;
          const ry = riverTop + ((i * 19) % (height * 0.12));
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.fillRect(rx, ry, 28 + (i % 3) * 14, 1.8);
        }
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [level, metrics]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <AnimatePresence mode="wait">
        {level === 'high' && (
          <motion.div
            key="backdrop-high"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 bg-gradient-to-b from-[#0A2236] via-[#134A66] to-[#071D2F]"
          >
            {/* Monsoon cloud deck */}
            <div className="animate-mist-drift absolute inset-x-0 top-8 h-56 bg-gradient-to-r from-cyan-400/12 via-sky-200/15 to-teal-400/10 blur-3xl" />

            {/* Combined Indian City Towers + Village Cottages & Overhead Water Tank (OHT) */}
            <svg
              className="absolute right-0 left-0 h-56 w-full opacity-30 transition-all duration-700"
              style={{ bottom: `${Math.max(12, metrics.floodHeightPct - 8)}%` }}
              viewBox="0 0 1440 240"
              preserveAspectRatio="none"
            >
              <path
                d="M0,240 L0,152 L55,152 L88,128 L122,152 L146,152 L146,108 L174,108 L174,158 L235,158 L235,105 L286,105 L286,170 L345,170 L345,52 L405,52 L405,155 L468,155 L468,90 L525,90 L525,140 L592,140 L592,38 L658,38 L658,132 L724,132 L724,78 L788,78 L788,156 L860,156 L860,64 L924,64 L924,138 L995,138 L995,98 L1065,98 L1065,165 L1120,165 L1120,92 L1175,92 L1175,158 L1235,158 L1268,130 L1305,158 L1358,158 L1390,134 L1440,156 L1440,240 Z"
                fill="#041524"
              />
              {/* Elevated rural OHT water tank silhouette */}
              <rect x="1132" y="66" width="32" height="22" rx="3" fill="#041524" />
              <line x1="1138" y1="88" x2="1138" y2="122" stroke="#041524" strokeWidth="4" />
              <line x1="1158" y1="88" x2="1158" y2="122" stroke="#041524" strokeWidth="4" />
            </svg>

            {/* Telemetry-scaled floodwater surge layer */}
            <div
              className="absolute right-0 bottom-0 left-0 overflow-hidden bg-gradient-to-t from-[#06283D]/95 via-[#0E5E75]/80 to-[#22D3EE]/30 transition-all duration-700"
              style={{ height: `${metrics.floodHeightPct}%` }}
            >
              <div className="absolute -top-5 left-0 h-9 w-[200%]">
                <svg className="animate-water-wave h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none">
                  <path
                    d="M0,20 C150,40 300,0 450,20 C600,40 750,0 900,20 C1050,40 1200,0 1200,20 L1200,40 L0,40 Z"
                    fill="rgba(34,211,238,0.34)"
                  />
                </svg>
              </div>
              <div className="absolute -top-3 left-0 h-8 w-[200%]">
                <svg className="animate-water-wave-slow h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none">
                  <path
                    d="M0,22 C160,4 320,38 480,20 C640,4 800,38 960,20 C1100,6 1200,26 1200,22 L1200,40 L0,40 Z"
                    fill="rgba(14,116,144,0.45)"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
        )}

        {level === 'moderate' && (
          <motion.div
            key="backdrop-moderate"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 bg-gradient-to-b from-[#E3F3FF] via-[#ECF9F4] to-[#D2F2E1]"
          >
            {/* Sunlit watershed mist */}
            <div className="animate-mist-drift absolute top-12 left-[8%] h-24 w-72 rounded-full bg-white/70 blur-xl" />
            <div className="animate-mist-drift absolute top-20 right-[12%] h-28 w-80 rounded-full bg-white/65 blur-xl" />

            {/* Terraced greenery hills + subtle city/village water tower & tree canopies */}
            <svg
              className="animate-canopy-sway absolute right-0 bottom-0 left-0 h-60 w-full opacity-58"
              viewBox="0 0 1440 240"
              preserveAspectRatio="none"
            >
              <path
                d="M0,185 Q240,128 480,168 T960,158 T1440,178 L1440,240 L0,240 Z"
                fill="#86EFAC"
              />
              <path
                d="M0,202 Q320,156 640,188 T1220,174 L1440,194 L1440,240 L0,240 Z"
                fill="#34D399"
                fillOpacity="0.45"
              />
              {/* Subtle distant city + rural village roofline */}
              <path
                d="M210,182 L210,154 L236,154 L236,182 M248,182 L248,142 L276,142 L276,182 M1090,178 L1116,158 L1144,178 M1158,178 L1182,160 L1208,178"
                fill="#059669"
                fillOpacity="0.22"
              />
              <circle cx="95" cy="148" r="54" fill="#10B981" fillOpacity="0.34" />
              <circle cx="155" cy="160" r="42" fill="#059669" fillOpacity="0.28" />
              <circle cx="1310" cy="154" r="52" fill="#10B981" fillOpacity="0.34" />
              <circle cx="1375" cy="166" r="38" fill="#059669" fillOpacity="0.26" />
            </svg>

            {/* Flowing watershed river channel */}
            <div className="absolute right-0 bottom-0 left-0 h-[12%] overflow-hidden bg-gradient-to-t from-[#0EA5E9]/26 via-[#38BDF8]/18 to-transparent">
              <div className="absolute -top-3 left-0 h-6 w-[200%]">
                <svg className="animate-water-wave-slow h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none">
                  <path
                    d="M0,20 C180,35 320,5 500,20 C680,35 840,5 1020,20 C1120,28 1200,15 1200,20 L1200,40 L0,40 Z"
                    fill="rgba(14,165,233,0.25)"
                  />
                </svg>
              </div>
            </div>
          </motion.div>
        )}

        {level === 'low' && (
          <motion.div
            key="backdrop-low"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0 bg-gradient-to-b from-[#FDE6C4] via-[#F4C28E] to-[#9A3412]/80"
          >
            {/* Telemetry-scaled convective thermal haze */}
            <div
              className="animate-haze-pulse absolute inset-x-0 bottom-[22%] h-44 bg-gradient-to-t from-amber-500/30 via-orange-400/20 to-transparent blur-2xl"
              style={{ opacity: metrics.hazeOpacity }}
            />

            {/* Parched urban-rural skyline & dry basin ridge */}
            <svg
              className="absolute right-0 bottom-0 left-0 h-56 w-full opacity-35"
              viewBox="0 0 1440 240"
              preserveAspectRatio="none"
            >
              <path
                d="M0,240 L0,148 L48,148 L72,126 L98,148 L115,148 L115,82 L175,92 L175,166 L248,166 L262,138 L315,138 L315,180 L410,180 L445,158 L510,175 L615,175 L645,148 L720,165 L845,165 L872,96 L945,108 L945,172 L1035,172 L1065,126 L1128,126 L1128,168 L1225,168 L1245,98 L1315,86 L1315,162 L1372,140 L1412,158 L1440,158 L1440,240 Z"
                fill="#431407"
              />
              <path
                d="M0,210 Q360,188 720,206 T1440,198 L1440,240 L0,240 Z"
                fill="#290D05"
                fillOpacity="0.65"
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Canvas hydrological physics layer */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
