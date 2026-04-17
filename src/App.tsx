import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MapPin, 
  Clock, 
  Globe, 
  ChevronRight, 
  RefreshCw, 
  Languages, 
  Quote, 
  Sparkles,
  Camera
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/src/lib/utils';
import { WorldMap } from '@/src/components/WorldMap';
import { getCulturalSaying, type CulturalSaying } from '@/src/services/gemini';
import { saveCheckInToNotion } from '@/src/services/notion';

interface CheckInData {
  timestamp: Date;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
}

export default function App() {
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [checkInData, setCheckInData] = useState<CheckInData | null>(null);
  const [culturalSaying, setCulturalSaying] = useState<CulturalSaying | null>(null);
  const [isLoadingSaying, setIsLoadingSaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckIn = async () => {
    setIsCheckingIn(true);
    setError(null);
    
    try {
      // 1. Get Location
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        });
      });

      const newCheckInData: CheckInData = {
        timestamp: new Date(),
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }
      };
      
      setCheckInData(newCheckInData);
      
      // 2. Find 9AM Timezone
      setIsLoadingSaying(true);
      const utcHour = new Date().getUTCHours();
      let offset = 9 - utcHour;
      
      // Normalize offset to -12 to +14 range
      if (offset < -12) offset += 24;
      if (offset > 14) offset -= 24;

      const saying = await getCulturalSaying(offset);
      setCulturalSaying(saying);

      try {
        await saveCheckInToNotion({
          checkInData: newCheckInData,
          culturalSaying: saying,
          userLanguage: navigator.language,
          userName: 'Guest User',
        });
      } catch (saveError) {
        console.error('Failed to save check-in to Notion:', saveError);
      }
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to check in. Please check location permissions.");
    } finally {
      setIsCheckingIn(false);
      setIsLoadingSaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-orange-500/30 overflow-hidden relative">
      {/* Atmospheric Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/10 blur-[120px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 blur-[150px] rounded-full" />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-purple-600/5 blur-[100px] rounded-full" />
      </div>

      <main className="relative z-10 max-w-2xl mx-auto px-6 py-12 md:py-24 flex flex-col min-h-screen">
        {/* Header */}
        <header className="mb-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 mb-4"
          >
            <div className="w-10 h-10 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-zinc-400">Global 9AM Protocol</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-6xl font-serif font-medium tracking-tight leading-tight"
          >
            Where the sun <br />
            <span className="italic text-orange-400">is just rising.</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-6 text-zinc-400 text-lg max-w-md leading-relaxed"
          >
            Check in to sync with the world. Discover wisdom from cultures currently starting their day at 9:00 AM.
          </motion.p>
        </header>

        {/* Action Area */}
        <div className="flex-grow">
          <AnimatePresence mode="wait">
            {!checkInData ? (
              <motion.div
                key="initial"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <button
                  onClick={handleCheckIn}
                  disabled={isCheckingIn}
                  className={cn(
                    "group relative w-48 h-48 rounded-full flex flex-col items-center justify-center transition-all duration-500",
                    "bg-zinc-900 border border-zinc-800 hover:border-orange-500/50 shadow-2xl",
                    isCheckingIn && "scale-95 opacity-80"
                  )}
                >
                  <div className="absolute inset-0 rounded-full bg-orange-500/5 scale-0 group-hover:scale-100 transition-transform duration-500" />
                  {isCheckingIn ? (
                    <RefreshCw className="w-10 h-10 text-orange-400 animate-spin" />
                  ) : (
                    <MapPin className="w-10 h-10 text-orange-400 group-hover:scale-110 transition-transform" />
                  )}
                  <span className="mt-4 font-mono text-sm uppercase tracking-widest">
                    {isCheckingIn ? "Locating..." : "Check In"}
                  </span>
                </button>
                {error && (
                  <motion.p 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-6 text-red-400 text-sm font-mono text-center max-w-xs"
                  >
                    {error}
                  </motion.p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                {/* Check-in Details Card */}
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-3xl p-8 shadow-2xl">
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-1">Your Check-In</h3>
                      <p className="text-xl font-serif">{format(checkInData.timestamp, 'eeee, MMMM do')}</p>
                    </div>
                    <div className="text-right">
                      <h3 className="text-xs font-mono uppercase tracking-widest text-zinc-500 mb-1">Local Time</h3>
                      <p className="text-xl font-mono">{format(checkInData.timestamp, 'HH:mm:ss')}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 p-4 bg-zinc-950/50 rounded-2xl border border-zinc-800/50">
                    <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                      <Globe className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500 font-mono">Coordinates</p>
                      <p className="text-sm font-mono">
                        {checkInData.location.latitude.toFixed(4)}°N, {checkInData.location.longitude.toFixed(4)}°E
                      </p>
                    </div>
                  </div>
                </div>

                {/* World Map Section */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="bg-zinc-900/50 backdrop-blur-xl border border-zinc-800 rounded-3xl p-6 shadow-2xl overflow-hidden"
                >
                  <div className="flex items-center gap-2 mb-4 px-2">
                    <Globe className="w-4 h-4 text-zinc-500" />
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Global Synchronization</span>
                  </div>
                  {culturalSaying && (
                    <WorldMap 
                      targetLat={culturalSaying.lat} 
                      targetLng={culturalSaying.lng} 
                      className="w-full"
                    />
                  )}
                </motion.div>

                {/* Cultural Insight Card */}
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="relative overflow-hidden bg-gradient-to-br from-orange-500/10 to-transparent border border-orange-500/20 rounded-3xl p-8 shadow-2xl"
                >
                  <div className="absolute top-0 right-0 p-6 opacity-10">
                    <Languages className="w-24 h-24" />
                  </div>

                  {isLoadingSaying ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-4">
                      <RefreshCw className="w-8 h-8 text-orange-400 animate-spin" />
                      <p className="text-sm font-mono text-zinc-400">Consulting the morning sun...</p>
                    </div>
                  ) : culturalSaying ? (
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-6">
                        <Sparkles className="w-4 h-4 text-orange-400" />
                        <span className="text-xs font-mono uppercase tracking-widest text-orange-400">Morning Wisdom</span>
                      </div>

                      <div className="mb-8">
                        <Quote className="w-8 h-8 text-orange-500/30 mb-4" />
                        <h2 className="text-3xl md:text-4xl font-serif italic mb-4 leading-tight">
                          "{culturalSaying.saying}"
                        </h2>
                        <p className="text-xl text-zinc-300 font-sans font-light">
                          {culturalSaying.translation}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-6 pt-6 border-t border-zinc-800">
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Origin</p>
                          <p className="text-sm font-medium">{culturalSaying.city}, {culturalSaying.country}</p>
                        </div>
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Language</p>
                          <p className="text-sm font-medium">{culturalSaying.language}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Context</p>
                          <p className="text-sm text-zinc-400 leading-relaxed">{culturalSaying.context}</p>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </motion.div>

                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.6 }}
                  onClick={() => {
                    setCheckInData(null);
                    setCulturalSaying(null);
                  }}
                  className="flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors text-sm font-mono uppercase tracking-widest mx-auto"
                >
                  <RefreshCw className="w-4 h-4" />
                  New Check-In
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <footer className="mt-24 pt-12 border-t border-zinc-900 flex flex-col items-center gap-8">
          <p className="text-[10px] text-zinc-700 font-mono uppercase tracking-[0.3em] pb-12 text-center">
            © 2026 Global 9AM Protocol • Synchronized Wisdom
          </p>
        </footer>
      </main>
    </div>
  );
}
