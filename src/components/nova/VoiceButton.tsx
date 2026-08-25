'use client';
/**
 * Phase 7 — Voice Input (decoupled)
 * Uses Web Speech API if available; gracefully degrades.
 * Does not couple to Nova intelligence — just emits transcript to parent.
 */
import { useState, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function VoiceButton({ onTranscript, listening, setListening }: { onTranscript: (text: string) => void; listening: boolean; setListening: (v: boolean) => void }) {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));
  }, []);
  const toggle = () => {
    if (!supported) return;
    const Rec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new Rec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      onTranscript(text);
    };
    rec.onerror = () => setListening(false);
    if (!listening) rec.start(); else rec.stop();
  };
  if (!supported) return <span className="text-[10px] text-brand-charcoal-400">Voice not supported in this browser</span>;
  return (
    <Button variant={listening ? 'primary' : 'outline'} size="sm" onClick={toggle} leftIcon={listening ? <MicOff className="w-4 h-4"/> : <Mic className="w-4 h-4"/>}>
      {listening ? 'Listening…' : 'Voice input'}
    </Button>
  );
}
