// Tipos de diana y rondas / formatos para el selector de competiciones.
// Las geometrías están normalizadas al radio de la diana completa (anillo 1 = 1,0).

export type FaceId =
  | 'full10'
  | 'reduced5'
  | 'reduced6'
  | 'triple_vertical'
  | 'triple_triangular'

export const FACE_LABELS: Record<FaceId, string> = {
  full10: 'Diana completa (X, 10 a 1)',
  reduced5: 'Diana reducida de 6 anillos (10 a 5)',
  reduced6: 'Diana reducida (10 a 6)',
  triple_vertical: 'Triple vertical (10 a 6)',
  triple_triangular: 'Triple triangular (10 a 6)',
}

export interface RoundOption {
  value: string
  label: string
  face: FaceId
  distance?: number
  // Compuesto: solo el 10 interior (X) puntúa 10; la parte exterior del 10 puntúa 9
  compound?: boolean
}

// Clave = modalidad (aire_libre, sala, campo, 3d)
export const ROUND_OPTIONS: Record<string, RoundOption[]> = {
  aire_libre: [
    { value: 'al_70_122', label: '70 m · 122 cm (Ronda Olímpica / 720)', face: 'full10', distance: 70 },
    { value: 'al_60_122', label: '60 m · 122 cm (720)', face: 'full10', distance: 60 },
    { value: 'al_50_80', label: '50 m · 80 cm completa', face: 'full10', distance: 50 },
    { value: 'al_50_80_6', label: '50 m · 80 cm 6 anillos (compuesto)', face: 'reduced5', distance: 50, compound: true },
    { value: 'al_40_122', label: '40 m · 122 cm', face: 'full10', distance: 40 },
    { value: 'al_30_80', label: '30 m · 80 cm completa', face: 'full10', distance: 30 },
    { value: 'al_22_122', label: '22 m · 122 cm', face: 'full10', distance: 22 },
    { value: 'al_18_122', label: '18 m · 122 cm', face: 'full10', distance: 18 },
    { value: 'al_1440', label: '1440 · 4 distancias (FITA)', face: 'full10' },
  ],
  sala: [
    { value: 's_18_40', label: '18 m · 40 cm simple', face: 'full10', distance: 18 },
    { value: 's_18_40_tv', label: '18 m · 40 cm triple vertical', face: 'triple_vertical', distance: 18 },
    { value: 's_18_40_tv_c', label: '18 m · 40 cm triple vertical (compuesto, 10 reducido)', face: 'triple_vertical', distance: 18, compound: true },
    { value: 's_18_40_tt', label: '18 m · 40 cm triple triangular', face: 'triple_triangular', distance: 18 },
    { value: 's_18_40_red', label: '18 m · 40 cm reducida (10 a 6)', face: 'reduced6', distance: 18 },
    { value: 's_18_60', label: '18 m · 60 cm (iniciación)', face: 'full10', distance: 18 },
    { value: 's_18_122', label: '18 m · 122 cm', face: 'full10', distance: 18 },
    { value: 's_25_60', label: '25 m · 60 cm', face: 'full10', distance: 25 },
  ],
  campo: [
    { value: 'c_marcada', label: 'Ronda de campo · distancias marcadas', face: 'full10' },
    { value: 'c_desconocida', label: 'Ronda de campo · distancias desconocidas', face: 'full10' },
    { value: 'c_caza', label: 'Ronda de caza', face: 'full10' },
  ],
  '3d': [
    { value: 'd_recorrido', label: '3D · recorrido estándar', face: 'full10' },
  ],
}
