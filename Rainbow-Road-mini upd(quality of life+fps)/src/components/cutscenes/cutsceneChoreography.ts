import { SkinId } from '../../game/types';

export interface SkinCutsceneProfile {
  codeName: string;
  vfxStyle:
    | 'prism'
    | 'sakura'
    | 'solar'
    | 'aurora'
    | 'chronos'
    | 'magnetar'
    | 'zenith'
    | 'omega'
    | 'celestial';
  bannerAngle: number;
  slashColors: [string, string, string];
  impactBg: string;
  climaxBg: string;
  auraGlow: string;
  accentWord: string;
}

export const SKIN_CUTSCENE_PROFILES: Record<SkinId, SkinCutsceneProfile> = {
  prism: {
    codeName: 'UNIT-01 // PRISMATIC CORE',
    vfxStyle: 'prism',
    bannerAngle: -3,
    slashColors: ['#22d3ee', '#facc15', '#ec4899'],
    impactBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #22d3eecc 45%, #090b1d 92%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #22d3ee33 0%, #ec489922 55%, transparent 82%)',
    auraGlow: '#22d3ee',
    accentWord: 'PHOTON REFRACTION',
  },
  sakura: {
    codeName: 'UNIT-02 // HANAMI TEMPEST',
    vfxStyle: 'sakura',
    bannerAngle: -2,
    slashColors: ['#f472b6', '#fbcfe8', '#fde047'],
    impactBg: 'radial-gradient(circle at 50% 50%, #fff1f2 0%, #f472b6cc 48%, #310820 92%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #f472b638 0%, #fde04724 52%, transparent 82%)',
    auraGlow: '#f472b6',
    accentWord: 'PETAL AEGIS',
  },
  solar: {
    codeName: 'UNIT-03 // HELIOS CORE',
    vfxStyle: 'solar',
    bannerAngle: 2,
    slashColors: ['#facc15', '#f97316', '#ef4444'],
    impactBg: 'radial-gradient(circle at 50% 50%, #fefce8 0%, #f97316dd 48%, #2a0904 94%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #facc1544 0%, #ef44442b 54%, transparent 84%)',
    auraGlow: '#f97316',
    accentWord: 'CORONA ERUPTION',
  },
  aurora: {
    codeName: 'UNIT-04 // BOREALIS WAVE',
    vfxStyle: 'aurora',
    bannerAngle: -2.5,
    slashColors: ['#34d399', '#38bdf8', '#a855f7'],
    impactBg: 'radial-gradient(circle at 50% 50%, #ecfdf5 0%, #34d399cc 48%, #041d29 94%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #34d39938 0%, #a855f730 56%, transparent 84%)',
    auraGlow: '#34d399',
    accentWord: 'POLAR MAGNETOSPHERE',
  },
  chronos: {
    codeName: 'UNIT-05 // HYPER REFLEX',
    vfxStyle: 'chronos',
    bannerAngle: 0,
    slashColors: ['#00f0ff', '#a855f7', '#ffffff'],
    impactBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #00f0ffcc 42%, #07031c 92%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #00f0ff33 0%, #a855f72e 55%, transparent 84%)',
    auraGlow: '#00f0ff',
    accentWord: 'ZERO-HIT AUTOPILOT',
  },
  magnetar: {
    codeName: 'UNIT-06 // PULSAR FLUX',
    vfxStyle: 'magnetar',
    bannerAngle: 2.5,
    slashColors: ['#e879f9', '#38bdf8', '#f0abfc'],
    impactBg: 'radial-gradient(circle at 50% 50%, #fdf4ff 0%, #e879f9cc 46%, #130428 92%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #e879f93d 0%, #38bdf82e 56%, transparent 85%)',
    auraGlow: '#e879f9',
    accentWord: 'QUANTUM POLARITY',
  },
  zenith: {
    codeName: 'UNIT-07 // MACH OVERDRIVE',
    vfxStyle: 'zenith',
    bannerAngle: -4,
    slashColors: ['#38bdf8', '#fde047', '#ffffff'],
    impactBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #38bdf8dd 46%, #051329 92%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #38bdf842 0%, #fde04728 54%, transparent 84%)',
    auraGlow: '#38bdf8',
    accentWord: 'HYPERSONIC BREAK',
  },
  omega: {
    codeName: 'UNIT-08 // EVENT HORIZON',
    vfxStyle: 'omega',
    bannerAngle: 3,
    slashColors: ['#f43f5e', '#8b5cf6', '#04040e'],
    impactBg: 'radial-gradient(circle at 50% 50%, #fff1f2 0%, #f43f5ecc 42%, #020206 88%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #f43f5e42 0%, #8b5cf636 52%, transparent 84%)',
    auraGlow: '#f43f5e',
    accentWord: 'SINGULARITY RIFT',
  },
  celestial: {
    codeName: 'UNIT-09 // SERAPH CROWN',
    vfxStyle: 'celestial',
    bannerAngle: 0,
    slashColors: ['#fef08a', '#38bdf8', '#ffffff'],
    impactBg: 'radial-gradient(circle at 50% 50%, #ffffff 0%, #fef08add 48%, #0d1b38 94%)',
    climaxBg: 'radial-gradient(circle at 50% 50%, #fef08a48 0%, #38bdf833 58%, transparent 86%)',
    auraGlow: '#fef08a',
    accentWord: 'DIVINE ASCENSION',
  },
};
