import type { Game } from '../engine/Game';

/** Referencia global a la instancia activa del juego (para botones de la interfaz) */
export const gameRef: { current: Game | null } = { current: null };
