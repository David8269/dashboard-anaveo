import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Box,
  Grid,
  Typography,
  Button,
} from '@mui/material';
import SLABarchart from './components/SLABarchart';
import AgentTable from './components/AgentTable';
import CallVolumeChart from './components/CallVolumeChart';
import { useCallAggregates } from './hooks/useCallAggregates';
import { parseCDRLine } from './utils/cdrParser';

// ============================================================================
// === HELPERS (Logique métier 100% préservée) ===
// ============================================================================
const isLunchBreak = (date) => {
  if (!date) return false;
  const totalMinutes = date.getHours() * 60 + date.getMinutes();
  return totalMinutes >= 750 && totalMinutes < 840;
};

const isAfterHours = (date) => {
  if (!date) return false;
  return date.getHours() >= 18;
};

const formatSecondsToMMSS = (totalSeconds) => {
  if (!totalSeconds || isNaN(totalSeconds) || totalSeconds <= 0) return '00:00';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

const getInboundAHTColor = (seconds) => {
  if (!seconds || isNaN(seconds)) return 'default';
  if (seconds <= 600) return 'success';
  if (seconds <= 900) return 'warning';
  return 'error';
};

const getOutboundAHTColor = (seconds) => {
  if (!seconds || isNaN(seconds)) return 'default';
  if (seconds <= 1200) return 'success';
  if (seconds <= 1800) return 'warning';
  return 'error';
};

const getAbandonColor = (rateStr) => {
  const rate = parseInt(rateStr, 10);
  if (isNaN(rate)) return 'default';
  return rate <= 15 ? 'success' : 'error';
};

const isAbandonCritical = (rateStr) => {
  const rate = parseInt(rateStr, 10);
  return !isNaN(rate) && rate > 15;
};

const getLocalDateStr = (date) => {
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split('T')[0];
};

const generateHalfHourSlots = () => {
  const slots = [];
  for (let h = 8; h <= 19; h++) {
    slots.push(`${h.toString().padStart(2, '0')}:30`);
    if (h < 19) slots.push(`${(h + 1).toString().padStart(2, '0')}:00`);
  }
  return slots;
};

const halfHourSlots = generateHalfHourSlots();

const isInBusinessHours = (date) => {
  if (!date) return false;
  const h = date.getHours();
  const m = date.getMinutes();
  return !(h < 8 || (h === 8 && m < 30) || h > 18 || (h === 18 && m > 30));
};

const mmssToSeconds = (mmss) => {
  if (!mmss || mmss === '-') return null;
  const [m, s] = mmss.split(':').map(Number);
  return m * 60 + s;
};

// ============================================================================
// === 🎊 CONFETTI LAYER — CONFETTIS DORÉS + BULLES AU PREMIER PLAN ===
// ============================================================================
const CONFETTI_COLORS = ['#FFD700', '#F7E7CE', '#E6B422', '#FFF3B0', '#D4AF37', '#FFFFFF'];

function ConfettiLayer() {
  const pieces = useMemo(
    () =>
      [...Array(26)].map((_, i) => {
        const isRound = i % 4 === 0; // pastilles champagne
        const w = 6 + Math.random() * 8;
        return {
          left: Math.random() * 100,
          w,
          h: isRound ? w : 10 + Math.random() * 12,
          round: isRound,
          color: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
          dur: 7 + Math.random() * 11,
          delay: -Math.random() * 16,
          sway: Math.random() * 140 - 70,
          opacity: 0.4 + Math.random() * 0.5,
          blur: Math.random() > 0.6 ? 2 : 0,
        };
      }),
    []
  );

  const bubbles = useMemo(
    () =>
      [...Array(12)].map(() => ({
        left: Math.random() * 100,
        size: 4 + Math.random() * 8,
        dur: 9 + Math.random() * 12,
        delay: -Math.random() * 18,
        sway: Math.random() * 60 - 30,
      })),
    []
  );

  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        overflow: 'hidden',
      }}
      aria-hidden="true"
    >
      {pieces.map((f, i) => (
        <Box
          key={`c-${i}`}
          component="span"
          className="confetti-piece"
          sx={{
            position: 'absolute',
            top: '-8vh',
            left: `${f.left}%`,
            width: `${f.w}px`,
            height: `${f.h}px`,
            borderRadius: f.round ? '50%' : '2px',
            background: f.color,
            boxShadow: '0 0 8px rgba(255, 215, 0, 0.45)',
            opacity: f.opacity,
            filter: f.blur ? `blur(${f.blur}px)` : 'none',
            animation: `confetti-layer-fall ${f.dur}s linear ${f.delay}s infinite`,
            '--sway': `${f.sway}px`,
            willChange: 'transform, opacity',
          }}
        />
      ))}
      {bubbles.map((b, i) => (
        <Box
          key={`b-${i}`}
          component="span"
          className="bubble-piece"
          sx={{
            position: 'absolute',
            bottom: '-4vh',
            left: `${b.left}%`,
            width: `${b.size}px`,
            height: `${b.size}px`,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, rgba(255,255,255,0.9), rgba(247,231,206,0.35) 60%, transparent)',
            border: '1px solid rgba(255, 247, 230, 0.35)',
            boxShadow: '0 0 8px rgba(247, 231, 206, 0.5)',
            animation: `bubble-layer-rise ${b.dur}s linear ${b.delay}s infinite`,
            '--sway': `${b.sway}px`,
            willChange: 'transform, opacity',
          }}
        />
      ))}
    </Box>
  );
}

// ============================================================================
// === 🟢 BADGE CONNECTÉ (couleurs sémantiques conservées) ===
// ============================================================================
function StatusBadge({ isConnected }) {
  const color = isConnected ? '#37b36a' : '#DC143C';
  return (
    <Box sx={{
      position: 'absolute',
      top: 20,
      right: 20,
      px: 2,
      py: 0.5,
      background: isConnected ? 'rgba(55, 179, 106, 0.2)' : 'rgba(220, 20, 60, 0.2)',
      border: `1px solid ${isConnected ? 'rgba(55, 179, 106, 0.5)' : 'rgba(220, 20, 60, 0.5)'}`,
      borderRadius: '12px',
      display: 'flex',
      alignItems: 'center',
      gap: 0.5,
      zIndex: 3,
    }}>
      <Box sx={{
        width: 8,
        height: 8,
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 8px ${color}`,
        animation: 'pulse-status 2s infinite',
      }} />
      <Typography sx={{
        fontFamily: '"Rajdhani", sans-serif',
        fontSize: '0.85rem',
        color: color,
        fontWeight: 700,
        letterSpacing: '1px',
      }}>
        {isConnected ? 'Connecté' : 'Déconnecté'}
      </Typography>
    </Box>
  );
}

// ============================================================================
// === 🦉 HEADER RÉVEILLON (v10.0 — or / champagne / top hat) ===
// ============================================================================
function FestiveHeader({ isConnected }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timerId = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timerId);
  }, []);

  const hours = time.getHours().toString().padStart(2, '0');
  const minutes = time.getMinutes().toString().padStart(2, '0');
  const seconds = time.getSeconds().toString().padStart(2, '0');
  const dateStr = time.toLocaleDateString('fr-FR', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  const isNewYearDay = time.getMonth() === 0 && time.getDate() === 1;

  const daysUntilNewYear = useMemo(() => {
    const now = new Date();
    const target = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
    return Math.ceil((target.getTime() - now.getTime()) / 86400000);
  }, [time]);

  const BAUBLES = {
    gold: {
      body: 'radial-gradient(circle at 32% 26%, #fff6c8 0%, #ffd75e 35%, #E6B422 62%, #9a7410 100%)',
      glow: 'rgba(255, 215, 0, 0.55)',
      digit: '#ffffff',
      digitShadow: '0 0 10px rgba(255,255,255,0.75), 0 0 22px rgba(255, 240, 180, 0.85), 0 2px 5px rgba(0,0,0,0.7)',
      label: 'rgba(255, 250, 235, 0.95)',
    },
    champagne: {
      body: 'radial-gradient(circle at 32% 26%, #fffdf5 0%, #f7e7ce 35%, #d9b97a 62%, #8a6d3b 100%)',
      glow: 'rgba(247, 231, 206, 0.55)',
      digit: '#4a3608',
      digitShadow: '0 0 10px rgba(255,255,255,0.8), 0 1px 3px rgba(255,255,255,0.5)',
      label: 'rgba(74, 54, 8, 0.9)',
    },
    midnight: {
      body: 'radial-gradient(circle at 32% 26%, #6a6a75 0%, #2e2e38 35%, #101018 62%, #000000 100%)',
      glow: 'rgba(255, 215, 0, 0.45)',
      digit: '#FFD700',
      digitShadow: '0 0 10px rgba(255,215,0,0.8), 0 0 22px rgba(255, 215, 0, 0.5), 0 2px 5px rgba(0,0,0,0.8)',
      label: 'rgba(247, 231, 206, 0.95)',
    },
  };

  const Bauble = ({ value, label, variant, swayDur, swayDelay }) => {
    const v = BAUBLES[variant];
    return (
      <Box sx={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        transformOrigin: 'top center',
        animation: `bauble-sway ${swayDur}s ease-in-out infinite`,
        animationDelay: `${swayDelay}s`,
      }}>
        <Box sx={{
          width: '2px', height: 26,
          background: 'linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255, 215, 0, 0.55))',
          boxShadow: '0 0 6px rgba(255, 215, 0, 0.4)',
        }} />
        <Box sx={{
          width: 10, height: 10, borderRadius: '50%',
          border: '2px solid #E6B422',
          boxShadow: '0 0 8px rgba(255, 215, 0, 0.6)',
          mb: '-3px', zIndex: 1,
        }} />
        <Box sx={{
          width: 18, height: 11,
          background: 'linear-gradient(180deg, #FFF3B0, #E6B422 60%, #9a7410)',
          borderRadius: '3px 3px 2px 2px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.5), 0 0 8px rgba(255, 215, 0, 0.4)',
          zIndex: 1,
        }} />
        <Box sx={{
          position: 'relative',
          width: { xs: 96, md: 136 },
          height: { xs: 96, md: 136 },
          borderRadius: '50%',
          background: v.body,
          boxShadow: `0 0 30px ${v.glow}, 0 10px 26px rgba(0,0,0,0.55), inset -8px -12px 26px rgba(0,0,0,0.35), inset 6px 8px 18px rgba(255,255,255,0.25)`,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          overflow: 'hidden',
          transition: 'box-shadow 0.3s ease',
          '&:hover': {
            boxShadow: `0 0 45px ${v.glow}, 0 12px 30px rgba(0,0,0,0.6), inset -8px -12px 26px rgba(0,0,0,0.35), inset 6px 8px 22px rgba(255,255,255,0.35)`,
          },
        }}>
          {/* 🎩 Ruban doré façon haut-de-forme sur la boule noire */}
          {variant === 'midnight' && (
            <Box sx={{
              position: 'absolute', top: '16%', left: 0, right: 0, height: '10%',
              background: 'linear-gradient(90deg, rgba(212,175,55,0) 0%, rgba(255,215,0,0.75) 20%, rgba(230,180,34,0.9) 50%, rgba(255,215,0,0.75) 80%, rgba(212,175,55,0) 100%)',
              boxShadow: '0 0 10px rgba(255, 215, 0, 0.5)',
              pointerEvents: 'none',
            }} />
          )}
          <Box sx={{
            position: 'absolute', top: '10%', left: '16%',
            width: '34%', height: '22%',
            background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.75), transparent 70%)',
            borderRadius: '50%',
            transform: 'rotate(-24deg)',
            filter: 'blur(1px)',
            pointerEvents: 'none',
          }} />
          <Box sx={{
            position: 'absolute', top: -2, left: '22%', right: '22%', height: 10,
            background: 'linear-gradient(180deg, rgba(255,243,176,0.9), rgba(255,243,176,0))',
            borderRadius: '0 0 50% 50%',
            pointerEvents: 'none',
          }} />
          <Box sx={{
            position: 'absolute', top: '22%', right: '20%',
            width: 5, height: 5, borderRadius: '50%',
            background: '#ffffff',
            boxShadow: '0 0 8px #ffffff',
            animation: 'tech-twinkle 2.4s ease-in-out infinite',
            animationDelay: `${swayDelay}s`,
            pointerEvents: 'none',
          }} />
          <Typography sx={{
            fontFamily: '"Orbitron", sans-serif',
            fontWeight: 800,
            fontSize: { xs: '1.7rem', md: '2.5rem' },
            color: v.digit,
            textShadow: v.digitShadow,
            letterSpacing: '2px',
            lineHeight: 1,
            position: 'relative', zIndex: 2,
          }}>
            {value}
          </Typography>
          <Typography sx={{
            fontFamily: '"Rajdhani", sans-serif',
            fontSize: { xs: '0.55rem', md: '0.7rem' },
            color: v.label,
            textTransform: 'uppercase',
            letterSpacing: '3px',
            fontWeight: 700,
            mt: 0.6,
            position: 'relative', zIndex: 2,
          }}>
            {label}
          </Typography>
        </Box>
      </Box>
    );
  };

  const BaubleColon = () => (
    <Box sx={{
      display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
      gap: 1.6,
      pt: '46px',
      height: { xs: 142, md: 182 },
      mx: { xs: 0.8, md: 1.6 },
    }}>
      <Box sx={{
        width: 6, height: 6, borderRadius: '50%',
        background: '#FFD700',
        boxShadow: '0 0 10px #FFD700, 0 0 20px rgba(255, 215, 0, 0.6)',
        animation: 'colon-blink 1s step-end infinite',
      }} />
      <Box sx={{
        width: 6, height: 6, borderRadius: '50%',
        background: '#FFD700',
        boxShadow: '0 0 10px #FFD700, 0 0 20px rgba(255, 215, 0, 0.6)',
        animation: 'colon-blink 1s step-end infinite 0.5s',
      }} />
    </Box>
  );

  const bulbColors = ['#FFD700', '#F7E7CE', '#E6B422', '#FFF3B0'];

  return (
    <Box sx={{
      position: 'relative',
      mb: 3,
      background: 'var(--widget-bg)',
      backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      borderRadius: '20px',
      border: '1px solid var(--widget-border)',
      borderTop: '2px solid #FFD700',
      boxShadow: 'var(--widget-shadow)',
      p: 3,
      overflow: 'hidden',
    }}>
      <StatusBadge isConnected={isConnected} />

      <Box sx={{ position: 'relative', zIndex: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1, pr: { xs: 0, md: 12 } }}>
          <Box sx={{
            fontSize: '2rem',
            animation: 'owl-glow 2s ease-in-out infinite',
            filter: 'drop-shadow(0 0 15px rgba(255, 215, 0, 0.8))',
          }}>🦉</Box>
          <Typography sx={{
            fontFamily: '"Great Vibes", "Cinzel Decorative", cursive',
            fontSize: { xs: '1.9rem', md: '2.6rem' },
            fontWeight: 400,
            color: '#FFD700',
            textShadow: '0 0 15px rgba(255, 215, 0, 0.5)',
            lineHeight: 1.3,
            letterSpacing: '1px',
          }}>
            Bonne Année de la part de tout le Centre de Services ! 🥂
          </Typography>
        </Box>

        <Typography sx={{
          fontFamily: '"Rajdhani", sans-serif',
          fontSize: { xs: '0.95rem', md: '1.1rem' },
          color: '#F7E7CE',
          letterSpacing: '1px',
          fontWeight: 600,
          textShadow: '0 0 10px rgba(247, 231, 206, 0.6)',
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
        }}>
          <span style={{ animation: 'tech-twinkle 2s ease-in-out infinite' }}>✨</span>
          Champagne, confettis et tickets résolus : le CDS répond à vos appels pendant le réveillon !
          <span style={{ animation: 'tech-twinkle 2s ease-in-out infinite 1s' }}>✨</span>
        </Typography>

        <Box sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          mb: 2,
          gap: 1.5,
          px: 2.5,
          py: 1.2,
          background: 'var(--widget-card-bg)',
          borderRadius: '16px',
          border: '1px solid var(--widget-border-soft)',
        }}>
          <Typography sx={{
            fontFamily: '"Rajdhani", sans-serif',
            fontSize: { xs: '0.95rem', md: '1.15rem' },
            color: '#FFD700',
            fontWeight: 700,
            textTransform: 'capitalize',
            letterSpacing: '1.5px',
            textShadow: '0 0 12px rgba(255, 215, 0, 0.8)',
          }}>
            📅 {dateStr}
          </Typography>
          <Typography sx={{
            fontFamily: '"Orbitron", sans-serif',
            fontSize: { xs: '0.75rem', md: '0.85rem' },
            color: '#F7E7CE',
            fontWeight: 700,
            letterSpacing: '1px',
            textShadow: '0 0 10px rgba(247, 231, 206, 0.7)',
          }}>
            {isNewYearDay
              ? `🎆 Bonne Année ${time.getFullYear()} !`
              : `🥂 J-${daysUntilNewYear} avant le réveillon`}
          </Typography>
        </Box>

        <Box sx={{ position: 'relative', pt: '10px', pb: 1 }}>
          <Box sx={{
            position: 'absolute', top: 0, left: '4%', right: '4%', height: 2,
            background: 'linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.5) 12%, rgba(255,255,255,0.65) 50%, rgba(255, 215, 0, 0.5) 88%, transparent)',
            boxShadow: '0 0 8px rgba(255, 215, 0, 0.35)',
          }} />
          <Box sx={{
            position: 'absolute', top: -3, left: '4%', right: '4%',
            display: 'flex', justifyContent: 'space-between',
            pointerEvents: 'none',
          }}>
            {[...Array(13)].map((_, i) => (
              <Box key={i} sx={{
                width: 7, height: 7, borderRadius: '50%',
                background: bulbColors[i % 4],
                boxShadow: `0 0 8px ${bulbColors[i % 4]}, 0 0 16px ${bulbColors[i % 4]}80`,
                animation: 'bulb-twinkle 2s ease-in-out infinite',
                animationDelay: `${i * 0.18}s`,
              }} />
            ))}
          </Box>

          <Box sx={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: { xs: 0.4, md: 0.8 },
            flexWrap: 'wrap',
            mt: '2px',
          }}>
            <Bauble value={hours} label="Heures" variant="gold" swayDur={4.2} swayDelay={0} />
            <BaubleColon />
            <Bauble value={minutes} label="Minutes" variant="champagne" swayDur={4.8} swayDelay={0.6} />
            <BaubleColon />
            <Bauble value={seconds} label="Secondes" variant="midnight" swayDur={5.4} swayDelay={1.2} />
          </Box>
        </Box>
      </Box>

      <style>{`
        @keyframes bauble-sway { 0%, 100% { transform: rotate(2.2deg); } 50% { transform: rotate(-2.2deg); } }
        @keyframes bulb-twinkle { 0%, 100% { opacity: 0.35; transform: scale(0.85); } 50% { opacity: 1; transform: scale(1.25); } }
        @keyframes colon-blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.2; } }
        @keyframes owl-glow { 0%, 100% { filter: drop-shadow(0 0 15px rgba(255, 215, 0, 0.8)); transform: scale(1); } 50% { filter: drop-shadow(0 0 25px rgba(255, 215, 0, 1)); transform: scale(1.05); } }
        @keyframes tech-twinkle { 0%, 100% { opacity: 0.5; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1.2); } }
      `}</style>
    </Box>
  );
}

// ============================================================================
// === SCHEDULERS & WEBSOCKET ===
// ============================================================================
const useDailyResetScheduler = (resetFn) => {
  useEffect(() => {
    const scheduleNextReset = () => {
      const now = new Date();
      const nextReset = new Date();
      nextReset.setHours(8, 0, 0, 0);
      if (now >= nextReset) nextReset.setDate(nextReset.getDate() + 1);
      const delay = nextReset.getTime() - now.getTime();
      const timeoutId = setTimeout(() => { resetFn(); scheduleNextReset(); }, delay);
      return () => clearTimeout(timeoutId);
    };
    return scheduleNextReset();
  }, [resetFn]);
};

const useWeeklyResetScheduler = (resetFn) => {
  useEffect(() => {
    const scheduleNextReset = () => {
      const now = new Date();
      const nextReset = new Date();
      const dayOfWeek = now.getDay();
      let daysUntilMonday = 1 - dayOfWeek;
      if (daysUntilMonday <= 0) daysUntilMonday += 7;
      nextReset.setDate(now.getDate() + daysUntilMonday);
      nextReset.setHours(8, 0, 0, 0);
      if (dayOfWeek === 1 && now.getHours() >= 8) nextReset.setDate(nextReset.getDate() + 7);
      const delay = nextReset.getTime() - now.getTime();
      const timeoutId = setTimeout(() => { resetFn(); scheduleNextReset(); }, delay);
      return () => clearTimeout(timeoutId);
    };
    return scheduleNextReset();
  }, [resetFn]);
};

const useWebSocketData = (url, onLostCall) => {
  const [allCalls, setAllCalls] = useState([]);
  const [dailyCalls, setDailyCalls] = useState([]);
  const [weeklyCalls, setWeeklyCalls] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const connectionTimeoutRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const isMountedRef = useRef(true);
  const reconnectAttemptsRef = useRef(0);

  const getStorageKey = () => `callData_${getLocalDateStr(new Date())}`;

  const cleanupOldStorage = () => {
    const now = new Date();
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('callData_')) {
        const dateStr = key.split('_')[1];
        const date = new Date(dateStr + 'T00:00:00');
        const daysDiff = Math.floor((now - date) / (24 * 60 * 60 * 1000));
        if (daysDiff > 7) localStorage.removeItem(key);
      }
    }
  };

  const saveCallsToStorage = (calls) => {
    try {
      const key = getStorageKey();
      const serializableCalls = calls.map(call => ({
        ...call,
        startTime: call.startTime?.toISOString() || null,
        endTime: call.endTime?.toISOString() || null,
        receivedAt: call.receivedAt?.toISOString() || null,
      }));
      localStorage.setItem(key, JSON.stringify(serializableCalls));
    } catch (e) { console.warn('[Storage] ⚠️ Sauvegarde échouée', e); }
  };

  const loadCallsFromStorage = () => {
    const seen = new Set();
    const calls = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const key = `callData_${getLocalDateStr(date)}`;
      try {
        const stored = localStorage.getItem(key);
        if (stored) {
          const parsed = JSON.parse(stored);
          const loadedCalls = parsed.map(call => ({
            ...call,
            startTime: call.startTime ? new Date(call.startTime) : null,
            endTime: call.endTime ? new Date(call.endTime) : null,
            receivedAt: call.receivedAt ? new Date(call.receivedAt) : null,
          })).filter(call => call.startTime && call.id);
          for (const call of loadedCalls) { if (!seen.has(call.id)) { seen.add(call.id); calls.push(call); } }
        }
      } catch (e) { console.warn(`[Storage] ⚠️ Chargement échoué pour ${key}`, e); localStorage.removeItem(key); }
    }
    return calls;
  };

  const resetDailyData = () => { setDailyCalls([]); setLastUpdate(null); };
  const resetWeeklyData = () => {
    setAllCalls([]); setDailyCalls([]); setWeeklyCalls([]); setLastUpdate(null);
    Object.keys(localStorage).filter(k => k.startsWith('callData_')).forEach(k => localStorage.removeItem(k));
  };
  const stopPing = () => { if (pingIntervalRef.current) { clearInterval(pingIntervalRef.current); pingIntervalRef.current = null; } };
  const startPing = () => {
    stopPing();
    pingIntervalRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        try { wsRef.current.send(JSON.stringify({ type: 'keepalive', ts: Date.now() })); } catch (e) {}
      }
    }, 45000);
  };

  const connect = () => {
    if (!isMountedRef.current) return;
    const baseDelay = 5000; const maxDelay = 30000;
    const delay = reconnectAttemptsRef.current === 0 ? 0 : Math.min(baseDelay * Math.pow(2, reconnectAttemptsRef.current - 1), maxDelay);
    reconnectTimeoutRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      setError(null); setIsConnected(false);
      wsRef.current = new WebSocket(url);
      connectionTimeoutRef.current = setTimeout(() => {
        if (wsRef.current?.readyState === WebSocket.CONNECTING) wsRef.current?.close();
      }, 10000);
      wsRef.current.onopen = () => {
        if (!isMountedRef.current) return;
        clearTimeout(connectionTimeoutRef.current);
        setIsConnected(true); setError(null); reconnectAttemptsRef.current = 0; startPing();
        try { wsRef.current.send(JSON.stringify({ type: "subscribe", topic: "cdr/live" })); } catch (err) {}
      };
      wsRef.current.onmessage = (event) => {
        if (!isMountedRef.current) return;
        const msg = event.data;
        if (typeof msg === 'string') {
          if (msg.includes('"type":"keepalive"') || msg.includes('"type":"pong"')) return;
          const cdr = parseCDRLine(msg);
          if (!cdr || !cdr.startTime || !cdr.id) return;
          const callWithSec = { ...cdr, receivedAt: new Date() };
          let isLostCall = false;
          if (cdr.callType === 'ABSYS' && !isLunchBreak(cdr.startTime) && !isAfterHours(cdr.startTime))
            isLostCall = cdr.durationSec >= 59;
          if (isInBusinessHours(cdr.startTime)) {
            setAllCalls(prev => {
              if (prev.some(call => call.id === callWithSec.id)) return prev;
              const updated = [...prev, callWithSec]; saveCallsToStorage(updated); return updated;
            });
            setDailyCalls(prev => prev.some(call => call.id === callWithSec.id) ? prev : [...prev, callWithSec]);
            setWeeklyCalls(prev => prev.some(call => call.id === callWithSec.id) ? prev : [...prev, callWithSec]);
            if (isLostCall && onLostCall) onLostCall(callWithSec.id);
            setLastUpdate(new Date());
          }
        }
      };
      wsRef.current.onerror = () => { if (isMountedRef.current) setIsConnected(false); };
      wsRef.current.onclose = (e) => {
        if (!isMountedRef.current) return;
        setIsConnected(false); stopPing();
        if (e.code !== 1000 && isMountedRef.current) { reconnectAttemptsRef.current += 1; connect(); }
      };
    }, delay);
  };

  useEffect(() => {
    isMountedRef.current = true; reconnectAttemptsRef.current = 0; cleanupOldStorage();
    const storedCalls = loadCallsFromStorage(); setAllCalls(storedCalls);
    const today = new Date(); const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    setDailyCalls(storedCalls.filter(call => call.startTime && call.startTime >= startOfToday));
    const startOfWeek = new Date(today); const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff); startOfWeek.setHours(0, 0, 0, 0);
    setWeeklyCalls(storedCalls.filter(call => call.startTime && call.startTime >= startOfWeek));
    connect();
    return () => {
      isMountedRef.current = false;
      if (wsRef.current) wsRef.current.close(1000, 'Unmount');
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (connectionTimeoutRef.current) clearTimeout(connectionTimeoutRef.current);
      stopPing();
    };
  }, [url]);

  const reconnect = () => {
    reconnectAttemptsRef.current = 0;
    if (wsRef.current) wsRef.current.close(1000, 'Manual reconnect');
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    stopPing(); connect();
  };
  return { dailyCalls, weeklyCalls, allCalls, lastUpdate, isConnected, error, reconnect, halfHourSlots, resetDailyData, resetWeeklyData };
};

const playSound = (filename, context = '', volume = 0.8) => {
  try {
    const audio = new Audio(`${process.env.PUBLIC_URL}/sounds/${filename}`);
    audio.volume = volume;
    audio.play().catch(e => console.warn(`[Son] Échec lecture ${filename}:`, e.message));
  } catch (error) { console.error(`[Son] Erreur :`, error); }
};

// ============================================================================
// === APP — 🔊 AMBIANCES SONORES + 🎊 CONFETTIS + 🦉 FOND HIBOU + 🎨 VARIABLES CSS ===
// ============================================================================
const App = () => {
  const WS_URL = 'wss://cds-on3cx.anaveo.com/cdr-ws/';
  const prevEmployeesRef = useRef([]);
  const audioWarmedRef = useRef(false);
  const scheduledTimeoutsRef = useRef([]);

  useEffect(() => {
    let hideScrollTimeout;
    const handleScroll = () => {
      document.body.classList.add('show-scrollbar');
      clearTimeout(hideScrollTimeout);
      hideScrollTimeout = setTimeout(() => document.body.classList.remove('show-scrollbar'), 1000);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => { window.removeEventListener('scroll', handleScroll); clearTimeout(hideScrollTimeout); };
  }, []);

  const warmUpAudio = () => {
    if (audioWarmedRef.current) return;
    audioWarmedRef.current = true;
    try {
      const audio = new Audio(`${process.env.PUBLIC_URL}/sounds/silent.wav`);
      audio.volume = 0.01;
      audio.play().catch(() => {});
    } catch (e) {}
  };

  useEffect(() => {
    const unlock = () => warmUpAudio();
    ['click', 'keydown', 'touchstart'].forEach(e => window.addEventListener(e, unlock, { once: true }));
    return () => ['click', 'keydown', 'touchstart'].forEach(e => window.removeEventListener(e, unlock));
  }, []);

  const handleLostCall = (callId) => {
    const audio = new Audio(`${process.env.PUBLIC_URL}/sounds/fatality.mp3`);
    audio.volume = 0.9;
    audio.play().catch(() => {
      const fallback = new Audio(`${process.env.PUBLIC_URL}/sounds/fatality.mp3`);
      fallback.volume = 0.9; fallback.play().catch(() => {});
    });
  };

  const { dailyCalls, weeklyCalls, lastUpdate, isConnected, error, reconnect, halfHourSlots } =
    useWebSocketData(WS_URL, handleLostCall);
  useDailyResetScheduler(() => {});
  useWeeklyResetScheduler(() => {});
  const { employees, callVolumes, kpi } = useCallAggregates(dailyCalls, halfHourSlots);

  const slaDataForChart = useMemo(() => {
    const template = [
      { dayLabel: 'Lun', inbound: 0, outbound: 0 },
      { dayLabel: 'Mar', inbound: 0, outbound: 0 },
      { dayLabel: 'Mer', inbound: 0, outbound: 0 },
      { dayLabel: 'Jeu', inbound: 0, outbound: 0 },
      { dayLabel: 'Ven', inbound: 0, outbound: 0 },
    ];
    const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return weeklyCalls.reduce((acc, call) => {
      if (!call.startTime || !['CDS_IN', 'CDS_OUT'].includes(call.callType)) return acc;
      const dayLabel = dayNames[call.startTime.getDay()];
      const day = acc.find(d => d.dayLabel === dayLabel);
      if (day) {
        if (call.callType === 'CDS_IN') day.inbound += 1;
        else if (call.callType === 'CDS_OUT') day.outbound += 1;
      }
      return acc;
    }, [...template]);
  }, [weeklyCalls]);

  const isInboundAHTCritical = useMemo(
    () => getInboundAHTColor(mmssToSeconds(kpi.avgInboundAHT)) === 'error',
    [kpi.avgInboundAHT]
  );
  const isOutboundAHTCritical = useMemo(
    () => getOutboundAHTColor(mmssToSeconds(kpi.avgOutboundAHT)) === 'error',
    [kpi.avgOutboundAHT]
  );
  const isAbandonRateCritical = useMemo(
    () => isAbandonCritical(kpi.abandonRate),
    [kpi.abandonRate]
  );

  useEffect(() => {
    scheduledTimeoutsRef.current.forEach(id => clearTimeout(id));
    scheduledTimeoutsRef.current = [];
    const scheduleSoundAt = (targetHour, targetMinute, soundFile, label, allowedDays = null) => {
      const now = new Date();
      let scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), targetHour, targetMinute, 0, 0);
      if (Array.isArray(allowedDays) && allowedDays.length > 0) {
        let attempts = 0, found = false;
        while (attempts < 7) {
          if (allowedDays.includes(scheduledTime.getDay()) && scheduledTime > now) { found = true; break; }
          scheduledTime.setDate(scheduledTime.getDate() + 1); attempts++;
        }
        if (!found) scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, targetHour, targetMinute, 0, 0);
      } else {
        if (scheduledTime <= now) scheduledTime.setDate(scheduledTime.getDate() + 1);
      }
      const delay = Math.max(scheduledTime.getTime() - now.getTime(), 100);
      const timeoutId = setTimeout(() => {
        const currentDate = new Date();
        const isAllowed = !allowedDays || (Array.isArray(allowedDays) && allowedDays.includes(currentDate.getDay()));
        if (isAllowed) playSound(soundFile, label);
        const nextId = scheduleSoundAt(targetHour, targetMinute, soundFile, label, allowedDays);
        scheduledTimeoutsRef.current.push(nextId);
      }, delay);
      return timeoutId;
    };
    scheduledTimeoutsRef.current = [
      scheduleSoundAt(8, 30, 'debut.mp3', 'Début journée', [1, 2, 3, 4, 5]),
      scheduleSoundAt(12, 30, 'pause.mp3', 'Pause déjeuner', [1, 2, 3, 4, 5]),
      scheduleSoundAt(14, 0, 'reprise.mp3', 'Reprise après pause', [1, 2, 3, 4, 5]),
      scheduleSoundAt(18, 0, 'fin.mp3', 'Fin journée (Lun-Jeu)', [1, 2, 3, 4]),
      scheduleSoundAt(17, 0, 'fin.mp3', 'Fin journée (Vendredi)', [5]),
    ];
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        scheduledTimeoutsRef.current.forEach(id => clearTimeout(id));
        scheduledTimeoutsRef.current = [
          scheduleSoundAt(8, 30, 'debut.mp3', 'Début journée', [1, 2, 3, 4, 5]),
          scheduleSoundAt(12, 30, 'pause.mp3', 'Pause déjeuner', [1, 2, 3, 4, 5]),
          scheduleSoundAt(14, 0, 'reprise.mp3', 'Reprise après pause', [1, 2, 3, 4, 5]),
          scheduleSoundAt(18, 0, 'fin.mp3', 'Fin journée (Lun-Jeu)', [1, 2, 3, 4]),
          scheduleSoundAt(17, 0, 'fin.mp3', 'Fin journée (Vendredi)', [5]),
        ];
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      scheduledTimeoutsRef.current.forEach(id => clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    if (employees.length === 0) return;
    const totalCalls = kpi.totalAnsweredCalls + kpi.missedCallsTotal + kpi.totalOutboundCalls;
    if (totalCalls < 50) return;
    const prevEmployees = prevEmployeesRef.current;
    const currentTop = employees.reduce((top, a) =>
      (a.inbound + a.outbound) > (top?.inbound + top?.outbound || 0) ? a : top, null);
    const prevTop = prevEmployees.reduce((top, a) =>
      (a.inbound + a.outbound) > (top?.inbound + top?.outbound || 0) ? a : top, null);
    if (currentTop && (!prevTop || prevTop.name !== currentTop.name)) {
      const allowedFirstNames = new Set(['xavier', 'rana', 'romain', 'nicolas', 'julien', 'benjamin', 'malik', 'marina', 'carla', 'christophe', 'gwenaëlle']);
      const firstName = currentTop.name.split(' ')[0]?.toLowerCase() || '';
      const soundToPlay = allowedFirstNames.has(firstName) ? `${firstName}.mp3` : 'passage.mp3';
      playSound(soundToPlay, `Top agent : ${currentTop.name}`);
    }
    prevEmployeesRef.current = [...employees];
  }, [employees, kpi]);

  // Style commun des conteneurs widgets — CONSOMME LES VARIABLES CSS
  const widgetBoxSx = {
    mb: 3,
    background: 'var(--widget-bg)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderRadius: '20px',
    border: '1px solid var(--widget-border)',
    borderTop: '2px solid #FFD700',
    boxShadow: 'var(--widget-shadow)',
    p: 3,
    position: 'relative',
  };

  const bareWidgetSx = {
    mb: 3,
    width: '100%',
    background: 'transparent',
    border: 'none',
    boxShadow: 'none',
    p: 0,
  };

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700;800;900&family=Rajdhani:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=Great+Vibes&family=Cinzel+Decorative:wght@400;700;900&display=swap" rel="stylesheet" />

      {/* 🎊 CONFETTIS + BULLES AU PREMIER PLAN */}
      <ConfettiLayer />

      <Box
        className="dashboard-scroll"
        sx={{
          minHeight: '100vh', maxHeight: '100vh', overflowY: 'auto',
          py: { xs: 2, md: 3 },
          position: 'relative', zIndex: 10, color: '#ffffff',
          fontFamily: '"Inter", sans-serif', px: { xs: 1, sm: 1.5, md: 2 },
        }}
      >
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', width: '100%' }}>

          <FestiveHeader isConnected={isConnected} />

          {!isConnected && (
            <Box sx={{
              mb: 3, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2,
              borderRadius: '16px', border: '2px solid var(--widget-border)',
              background: 'var(--widget-bg)', backdropFilter: 'blur(18px)',
              boxShadow: 'var(--widget-shadow)',
              animation: 'alert-pulse 2s infinite',
            }}>
              <Typography sx={{
                color: '#ffffff', fontWeight: 700,
                fontFamily: '"Orbitron", sans-serif', letterSpacing: '1px',
                textShadow: '0 0 10px rgba(255, 215, 0, 0.8), 0 2px 6px rgba(0,0,0,0.9)',
              }}>⚠️ CONNEXION WEBSOCKET PERDUE</Typography>
              <Button size="small" variant="outlined" onClick={reconnect} sx={{
                background: 'linear-gradient(135deg, rgba(212, 175, 55, 0.85), rgba(255, 215, 0, 0.65))',
                color: '#0a0f1e', fontWeight: 700, border: '1.5px solid rgba(255, 215, 0, 0.6)',
                '&:hover': { background: 'linear-gradient(135deg, rgba(230, 195, 74, 0.95), rgba(255, 224, 102, 0.75))' },
              }}>🔄 Reconnecter</Button>
            </Box>
          )}

          {/* === SECTION KPIs === */}
          <Box sx={widgetBoxSx}>
            <StatusBadge isConnected={isConnected} />

            <Typography sx={{
              fontFamily: '"Cinzel Decorative", serif',
              fontSize: '1.8rem',
              fontWeight: 900,
              color: '#FFD700',
              textShadow: '0 0 15px rgba(255, 215, 0, 0.5)',
              mb: 2,
              pr: { xs: 0, md: 12 },
            }}>
              🎆 PERFORMANCES DU JOUR
            </Typography>

            <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{
                  background: 'var(--widget-card-bg)',
                  borderRadius: '16px', p: 2,
                  border: '1px solid var(--widget-border-soft)',
                  minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center',
                }}>
                  <Typography sx={{ fontSize: '0.7rem', color: '#FFD700', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', mb: 0.5 }}>🦉 Total Techs</Typography>
                  <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', textShadow: '0 0 10px rgba(255, 215, 0, 0.4)' }}>{kpi.totalAgents}</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{
                  background: 'var(--widget-card-bg)',
                  borderRadius: '16px', p: 2,
                  border: '1px solid var(--widget-border-soft)',
                  minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center',
                }}>
                  <Typography sx={{ fontSize: '0.7rem', color: '#FFD700', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', mb: 0.5 }}>📞 Appels Traités</Typography>
                  <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', textShadow: '0 0 10px rgba(255, 215, 0, 0.4)' }}>{kpi.totalCallsThisWeek}</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{
                  background: 'var(--widget-card-bg)',
                  borderRadius: '16px', p: 2,
                  border: `1px solid ${isInboundAHTCritical ? 'rgba(220, 20, 60, 0.6)' : 'var(--widget-border-soft)'}`,
                  minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center',
                }}>
                  <Typography sx={{ fontSize: '0.7rem', color: isInboundAHTCritical ? '#DC143C' : '#FFD700', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', mb: 0.5 }}>⏱️ Avg Inbound AHT</Typography>
                  <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', textShadow: `0 0 10px ${isInboundAHTCritical ? 'rgba(220, 20, 60, 0.6)' : 'rgba(255, 215, 0, 0.4)'}` }}>{kpi.avgInboundAHT}</Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{
                  background: 'var(--widget-card-bg)',
                  borderRadius: '16px', p: 2,
                  border: `1px solid ${isOutboundAHTCritical ? 'rgba(220, 20, 60, 0.6)' : 'var(--widget-border-soft)'}`,
                  minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center',
                }}>
                  <Typography sx={{ fontSize: '0.7rem', color: isOutboundAHTCritical ? '#DC143C' : '#FFD700', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', mb: 0.5 }}>📤 Avg Outbound AHT</Typography>
                  <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', textShadow: `0 0 10px ${isOutboundAHTCritical ? 'rgba(220, 20, 60, 0.6)' : 'rgba(255, 215, 0, 0.4)'}` }}>{kpi.avgOutboundAHT}</Typography>
                </Box>
              </Grid>
            </Grid>

            <Grid container spacing={2.5} sx={{ mt: 2 }}>
              {[
                { title: "Appels Répondus", value: kpi.totalAnsweredCalls, icon: "✅", color: "#FFD700" },
                { title: "Appels Transférés", value: kpi.missedCallsTotal, icon: "❌", color: "#DC143C" },
                { title: "Total Entrants", value: kpi.totalInboundCalls, icon: "📥", color: "#37b36a" },
                { title: "Total Sortants", value: kpi.totalOutboundCalls, icon: "📤", color: "#FFD700" },
                { title: "Taux d'Abandon", value: kpi.abandonRate, icon: "📉", color: isAbandonRateCritical ? "#DC143C" : "#FFD700" },
              ].map((item, i) => (
                <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={i}>
                  <Box sx={{
                    background: 'var(--widget-card-bg)',
                    borderRadius: '16px', p: 2,
                    border: `1px solid ${item.color}50`,
                    minHeight: '120px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center',
                  }}>
                    <Typography sx={{ fontSize: '1.5rem', mb: 0.5 }}>{item.icon}</Typography>
                    <Typography sx={{ fontSize: '0.7rem', color: item.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', mb: 0.5 }}>
                      {item.title}
                    </Typography>
                    <Typography sx={{ fontSize: '2.2rem', fontWeight: 800, color: '#ffffff', textShadow: `0 0 10px ${item.color}60` }}>
                      {item.value}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Box>

          {/* === VOLUME D'APPELS === */}
          <Box sx={bareWidgetSx}>
            <CallVolumeChart callVolumes={callVolumes} wsConnected={isConnected} halfHourSlots={halfHourSlots} />
          </Box>

          {/* === EXPERTS À L'ŒUVRE === */}
          <Box sx={bareWidgetSx}>
            <AgentTable
              employees={employees.map((emp) => ({
                ...emp,
                avgInboundAHT: formatSecondsToMMSS(emp.inbound > 0 ? Math.floor(emp.inboundHandlingTimeSec / emp.inbound) : 0),
                avgOutboundAHT: formatSecondsToMMSS(emp.outbound > 0 ? Math.floor(emp.outboundHandlingTimeSec / emp.outbound) : 0),
              }))}
              isLoading={!isConnected && employees.length === 0}
              isConnected={isConnected}
              lastUpdate={lastUpdate}
            />
          </Box>

          {/* === SLA HEBDOMADAIRE === */}
          <Box pb={4} sx={bareWidgetSx}>
            <SLABarchart slaData={slaDataForChart} wsConnected={isConnected} />
          </Box>
        </Box>
      </Box>

      <style>{`
        /* 🎨 VARIABLES CSS GLOBALES — source unique de vérité pour tous les widgets */
        :root {
          --widget-bg: rgba(10, 15, 30, 0.65);
          --widget-bg-alt: rgba(212, 175, 55, 0.10);
          --widget-card-bg: rgba(5, 7, 13, 0.5);
          --widget-border: rgba(255, 215, 0, 0.5);
          --widget-border-soft: rgba(255, 215, 0, 0.3);
          --widget-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
        }

        /* 🛡️ FILET DE SÉCURITÉ : uniformise automatiquement les cadres internes
           des composants enfants (CallVolumeChart, AgentTable, SLABarchart) */
        .glass-panel,
        .MuiPaper-root,
        .MuiCard-root,
        [class*="glass"],
        [class*="frosted"] {
          background: var(--widget-bg) !important;
          border: 1px solid var(--widget-border) !important;
          border-top: 2px solid #FFD700 !important;
          box-shadow: var(--widget-shadow) !important;
          backdrop-filter: blur(20px) !important;
          -webkit-backdrop-filter: blur(20px) !important;
        }

        body {
          background-color: #05070D !important;
          background-image: url('${process.env.PUBLIC_URL}/images/nouvel-an-owl-bg.jpg') !important;
          background-size: cover !important;
          background-position: center center !important;
          background-repeat: no-repeat !important;
          background-attachment: fixed !important;
        }
        html, body { overflow: hidden; height: 100%; -ms-overflow-style: none; scrollbar-width: none; }
        html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; }
        .dashboard-scroll { scrollbar-width: none; -ms-overflow-style: none; }
        .dashboard-scroll::-webkit-scrollbar { display: none; }
        @keyframes alert-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(255, 215, 0, 0.5); } 50% { box-shadow: 0 0 0 15px rgba(255, 215, 0, 0); } }
        @keyframes pulse-status { 0%, 100% { box-shadow: 0 0 0 0 rgba(55, 179, 106, 0.5); } 50% { box-shadow: 0 0 0 6px rgba(55, 179, 106, 0); } }

        @keyframes confetti-layer-fall {
          0%   { transform: translate3d(0, -8vh, 0) rotateZ(0deg) rotateY(0deg); opacity: 0; }
          8%   { opacity: 1; }
          92%  { opacity: 1; }
          100% { transform: translate3d(var(--sway, 40px), 112vh, 0) rotateZ(360deg) rotateY(360deg); opacity: 0; }
        }
        @keyframes bubble-layer-rise {
          0%   { transform: translate3d(0, 0, 0) scale(0.7); opacity: 0; }
          10%  { opacity: 0.8; }
          90%  { opacity: 0.65; }
          100% { transform: translate3d(var(--sway, 20px), -116vh, 0) scale(1.15); opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .confetti-piece, .bubble-piece { animation: none !important; }
        }
      `}</style>
    </>
  );
};

export default App;