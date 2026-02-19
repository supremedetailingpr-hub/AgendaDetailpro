
import React, { useState, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface BotonDictadoProps {
  onTranscript: (text: string) => void;
  className?: string;
}

const BotonDictado = ({ onTranscript, className }: BotonDictadoProps) => {
  const [isListening, setIsListening] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    // Inicializar la API de reconocimiento de voz
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.lang = 'es-ES'; // Configurado para español
      rec.continuous = false;
      rec.interimResults = false;

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        onTranscript(transcript);
        setIsListening(false);
      };

      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);

      setRecognition(rec);
    }
  }, [onTranscript]);

  const toggleListen = () => {
    if (isListening) {
      recognition?.stop();
    } else {
      try {
        recognition?.start();
        setIsListening(true);
      } catch (e) {
        console.error("Speech recognition error:", e);
      }
    }
  };

  if (!recognition) return null;

  return (
    <button
      type="button"
      onClick={toggleListen}
      className={`${className} p-3 rounded-full transition-all ${
        isListening ? 'bg-red-500 animate-pulse text-white' : 'bg-slate-200 text-slate-500 hover:bg-slate-300'
      } shadow-lg hover:opacity-90 flex items-center justify-center`}
      title={isListening ? "Detener dictado" : "Iniciar dictado por voz"}
    >
      {isListening ? <MicOff size={20} /> : <Mic size={20} />}
    </button>
  );
};

export default BotonDictado;
