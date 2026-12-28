import React, { useMemo } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Chip,
  Box,
  Skeleton,
  Tooltip,
} from '@mui/material';

// ============================================================================
// === HELPERS ===
// ============================================================================
const getDurationColor = (seconds) => {
  if (!seconds || isNaN(seconds)) return 'default';
  if (seconds <= 600) return 'success';
  if (seconds <= 900) return 'warning';
  return 'error';
};

const getAvatarSrc = (name = '') => {
  const firstName = name.split(' ')[0]?.toLowerCase() || '';
  const avatarMap = {
    'benjamin': 'Benjamin Lespeau.jpg', 'gwenaëlle': 'Gwenaëlle Valenti.jpg', 'julien': 'Julien Meyer.jpg',
    'malik': 'Malik Mounib.jpg', 'marina': 'Marina Mignon.jpg', 'nicolas': 'Nicolas Prele.jpg',
    'rana': 'Rana Al Kas Ellia.jpg', 'romain': 'Romain Imperatori.jpg', 'xavier': 'Xavier Rochard.jpg',
    'kévin': 'Yannick Mallon.jpg', 'vivien': 'Yannick Mallon.jpg', 'yannick': 'Yannick Mallon.jpg', 'carla': 'Carla Terraillon.jpg',
  };
  const imageFile = avatarMap[firstName];
  return imageFile ? `${process.env.PUBLIC_URL}/images/${imageFile}` : null;
};

const getInitials = (name = '') => name.split(' ').filter(Boolean).map((n) => n[0]).join('').toUpperCase().substring(0, 2);

const getFirstName = (name = '') => {
  const first = String(name).trim().split(/\s+/)[0] || '';
  if (!first) return '-';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
};

const mmssToSeconds = (mmss) => {
  if (!mmss || mmss === '-') return null;
  const [m, s] = mmss.split(':').map(Number);
  return m * 60 + s;
};

// ============================================================================
// === CADRE UNIFIÉ (variables CSS) ===
// ============================================================================
const frostedGlassSx = {
  position: 'relative',
  overflow: 'hidden',
  background: 'var(--widget-bg)',
  backdropFilter: 'blur(20px)',
  WebkitBackdropFilter: 'blur(20px)',
  borderRadius: '20px',
  border: '1px solid var(--widget-border)',
  borderTop: '2px solid #FFD700',
  boxShadow: 'var(--widget-shadow)',
  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  '&::after': {
    content: '""', position: 'absolute', top: 0, left: '6%', right: '6%', height: '6px',
    background: 'linear-gradient(180deg, rgba(255,243,176,0.5), transparent)',
    borderRadius: '0 0 8px 8px', pointerEvents: 'none', opacity: .7, zIndex: 2,
  },
  '&:hover': {
    borderColor: 'rgba(255, 215, 0, 0.7)',
    boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), 0 0 35px rgba(255, 215, 0, 0.18)',
  },
};

// ============================================================================
// === GRILLE : tableLayout fixed + pourcentages ===
// ============================================================================
const COL = [
  { w: '6%',  align: 'center' }, // #
  { w: '22%', align: 'center' }, // ✅ Prénom centré horizontalement
  { w: '18%', align: 'center' }, // Appels entrants
  { w: '18%', align: 'center' }, // AHT Entrant
  { w: '18%', align: 'center' }, // Appels sortants
  { w: '18%', align: 'center' }, // AHT Sortant
];

const headerCell = (i) => ({
  width: COL[i].w,
  textAlign: COL[i].align,
  py: 1.4,
  color: '#FFD700',
  fontFamily: '"Rajdhani", sans-serif',
  fontWeight: 700,
  fontSize: '0.85rem',
  letterSpacing: '1.4px',
  textTransform: 'uppercase',
  verticalAlign: 'middle',
  backgroundColor: 'rgba(5, 7, 13, 0.6)',
  borderBottom: '2px solid rgba(255, 215, 0, 0.45)',
  textShadow: '0 1px 4px rgba(0,0,0,0.9)',
  ...(i >= 2 && { borderLeft: '1px solid rgba(255, 215, 0, 0.14)' }),
});

const bodyCell = (i) => ({
  width: COL[i].w,
  textAlign: COL[i].align,
  py: 0.8,
  verticalAlign: 'middle',
  borderBottom: '1px solid rgba(247, 231, 206, 0.08)',
  ...(i >= 2 && { borderLeft: '1px solid rgba(255, 215, 0, 0.08)' }),
});

const COL_HEADERS = ['#', 'Prénom', 'Appels entrants', 'AHT Entrant', 'Appels sortants', 'AHT Sortant'];

// ============================================================================
// === COMPOSANT ===
// ============================================================================
export default function AgentTable({ employees = [], isLoading = false, isConnected = false, lastUpdate = null }) {
  // 🛠️ Hook remonté AVANT les returns conditionnels (rules of hooks)
  const sortedEmployees = useMemo(
    () => [...employees].sort((a, b) => (b.inbound || 0) + (b.outbound || 0) - ((a.inbound || 0) + (a.outbound || 0))),
    [employees]
  );

  const titleSx = {
    fontFamily: '"Cinzel Decorative", serif',
    color: '#FFD700',
    textShadow: '0 0 12px rgba(255, 215, 0, 0.5), 0 1px 4px rgba(0,0,0,0.9)',
    fontSize: '1.55rem',
    fontWeight: 900,
    letterSpacing: '0.06em',
  };

  const connDot = (
    <Tooltip title={isConnected ? 'Connecté au flux de données' : 'Déconnecté'}>
      <Box sx={{
        width: 11, height: 11, borderRadius: '50%',
        bgcolor: isConnected ? '#37b36a' : '#F7E7CE',
        animation: isConnected ? 'pulse-glow-connected 2s infinite' : 'none',
        boxShadow: isConnected ? '0 0 12px rgba(55, 179, 106, 0.8)' : '0 0 12px rgba(247, 231, 206, 0.6)',
        border: '2px solid rgba(255, 255, 255, 0.3)',
      }} />
    </Tooltip>
  );

  if (isLoading) {
    return (
      <Card sx={frostedGlassSx}>
        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
          <Typography variant="overline" sx={{ ...titleSx, display: 'block', mb: 2 }}>🦉 Experts à l'œuvre</Typography>
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Chip label="🥂 Préparation du réveillon..." size="small" sx={{
              mb: 2, background: 'rgba(255, 215, 0, 0.12)', color: '#FFD700',
              fontFamily: '"Rajdhani", sans-serif', fontWeight: 700, letterSpacing: '1px',
              animation: 'pulse-festive 2s infinite alternate', border: '1px solid rgba(255, 215, 0, 0.4)',
            }} />
            <Skeleton variant="rectangular" width="100%" height={300} sx={{ backgroundColor: 'rgba(5, 7, 13, 0.4)', borderRadius: '12px' }} />
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (!employees || employees.length === 0) {
    return (
      <Card sx={frostedGlassSx}>
        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="overline" sx={titleSx}>🦉 Experts à l'œuvre</Typography>
            {connDot}
          </Box>
          <Box sx={{ py: 5, textAlign: 'center' }}>
            <Typography sx={{ color: '#ffffff', fontStyle: 'italic', textShadow: '0 0 10px rgba(0,0,0,0.9)', fontFamily: '"Inter", sans-serif', fontSize: '1.05rem', opacity: 0.9 }}>
              Aucun expert détecté pour le moment... Le champagne attend sagement au frais ! 🥂
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  const getMedalEmoji = (rank) => (rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : '✨');

  const ahtChipSx = (val, sec) => {
    const critical = getDurationColor(sec) === 'error';
    const warning = getDurationColor(sec) === 'warning';
    return {
      fontWeight: 700, minWidth: 78, fontFamily: '"Orbitron", sans-serif', fontSize: '0.82rem',
      display: 'inline-flex', justifyContent: 'center',
      ...(critical
        ? { backgroundColor: 'rgba(220, 20, 60, 0.12)', color: '#ff6b6b', border: '1px solid rgba(220, 20, 60, 0.6)', animation: 'pulse-critical-alert 1.5s infinite alternate', boxShadow: '0 0 12px rgba(220, 20, 60, 0.45)' }
        : warning
        ? { backgroundColor: 'rgba(230, 180, 34, 0.1)', color: '#E6B422', border: '1px solid rgba(230, 180, 34, 0.6)', boxShadow: '0 0 8px rgba(230, 180, 34, 0.35)' }
        : { backgroundColor: 'rgba(55, 179, 106, 0.1)', color: '#37b36a', border: '1px solid rgba(55, 179, 106, 0.5)', boxShadow: '0 0 8px rgba(55, 179, 106, 0.25)' }),
    };
  };

  return (
    <Card sx={frostedGlassSx}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
          <Typography variant="overline" sx={titleSx}>🦉 Experts à l'œuvre</Typography>
          <Box display="flex" alignItems="center" gap={1.5}>
            {connDot}
            {lastUpdate && (
              <Typography sx={{ color: '#F7E7CE', fontStyle: 'italic', fontFamily: '"Rajdhani", sans-serif', fontWeight: 600, fontSize: '0.9rem', letterSpacing: '0.5px', textShadow: '0 0 8px rgba(247, 231, 206, 0.5), 0 1px 4px rgba(0,0,0,0.9)' }}>
                {`MàJ : ${lastUpdate.toLocaleTimeString()}`}
              </Typography>
            )}
          </Box>
        </Box>

        {/* Voile interne : détache le tableau du hibou */}
        <Box sx={{ background: 'rgba(5, 7, 13, 0.55)', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(255, 215, 0, 0.18)' }}>
          <TableContainer component={Box} sx={{ overflow: 'visible' }}>
            <Table size="small" sx={{ tableLayout: 'fixed', width: '100%', borderCollapse: 'separate', borderSpacing: 0 }}>
              <TableHead>
                <TableRow>
                  {COL_HEADERS.map((label, i) => (
                    <TableCell key={i} scope="col" sx={headerCell(i)}>{label}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {sortedEmployees.map((emp, index) => {
                  const medal = getMedalEmoji(index);
                  const inboundSec = mmssToSeconds(emp.avgInboundAHT);
                  const outboundSec = mmssToSeconds(emp.avgOutboundAHT);
                  const avatarSrc = getAvatarSrc(emp.name);
                  const firstName = getFirstName(emp.name);

                  return (
                    <TableRow
                      key={emp.id || `emp-${index}`}
                      hover
                      sx={{
                        backgroundColor: index % 2 === 1 ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                        '&:hover': { backgroundColor: 'rgba(255, 215, 0, 0.12)' },
                        transition: 'background-color 0.25s ease',
                      }}
                    >
                      {/* # */}
                      <TableCell sx={bodyCell(0)}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.6 }}>
                          <span style={{ fontSize: '18px', filter: 'drop-shadow(0 0 6px rgba(255, 215, 0, 0.6))', animation: 'medal-glow-newyear 2.5s infinite alternate' }}>{medal}</span>
                          <Typography sx={{ color: '#ffffff', fontWeight: 700, fontFamily: '"Orbitron", sans-serif', fontSize: '0.9rem', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>{index + 1}</Typography>
                        </Box>
                      </TableCell>

                      {/* Prénom — ✅ CENTRÉ VERTICALEMENT ET HORIZONTALEMENT */}
                      <TableCell sx={bodyCell(1)}>
                        <Box
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          sx={{
                            height: '100%',
                            minHeight: 48,
                          }}
                        >
                          <Avatar
                            src={avatarSrc}
                            alt={emp.name || 'Agent'}
                            sx={{
                              width: 36, height: 36, mr: 1.2,
                              border: '2px solid rgba(255, 215, 0, 0.55)',
                              boxShadow: '0 3px 8px rgba(0, 0, 0, 0.6)',
                              transition: 'all 0.3s', objectFit: 'cover',
                              '&:hover': { transform: 'scale(1.1)', boxShadow: '0 0 15px rgba(255, 215, 0, 0.6), 0 0 25px rgba(247, 231, 206, 0.4)', borderColor: '#FFD700' },
                              bgcolor: !avatarSrc ? 'rgba(255, 215, 0, 0.12)' : 'transparent',
                              color: !avatarSrc ? '#FFD700' : 'inherit',
                              fontWeight: 700, fontSize: '0.85rem',
                            }}
                          >
                            {!avatarSrc && getInitials(emp.name)}
                          </Avatar>
                          <Typography sx={{ color: '#ffffff', fontWeight: 700, fontFamily: '"Rajdhani", sans-serif', fontSize: '1.05rem', letterSpacing: '0.5px', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                            {firstName}
                          </Typography>
                        </Box>
                      </TableCell>

                      {/* Appels entrants */}
                      <TableCell sx={bodyCell(2)}>
                        <Typography sx={{ color: '#ffffff', fontWeight: 800, fontFamily: '"Orbitron", sans-serif', fontSize: '1.1rem', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                          {emp.inbound != null ? emp.inbound : '-'}
                        </Typography>
                      </TableCell>

                      {/* AHT Entrant */}
                      <TableCell sx={bodyCell(3)}>
                        {emp.avgInboundAHT
                          ? <Chip label={emp.avgInboundAHT} size="small" sx={ahtChipSx(emp.avgInboundAHT, inboundSec)} />
                          : <Typography sx={{ color: 'rgba(255,255,255,0.4)' }}>-</Typography>}
                      </TableCell>

                      {/* Appels sortants */}
                      <TableCell sx={bodyCell(4)}>
                        <Typography sx={{ color: '#ffffff', fontWeight: 800, fontFamily: '"Orbitron", sans-serif', fontSize: '1.1rem', textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
                          {emp.outbound != null ? emp.outbound : '-'}
                        </Typography>
                      </TableCell>

                      {/* AHT Sortant */}
                      <TableCell sx={bodyCell(5)}>
                        {emp.avgOutboundAHT
                          ? <Chip label={emp.avgOutboundAHT} size="small" sx={ahtChipSx(emp.avgOutboundAHT, outboundSec)} />
                          : <Typography sx={{ color: 'rgba(255,255,255,0.4)' }}>-</Typography>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </CardContent>
      <style>{`
        @keyframes medal-glow-newyear { 0% { filter: drop-shadow(0 0 4px rgba(255, 215, 0, 0.4)); } 100% { filter: drop-shadow(0 0 12px rgba(255, 215, 0, 0.9)) drop-shadow(0 0 18px rgba(230, 180, 34, 0.5)); } }
        @keyframes pulse-glow-connected { 0%, 100% { box-shadow: 0 0 0 0 rgba(55, 179, 106, 0.5); } 50% { box-shadow: 0 0 0 8px rgba(55, 179, 106, 0); } }
        @keyframes pulse-festive { 0% { transform: scale(1); box-shadow: 0 0 10px rgba(255, 215, 0, 0.2); } 100% { transform: scale(1.03); box-shadow: 0 0 22px rgba(255, 215, 0, 0.45); } }
        @keyframes pulse-critical-alert { 0% { transform: scale(1); box-shadow: 0 0 8px rgba(220, 20, 60, 0.4); opacity: 1; } 100% { transform: scale(1.05); box-shadow: 0 0 18px rgba(220, 20, 60, 0.75); opacity: 0.85; } }
      `}</style>
    </Card>
  );
}