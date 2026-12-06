// ============================================================================
//  zoWos Vinyl Portrait Player: settings
//  This is the ONLY file you need to touch to swap your portrait or your music.
// ============================================================================

// Files in the `public/` folder are served from the site root.
// BASE_URL keeps the paths correct even if the site is deployed in a sub-folder.
const BASE = import.meta.env.BASE_URL

// ---- YOUR PORTRAIT --------------------------------------------------------
// Keep the existing portfolio filenames; change these paths when replacing assets.
export const PORTRAIT_SRC = `${BASE}images/zowos-portrait.jpg.jpg`
export const PLACEHOLDER_SRC = `${BASE}images/portrait-placeholder.svg`
export const PORTRAIT_ALT = 'Portrait of Zeus Angelo Gavira'

// Which part of your photo stays visible inside the circular record.
// The second number picks which vertical slice of your photo shows inside the circle.
// A HIGHER number shows lower parts of the photo, which moves a face UP inside the record,
// clear of the centre label. A lower number moves the face down toward the label.
// "50% 70%" suits most portraits; nudge it up or down (0% to 100%) to taste.
export const DISC_FOCUS = '50% 70%'

// ---- YOUR MUSIC -----------------------------------------------------------
// Existing soundtrack is M4A with a doubled extension. It never autoplays.
export const AUDIO_SRC = `${BASE}audio/zowos-track-fixed.m4a`
export const LOOP_AUDIO = true

// ---- FEEL -----------------------------------------------------------------
export const SPIN_DEG_PER_SEC = 30 // record speed while playing (33⅓ rpm would be 200)
