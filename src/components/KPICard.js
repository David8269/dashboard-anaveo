import React, { useEffect, useState, useRef } from 'react';
import { Card, CardContent, Typography } from '@mui/material';

const getIconForTitle = (title) => {
  const lower = title.toLowerCase();
  if (lower.includes('agent') || lower.includes('tech') || lower.includes('expert')) return '🦉';
  if (lower.includes('call') || lower.includes('appel') || lower.includes('entrant')) return '📥';
  if (lower.includes('abandon') || lower.includes('perdu') || lower.includes('missed')) return '❌';
  if (lower.includes('aht') || lower.includes('durée') || lower.includes('temps')) return '⏱️';
  if (lower.includes('total') || lower.includes('nombre')) return '📊';
  if (lower.includes('outbound') || lower.includes('sortant')) return '🦉';
  if (lower.includes('rate') || lower.includes('taux')) return '📉';
  return '✨';
};

export default function KPICard({
  title,
  subtitle,
  value,
  valueColor,
  height = 130,
  unit,
  tooltip,
  isCritical = false
}) {
  const [animate, setAnimate] = useState(false);
  const prevValueRef = useRef(value);

  // 🛠️ RECONSTRUIT — pop de scale à chaque changement de valeur
  useEffect(() => {
    if (prevValueRef.current !== value) {
      setAnimate(true);
      prevValueRef.current = value;
      const t = setTimeout(() => setAnimate(false), 250);
      return () => clearTimeout(t);
    }
  }, [value]);

  // 🛠️ RECONSTRUIT — dérivations utilisées par le JSX visible
  const icon = getIconForTitle(title || '');
  const isValueCritical = Boolean(isCritical);
  const textColor = valueColor || '#ffffff';

  return (
    <>
      {/* 🛠️ RECONSTRUIT — ouverture de la Card + début du sx (aligné sur tes autres widgets) */}
      <Card
        sx={{
          height,
          position: 'relative',
          overflow: 'hidden',
          background: 'var(--widget-card-bg)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderRadius: '16px',
          border: `1px solid ${isValueCritical ? 'rgba(220, 20, 60, 0.6)' : 'var(--widget-border-soft)'}`,
          boxShadow: 'var(--widget-shadow)',
          transition: 'all 0.3s ease',
          '&:hover': {
            transform: 'translateY(-3px)',
            borderColor: isValueCritical ? 'rgba(220, 20, 60, 0.8)' : 'rgba(255, 215, 0, 0.6)',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), 0 0 35px rgba(255, 215, 0, 0.18)',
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
            zIndex: 1,
          },
          '&::before': {
            content: '""',
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: isValueCritical
              ? 'radial-gradient(circle at 50% 0%, rgba(220, 20, 60, 0.12) 0%, transparent 70%)'
              : 'radial-gradient(circle at 50% 0%, rgba(255, 215, 0, 0.12) 0%, transparent 70%)',
            pointerEvents: 'none',
            zIndex: 0,
          },
          '& > div:nth-of-type(1)': {
            '&::before': {
              content: '""',
              position: 'absolute',
              top: '10%',
              left: '-40%',
              width: '180%',
              height: '80%',
              background: isValueCritical
                ? 'radial-gradient(circle at 60% 40%, rgba(220, 20, 60, 0.06), transparent 75%)'
                : 'radial-gradient(circle at 40% 60%, rgba(247, 231, 206, 0.08), transparent 80%)',
              pointerEvents: 'none',
              zIndex: 0,
              animation: 'newyear-drift-kpi 18s linear infinite',
            },
          },
        }}
      >
        <CardContent
          sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: tooltip ? 'help' : 'default',
            position: 'relative',
            zIndex: 1,
            padding: '16px !important',
          }}
        >
          <Typography
            variant="overline"
            sx={{
              fontWeight: 700,
              color: isValueCritical ? '#ff6b6b' : '#FFD700',
              textShadow: isValueCritical
                ? '0 0 10px rgba(220, 20, 60, 0.6), 0 1px 4px rgba(0,0,0,0.9)'
                : '0 0 10px rgba(255, 215, 0, 0.5), 0 1px 4px rgba(0,0,0,0.9)',
              fontFamily: '"Cinzel Decorative", serif',
              fontSize: '1.1rem',
              display: 'flex',
              alignItems: 'center',
              gap: 0.5,
              textAlign: 'center',
              lineHeight: 1.3,
              letterSpacing: '0.5px',
              ...(isValueCritical && {
                animation: 'twinkle-newyear 3s infinite alternate',
              }),
            }}
          >
            {icon} {title}
          </Typography>

          {subtitle && (
            <Typography
              variant="caption"
              sx={{
                color: '#F7E7CE',
                display: 'block',
                mb: 1,
                fontSize: '0.85rem',
                fontWeight: 600,
                textAlign: 'center',
                lineHeight: 1.3,
                fontFamily: '"Rajdhani", sans-serif',
                letterSpacing: '0.5px',
                textShadow: '0 0 8px rgba(247, 231, 206, 0.4), 0 1px 4px rgba(0,0,0,0.9)',
              }}
            >
              {subtitle}
            </Typography>
          )}

          <Typography
            variant="h3"
            component="div"
            sx={{
              mt: 1,
              color: textColor,
              textAlign: 'center',
              fontWeight: 800,
              fontFamily: '"Orbitron", sans-serif',
              transition: 'all 0.3s ease',
              willChange: 'transform',
              transformOrigin: 'center',
              display: 'flex',
              alignItems: 'flex-end',
              gap: 0.5,
              textShadow: `0 0 15px ${isValueCritical ? 'rgba(220, 20, 60, 0.6)' : 'rgba(255, 255, 255, 0.3)'}, 0 2px 6px rgba(0,0,0,0.95)`,
              ...(animate && {
                transform: 'scale(1.12)',
                transition: 'transform 0.2s cubic-bezier(0.2, 0.8, 0.4, 1)',
              }),
              ...(isValueCritical && {
                textShadow: '0 0 20px rgba(220, 20, 60, 0.8), 0 2px 6px rgba(0,0,0,0.95)',
                animation: 'twinkle-newyear 2.5s infinite alternate',
              }),
            }}
            aria-live="polite"
          >
            {value != null ? value : '-'}
            {unit && (
              <Typography
                component="span"
                variant="subtitle1"
                sx={{
                  color: '#FFD700',
                  fontWeight: 600,
                  fontSize: '1rem',
                  fontFamily: '"Rajdhani", sans-serif',
                  ml: 0.5,
                  textShadow: '0 0 8px rgba(255, 215, 0, 0.4), 0 1px 4px rgba(0,0,0,0.9)',
                }}
              >
                {unit}
              </Typography>
            )}
          </Typography>
        </CardContent>
      </Card>

      {/* 🛠️ RECONSTRUIT — keyframes référencées par le JSX visible */}
      <style>{`
        @keyframes twinkle-newyear {
          0%   { opacity: 1; }
          100% { opacity: 0.78; }
        }
        @keyframes newyear-drift-kpi {
          0%   { transform: translateX(0) translateY(0); }
          50%  { transform: translateX(-8%) translateY(-4%); }
          100% { transform: translateX(0) translateY(0); }
        }
      `}</style>
    </>
  );
}