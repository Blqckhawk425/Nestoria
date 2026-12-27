export interface StylePreset { name: string; reactionHold: number; pause: number; sting: boolean; mood: 'comedy' | 'tension' | 'emotional' | 'corporate'; grade: [number, number, number, number]; prompt: string }
export const presets: Record<string, StylePreset> = {
  classic_nollywood: { name: 'Classic Nollywood Comedy', reactionHold: 1.35, pause: 0.55, sting: true, mood: 'comedy', grade: [255, 170, 60, 0.1], prompt: 'Classic Nigerian Nollywood comedy: expressive acting, exaggerated reactions, suspenseful pauses, natural Nigerian environment, realistic lighting' },
  sitcom: { name: 'Nigerian Sitcom', reactionHold: 1, pause: 0.35, sting: false, mood: 'comedy', grade: [255, 220, 150, 0.06], prompt: 'Nigerian TV sitcom, bright even lighting, quick comic timing' },
  business_drama: { name: 'Business Drama', reactionHold: 1.1, pause: 0.45, sting: true, mood: 'tension', grade: [40, 90, 170, 0.12], prompt: 'Nigerian corporate drama, tense, controlled performances, cool contrast' },
  emotional_drama: { name: 'Emotional Drama', reactionHold: 1.4, pause: 0.7, sting: false, mood: 'emotional', grade: [120, 70, 140, 0.12], prompt: 'Emotional Nigerian family drama, intimate close-ups, soft light' },
  modern_comedy: { name: 'Modern Cinematic Comedy', reactionHold: 0.9, pause: 0.3, sting: true, mood: 'comedy', grade: [20, 130, 140, 0.1], prompt: 'Modern cinematic Nigerian comedy, shallow depth of field, teal and warm skin tones' },
  documentary: { name: 'Documentary', reactionHold: 1, pause: 0.5, sting: false, mood: 'emotional', grade: [120, 120, 120, 0.06], prompt: 'Observational Nigerian documentary, natural light, handheld' },
  corporate_ad: { name: 'Corporate Advertisement', reactionHold: 0.8, pause: 0.25, sting: false, mood: 'corporate', grade: [60, 90, 220, 0.07], prompt: 'Polished Nigerian corporate commercial, clean bright lighting' },
};
export const preset = (k: string) => presets[k] ?? presets.classic_nollywood;
