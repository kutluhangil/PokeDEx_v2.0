import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { adaptiveSynth } from "@/lib/adaptiveSynth";

const AudioToggle = () => {
  const [on, setOn] = useState(() => adaptiveSynth.isPlaying());
  const [moodLabel, setMoodLabel] = useState(() => adaptiveSynth.getMoodLabel());

  useEffect(() => {
    return adaptiveSynth.subscribe(() => {
      setOn(adaptiveSynth.isPlaying());
      setMoodLabel(adaptiveSynth.getMoodLabel());
    });
  }, []);

  const toggle = async () => {
    if (adaptiveSynth.isPlaying()) {
      adaptiveSynth.stop();
    } else {
      await adaptiveSynth.start();
    }
  };

  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1.5 }}
      onClick={toggle}
      aria-label={on ? "Mute chiptune" : "Play chiptune"}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-3 py-3 rounded-full bg-card/80 backdrop-blur-md border border-border/60 hover:border-primary/60 transition-colors group glow-red"
    >
      <span className="relative flex items-center justify-center w-6 h-6">
        {on ? (
          <Volume2 className="w-5 h-5 text-primary" />
        ) : (
          <VolumeX className="w-5 h-5 text-muted-foreground group-hover:text-foreground" />
        )}
        {on && (
          <span className="absolute inset-0 rounded-full border-2 border-primary animate-ping" />
        )}
      </span>
      <span className="font-pixel text-[8px] tracking-widest pr-1 hidden sm:inline">
        {on ? `SYNTH · ${moodLabel}` : "CHIPTUNE"}
      </span>
    </motion.button>
  );
};

export default AudioToggle;
