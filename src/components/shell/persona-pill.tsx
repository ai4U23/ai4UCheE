// Persona lens pill (Learn/Plant role=tab) — extracted from AppShell so the shell stays
// under the <200 LOC law while gaining the phone tools-disclosure wiring.
import React from 'react';
import { motion } from 'motion/react';
import { FRAMER_LAYOUT_SPRING } from '../../lib/framer-motion-tokens';
import type { PersonaMode } from '../../context/persona-theme-context';

interface PersonaPillProps {
  mode: PersonaMode;
  label: string;
  active: boolean;
  onToggle: (mode: PersonaMode) => void;
}

export const PersonaPill: React.FC<PersonaPillProps> = ({ mode, label, active, onToggle }) => (
  <button
    type="button"
    role="tab"
    aria-selected={active}
    data-testid={`persona-${mode}`}
    className={`persona-btn ${active ? 'active' : ''}`}
    onClick={() => onToggle(mode)}
  >
    {active && <motion.span layoutId="active-persona-pill" className="motion-pill framer-pill-glow" transition={FRAMER_LAYOUT_SPRING} />}
    <span>{label}</span>
  </button>
);
