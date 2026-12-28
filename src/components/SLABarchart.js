import React, { useState, useEffect, useRef } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Box,
  Skeleton,
  Chip,
} from '@mui/material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

// ============================================================================
// === 🎆 SLA HEBDOMADAIRE — ÉDITION NOUVEL AN (or / champagne / nuit) ===
// ============================================================================
const INBOUND_COLOR = '#37b36a';
const OUTBOUND_COLOR = '#FFD700';

const formatNumber = (num) => (num >= 1000 ? (num / 1000).toFixed(1) + 'k' : num.toString());
const hideZeroLabels = (value) => (value === 0 ? '' : formatNumber(value));

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <Box
        sx={{
          backgroundColor: 'rgba(10, 15, 30, 0.6)',
          border: '1px solid rgba(255, 215, 0, 0.4)',
          borderTop: '2px solid #FFD700',
          borderRadius: 2,
          p: 1.5,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6), 0 0 20px rgba(255, 215, 0, 0.1)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: '#FFD700',
            fontWeight: 700,
            display: 'block',
            mb: 1,
            fontFamily: '"Rajdhani", sans-serif',
            fontSize: '1rem',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            textShadow: '0 0 8px rgba(255, 215, 0, 0.5)',
          }}
        >
          🕰️ {label}
        </Typography>
        {payload.map((entry, index) => {
          const labels = {
            inbound: 'Appels entrants',
            outbound: 'Appels sortants',
          };
          const colors = {
            inbound: INBOUND_COLOR,
            outbound: OUTBOUND_COLOR,
          };
          const icons = {
            inbound: '📥',
            outbound: '🦉',
          };
          return (
            <Typography
              key={index}
              variant="body2"
              sx={{
                color: '#ffffff',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 0.8,
                mb: 0.5,
                fontFamily: '"Inter", sans-serif',
              }}
            >
              <Box
                component="span"
                sx={{
                  width: 10,
                  height: 10,
                  bgcolor: colors[entry.dataKey],
                  borderRadius: '2px',
                  display: 'inline-block',
                  boxShadow: `0 0 6px ${colors[entry.dataKey]}`,
                }}
              />
              {icons[entry.dataKey]} {labels[entry.dataKey] || entry.name} :{' '}
              <strong style={{ color: colors[entry.dataKey], fontFamily: '"Orbitron", sans-serif' }}>
                {formatNumber(entry.value)}
              </strong>
            </Typography>
          );
        })}
      </Box>
    );
  }
  return null;
};

function SLABarchart({ slaData = [], wsConnected = false }) {
  const [data, setData] = useState([]);
  const [animate, setAnimate] = useState(false);
  const prevSlaDataRef = useRef([]);

  useEffect(() => {
    const prev = prevSlaDataRef.current;
    const hasChanged =
      prev.length !== slaData.length ||
      prev.some((d, i) => d.inbound !== slaData[i]?.inbound || d.outbound !== slaData[i]?.outbound);

    // 🛠️ Correctif : la ref était synchronisée uniquement quand rien ne changeait,
    // ce qui rendait la comparaison morte et pulsait à chaque rendu.
    prevSlaDataRef.current = slaData;

    if (hasChanged) {
      setData(slaData);
      setAnimate(true);
      const timer = setTimeout(() => setAnimate(false), 600);
      return () => clearTimeout(timer);
    }
  }, [slaData]);

  if (data.length === 0) {
    return (
      <Card
        sx={{
          backgroundColor: 'rgba(10, 15, 30, 0.2)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          width: '100%',
          borderRadius: 4,
          border: '1px solid rgba(255, 215, 0, 0.35)',
          borderTop: '2px solid #FFD700',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 0 20px rgba(255, 215, 0, 0.05)',
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.4s ease',
          '&::after': {
            content: '""', position: 'absolute', top: 0, left: '6%', right: '6%', height: '6px',
            background: 'linear-gradient(180deg, rgba(255,243,176,0.5), transparent)',
            borderRadius: '0 0 8px 8px', pointerEvents: 'none', opacity: .7, zIndex: 2,
          },
          '&:hover': {
            backgroundColor: 'rgba(16, 22, 42, 0.28)',
            borderColor: 'rgba(255, 215, 0, 0.6)',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5), 0 0 35px rgba(255, 215, 0, 0.18)',
            transform: 'translateY(-4px)',
          },
        }}
      >
        <CardContent sx={{ position: 'relative', zIndex: 1 }}>
          <Typography
            variant="overline"
            sx={{
              fontFamily: '"Cinzel Decorative", serif',
              color: '#FFD700',
              textShadow: '0 0 12px rgba(255, 215, 0, 0.5), 0 1px 4px rgba(0,0,0,0.9)',
              fontSize: '1.5rem',
              fontWeight: 700,
              mb: 2,
              display: 'block',
              letterSpacing: '0.08em',
            }}
          >
            🎆 Volume hebdomadaire des appels
          </Typography>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Chip
              label={wsConnected ? "Les flûtes sont prêtes, en attente d'appels..." : 'Préparation du réveillon en cours...'}
              size="small"
              sx={{
                mb: 2,
                background: 'rgba(255, 215, 0, 0.12)',
                backdropFilter: 'blur(6px)',
                color: '#FFD700',
                fontFamily: '"Rajdhani", sans-serif',
                fontWeight: 700,
                letterSpacing: '1px',
                animation: wsConnected ? 'none' : 'pulse-newyear 2s infinite alternate',
                border: '1px solid rgba(255, 215, 0, 0.4)',
              }}
            />
            <Skeleton
              variant="rectangular"
              width="100%"
              height={350}
              sx={{
                backgroundColor: 'rgba(10, 15, 30, 0.16)',
                borderRadius: 2,
              }}
            />
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <style>
        {`
          @keyframes pulse-newyear {
            0% { transform: scale(1); box-shadow: 0 0 10px rgba(255, 215, 0, 0.2); }
            100% { transform: scale(1.03); box-shadow: 0 0 22px rgba(255, 215, 0, 0.45); }
          }

          @keyframes bar-rise-newyear {
            0% { opacity: 0.6; transform: scaleY(0); transform-origin: bottom; }
            100% { opacity: 1; transform: scaleY(1); }
          }

          @keyframes newyear-glow {
            0%, 100% { text-shadow: 0 0 8px rgba(212, 175, 55, 0.4); }
            50% { text-shadow: 0 0 15px rgba(255, 215, 0, 0.8); }
          }

          @keyframes newyear-drift-chart {
            0% { transform: translateX(0) translateY(0); opacity: 0.3; }
            50% { transform: translateX(-6%) translateY(-3%); opacity: 0.6; }
            100% { transform: translateX(0) translateY(0); opacity: 0.3; }
          }

          @keyframes pulse-status-connected {
            0%, 100% { box-shadow: 0 0 0 0 rgba(55, 179, 106, 0.5); }
            50% { box-shadow: 0 0 0 8px rgba(55, 179, 106, 0); }
          }

          .ribbon-hover-newyear {
            position: relative;
            overflow: hidden;
          }
          .ribbon-hover-newyear::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle, rgba(255, 215, 0, 0.1) 0%, transparent 70%);
            opacity: 0;
            transform: scale(0.3);
            transition: all 0.4s ease;
            pointer-events: none;
            border-radius: 50%;
          }
          .ribbon-hover-newyear:hover::before {
            opacity: 1;
            transform: scale(1);
            animation: newyear-ripple-chart 0.6s ease-out;
          }
          @keyframes newyear-ripple-chart {
            0% { transform: scale(0.3); opacity: 0.8; }
            100% { transform: scale(1.5); opacity: 0; }
          }
        `}
      </style>

      <Card
        className="ribbon-hover-newyear"
        sx={{
          backgroundColor: 'rgba(10, 15, 30, 0.2)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          width: '100%',
          borderRadius: 4,
          border: '1px solid rgba(255, 215, 0, 0.35)',
          borderTop: '2px solid #FFD700',
          boxShadow: '0 8px 32px rgba(0,0,0,0.5), inset 0 0 20px rgba(255, 215, 0, 0.05)',
          position: 'relative',
          overflow: 'hidden',
          transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
          ...(animate && {
            animation: 'pulse-newyear 0.6s ease-in-out',
          }),
          '&:hover': {
            backgroundColor: 'rgba(16, 22, 42, 0.28)',
            borderColor: 'rgba(255, 215, 0, 0.6)',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.5), 0 0 35px rgba(255, 215, 0, 0.2)',
            transform: 'translateY(-4px)',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: '6%',
            right: '6%',
            height: '6px',
            background: 'linear-gradient(180deg, rgba(255,243,176,0.5), transparent)',
            borderRadius: '0 0 8px 8px',
            pointerEvents: 'none',
            opacity: 0.7,
            zIndex: 2,
          },
          '& > .newyear-top-ribbon': {
            content: '""',
            position: 'absolute',
            top: '2px',
            left: 0,
            right: 0,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, #D4AF37, rgba(255, 243, 176, 0.5), #F7E7CE, #FFD700, transparent)',
            animation: 'newyear-glow 3s infinite',
            zIndex: 1,
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: '15%',
            left: '-60%',
            width: '220%',
            height: '70%',
            background: 'radial-gradient(circle at 50% 40%, rgba(212, 175, 55, 0.06), transparent 80%)',
            pointerEvents: 'none',
            zIndex: 0,
            animation: 'newyear-drift-chart 25s linear infinite',
          },
        }}
      >
        <Box className="newyear-top-ribbon" />
        <CardContent sx={{ position: 'relative', zIndex: 1, pt: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography
              variant="overline"
              sx={{
                fontFamily: '"Cinzel Decorative", serif',
                color: '#FFD700',
                textShadow: '0 0 12px rgba(255, 215, 0, 0.5), 0 1px 4px rgba(0,0,0,0.9)',
                fontSize: '1.5rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
              }}
            >
              🎆 Volume des appels
            </Typography>
            <Chip
              label={wsConnected ? '🎆 Connecté' : '🥂 Déconnecté'}
              size="small"
              sx={{
                fontSize: 12,
                background: wsConnected
                  ? 'rgba(55, 179, 106, 0.08)'
                  : 'rgba(247, 231, 206, 0.08)',
                backdropFilter: 'blur(6px)',
                color: wsConnected ? '#37b36a' : '#F7E7CE',
                fontWeight: 700,
                fontFamily: '"Rajdhani", sans-serif',
                letterSpacing: '1px',
                animation: wsConnected ? 'pulse-status-connected 2s infinite' : 'none',
                border: `1px solid ${wsConnected ? 'rgba(55, 179, 106, 0.45)' : 'rgba(247, 231, 206, 0.4)'}`,
              }}
            />
          </Box>

          <ResponsiveContainer width="100%" height={400}>
            <BarChart
              data={data}
              margin={{ top: 30, right: 20, left: 10, bottom: 20 }}
              barSize={100}
            >
              {/* 🥂 Dégradés vert profond / or-champagne pour les barres */}
              <defs>
                <linearGradient id="sla-inbound-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4ecb7d" />
                  <stop offset="100%" stopColor="#1f8a4c" />
                </linearGradient>
                <linearGradient id="sla-outbound-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF3B0" />
                  <stop offset="45%" stopColor="#FFD700" />
                  <stop offset="100%" stopColor="#D4AF37" />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 215, 0, 0.15)"
                opacity={0.4}
              />

              <XAxis
                dataKey="dayLabel"
                stroke="#FFD700"
                tick={{
                  fill: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: '"Inter", sans-serif',
                }}
              />

              <YAxis
                stroke="#FFD700"
                tick={{
                  fill: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  fontFamily: '"Inter", sans-serif',
                }}
                tickFormatter={hideZeroLabels}
              />

              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 215, 0, 0.08)' }} />

              <Bar
                dataKey="inbound"
                name="Appels entrants"
                fill="url(#sla-inbound-grad)"
                fillOpacity={0.9}
                radius={[4, 4, 0, 0]}
                animationDuration={1200}
                style={{ animation: 'bar-rise-newyear 1s cubic-bezier(0.2, 0.8, 0.4, 1) forwards' }}
              >
                <LabelList
                  dataKey="inbound"
                  position="top"
                  fill="#ffffff"
                  fontWeight="bold"
                  fontSize={12}
                  formatter={hideZeroLabels}
                  style={{
                    textShadow: '0 0 8px rgba(55, 179, 106, 0.6)',
                    fontFamily: '"Orbitron", sans-serif',
                    animation: 'newyear-glow 3s infinite alternate',
                  }}
                />
              </Bar>

              <Bar
                dataKey="outbound"
                name="Appels sortants"
                fill="url(#sla-outbound-grad)"
                fillOpacity={0.9}
                radius={[4, 4, 0, 0]}
                animationDuration={1200}
                style={{ animation: 'bar-rise-newyear 1s cubic-bezier(0.2, 0.8, 0.4, 1) forwards' }}
              >
                <LabelList
                  dataKey="outbound"
                  position="top"
                  fill="#ffffff"
                  fontWeight="bold"
                  fontSize={12}
                  formatter={hideZeroLabels}
                  style={{
                    textShadow: '0 0 8px rgba(255, 215, 0, 0.6)',
                    fontFamily: '"Orbitron", sans-serif',
                    animation: 'newyear-glow 3s infinite alternate',
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>

          <Box sx={{ display: 'flex', justifyContent: 'center', gap: 6, pt: 3, pb: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 14,
                  height: 14,
                  bgcolor: INBOUND_COLOR,
                  borderRadius: '2px',
                  boxShadow: `0 0 8px ${INBOUND_COLOR}`,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  opacity: 0.9,
                }}
              />
              <Typography
                variant="body1"
                sx={{
                  fontFamily: '"Rajdhani", sans-serif',
                  fontWeight: 600,
                  fontSize: 13,
                  letterSpacing: '0.5px',
                  color: '#ffffff',
                  textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                }}
              >
                Appels entrants
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 14,
                  height: 14,
                  bgcolor: OUTBOUND_COLOR,
                  borderRadius: '2px',
                  boxShadow: `0 0 8px ${OUTBOUND_COLOR}`,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  opacity: 0.9,
                }}
              />
              <Typography
                variant="body1"
                sx={{
                  fontFamily: '"Rajdhani", sans-serif',
                  fontWeight: 600,
                  fontSize: 13,
                  letterSpacing: '0.5px',
                  color: '#ffffff',
                  textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                }}
              >
                Appels sortants
              </Typography>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </>
  );
}

export default SLABarchart;