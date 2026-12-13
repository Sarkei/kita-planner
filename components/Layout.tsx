/**
 * Kita-Planer: Seitenaufbau.
 *
 * Nutzt das **gemeinsame Gerüst** (`AppShell` + `geruest.css` aus dem
 * Design-System) statt eines eigenen Kopfes. Damit sieht die App aus wie die
 * anderen: Portfolio-Kopfzeile, zwei Grautöne, Akzentfarbe aus der Palette.
 *
 * Vorher stand hier ein eigener Aufbau mit fester Orange-Farbe (85
 * `orange-*`-Klassen) — das war die alte Designsprache und passte nicht mehr zu
 * den übrigen Apps.
 *
 * Farben kommen ausschließlich aus `design/farben.css`, das der Kit-Generator
 * aus `kit/paletten.json` schreibt (Kita: Himmelblau #6fb3d4). Das Thema
 * (hell/dunkel) verwaltet `AppShell` selbst über `useTheme`.
 */

import React from 'react';
import { Library, Palette, Sparkles } from 'lucide-react';
import { AppShell } from '../design/AppShell';

/** Die Navigationspunkte der App. */
const PUNKTE = [
  { id: 'generator', label: 'Generator', icon: <Sparkles size={20} /> },
  { id: 'bibliothek', label: 'Bibliothek', icon: <Library size={20} /> },
  { id: 'malvorlagen', label: 'Malvorlagen', kurz: 'Malvorlagen', icon: <Palette size={20} /> },
];

interface LayoutProps {
  children: React.ReactNode;
  /** Aktiver Navigationspunkt (generator / bibliothek / malvorlagen). */
  aktiv: string;
  onNavigate: (id: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, aktiv, onNavigate }) => (
  <AppShell
    name="Kita-Planer"
    unterzeile="Angebote · Vorlagen"
    icon="/icon-192.png"
    punkte={PUNKTE}
    aktiv={aktiv}
    onNavigate={onNavigate}
    fussRechts={<span>Kita</span>}
  >
    {children}
  </AppShell>
);

export default Layout;
