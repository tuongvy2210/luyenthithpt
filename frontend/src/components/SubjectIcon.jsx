import { Sigma, Languages, Atom, FlaskConical, Dna, BookOpen, Landmark, Globe, Scale, BookMarked } from 'lucide-react'
import { subjectGradient } from '../utils/subjectVisuals'

const ICONS = {
  TOAN: Sigma, ANH: Languages, LY: Atom, HOA: FlaskConical, SINH: Dna,
  VAN: BookOpen, SU: Landmark, DIA: Globe, GDCD: Scale,
}

/** Khung gradient bo goc + icon lucide; kich thuoc/bo goc dieu chinh bang CSS (.subject-art) */
export default function SubjectIcon({ code, className = '' }) {
  const Icon = ICONS[code] || BookMarked
  return (
    <span className={`subject-art ${className}`} style={{ background: subjectGradient(code) }}>
      <Icon color="#fff" strokeWidth={2} aria-hidden="true" />
    </span>
  )
}
