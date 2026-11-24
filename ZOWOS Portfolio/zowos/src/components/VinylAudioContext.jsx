import { createContext, useContext } from 'react'
import { AUDIO_SRC, LOOP_AUDIO } from './vinylConfig.js'
import { useVinylAudio } from './useVinylAudio.js'

const VinylAudioContext = createContext(null)

export function VinylAudioProvider({ children }) {
  const audio = useVinylAudio(AUDIO_SRC, { loop: LOOP_AUDIO })

  return (
    <VinylAudioContext.Provider value={audio}>
      {children}
    </VinylAudioContext.Provider>
  )
}

export function useSharedVinylAudio() {
  const audio = useContext(VinylAudioContext)
  if (!audio) throw new Error('useSharedVinylAudio must be used inside VinylAudioProvider')
  return audio
}
