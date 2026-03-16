import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Zap, ArrowLeft, History, MapPin, Sparkles, Video, Eye, ShieldAlert, Search, Loader2 } from 'lucide-react';
import { Wormhole } from './components/Wormhole';
import { getDestinationDescription, generateDestinationVideo, generateDestinationPreview, generateEraExperience, getYearEvents, resolveLocationToCoords, generateTechnicalBlueprint } from './services/geminiService';
import { audioService } from './services/audioService';
import { cn } from './lib/utils';
import { Ear, Eye as EyeIcon, Wind, Users, Globe, Layers, DoorOpen, Infinity as InfinityIcon, Cpu, Shield, Activity, FileText } from 'lucide-react';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

const Compass = ({ lat, lng }: { lat: number, lng: number }) => {
  // Simple visual representation of a compass
  return (
    <div className="relative w-24 h-24 rounded-full border-2 border-white/10 bg-white/5 flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 flex items-center justify-center opacity-20">
        <div className="w-full h-px bg-white" />
        <div className="h-full w-px bg-white" />
      </div>
      <div className="absolute top-1 text-[8px] font-bold text-white/40">N</div>
      <div className="absolute bottom-1 text-[8px] font-bold text-white/40">S</div>
      <div className="absolute left-1 text-[8px] font-bold text-white/40">W</div>
      <div className="absolute right-1 text-[8px] font-bold text-white/40">E</div>
      
      <motion.div 
        animate={{ rotate: (lat + lng) * 10 }} // Stylized rotation based on coords
        className="relative w-1 h-16 bg-gradient-to-b from-purple-500 via-purple-500 to-transparent rounded-full"
      >
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-purple-400 rounded-full blur-[2px]" />
      </motion.div>
      
      <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/5 to-transparent pointer-events-none" />
    </div>
  );
};

export default function App() {
  const [currentYear, setCurrentYear] = useState(2026);
  const [targetYear, setTargetYear] = useState<number | ''>('');
  const [targetMonth, setTargetMonth] = useState(1);
  const [targetDay, setTargetDay] = useState(1);
  const [targetHour, setTargetHour] = useState(12);
  const [targetMinute, setTargetMinute] = useState(0);
  const [targetSecond, setTargetSecond] = useState(0);
  const [timeDilation, setTimeDilation] = useState(1.0);
  const [era, setEra] = useState<'AD' | 'BCE'>('AD');
  const [coords, setCoords] = useState({ lat: 34.0522, lng: -118.2437 }); // Default: LA
  const [locationMode, setLocationMode] = useState<'earth' | 'space'>('earth');
  const [spaceLocation, setSpaceLocation] = useState('');
  const [galacticCoords, setGalacticCoords] = useState({ x: 0, y: 0, z: 0 });
  const [isTraveling, setIsTraveling] = useState(false);
  const [destinationInfo, setDestinationInfo] = useState<{ text: string; urls: any[] } | null>(null);
  const [destinationVideo, setDestinationVideo] = useState<string | null>(null);
  const [showArrival, setShowArrival] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [eraExperience, setEraExperience] = useState<{ sights: string; sounds: string; smells: string; social: string } | null>(null);
  const [yearEvents, setYearEvents] = useState<{ 
    title: string; 
    description: string;
    type: 'historical' | 'celestial';
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
  }[]>([]);
  const [visualGallery, setVisualGallery] = useState<string[]>([]);
  const [isGeneratingNewVisual, setIsGeneratingNewVisual] = useState(false);

  const handleGenerateNewVisual = async () => {
    if (isGeneratingNewVisual) return;
    setIsGeneratingNewVisual(true);
    
    try {
      const actualYear = currentYear; // Use the year we are currently at

      const timeString = `${targetMonth}/${targetDay} ${targetHour.toString().padStart(2, '0')}:${targetMinute.toString().padStart(2, '0')}:${targetSecond.toString().padStart(2, '0')}`;
      const dilationContext = `Time Dilation: ${timeDilation}x`;

      const spaceContext = spaceLocation 
        ? `${spaceLocation} (Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z})`
        : `Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z}`;

      const visualResult = (videoEnabled && hasApiKey && !isSimulationMode)
        ? await generateDestinationVideo(
            actualYear, 
            locationMode === 'earth' ? coords.lat : undefined, 
            locationMode === 'earth' ? coords.lng : undefined,
            locationMode === 'space' ? spaceContext : undefined,
            timeline,
            `${specificEvent} (Precise Time: ${timeString}, ${dilationContext}, Variation: ${Math.random().toString(36).substring(7)})`
          )
        : await generateDestinationPreview(
            actualYear, 
            locationMode === 'earth' ? coords.lat : undefined, 
            locationMode === 'earth' ? coords.lng : undefined,
            locationMode === 'space' ? spaceContext : undefined,
            timeline,
            `${specificEvent} (Precise Time: ${timeString}, ${dilationContext}, Variation: ${Math.random().toString(36).substring(7)})`
          );

      if (visualResult) {
        setDestinationVideo(visualResult);
        setVisualGallery(prev => [visualResult, ...prev].slice(0, 5));
      }
    } catch (error) {
      console.error("Error generating new visual:", error);
    } finally {
      setIsGeneratingNewVisual(false);
    }
  };
  const [timeline, setTimeline] = useState<'prime' | 'alternate' | 'multiverse' | 'portal'>('prime');
  const [specificEvent, setSpecificEvent] = useState('');
  const [locationAssistant, setLocationAssistant] = useState('');
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [blueprint, setBlueprint] = useState<{ power: string; materials: string[]; mechanism: string; safety: string; maintenance: string } | null>(null);
  const [isGeneratingBlueprint, setIsGeneratingBlueprint] = useState(false);

  const handleToggleBlueprint = async () => {
    if (showBlueprint) {
      setShowBlueprint(false);
      return;
    }

    setShowBlueprint(true);
    if (!blueprint) {
      setIsGeneratingBlueprint(true);
      const yearToUse = targetYear === '' ? currentYear : targetYear;
      const loc = locationMode === 'earth' ? `${coords.lat}, ${coords.lng}` : spaceLocation || 'Deep Space';
      const result = await generateTechnicalBlueprint(Number(yearToUse), loc);
      setBlueprint(result);
      setIsGeneratingBlueprint(false);
    }
  };

  // Preview state
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);

  useEffect(() => {
    checkApiKey();
    
    // Check if first time user
    const hasSeenTutorial = localStorage.getItem('chronos_tutorial_seen');
    if (!hasSeenTutorial) {
      setShowTutorial(true);
    }

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        setCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      }, (error) => {
        console.warn("Geolocation access denied or failed:", error.message);
      });
    }
  }, []);

  const handleEventClick = (event: typeof yearEvents[0]) => {
    setTargetYear(Math.abs(event.year));
    setEra(event.year < 0 ? 'BCE' : 'AD');
    setTargetMonth(event.month);
    setTargetDay(event.day);
    setTargetHour(event.hour);
    setTargetMinute(event.minute);
    setTargetSecond(event.second);
    
    // Smooth scroll to top to see the changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
    
    // Optional: Close arrival view to show the updated inputs
    setShowArrival(false);
  };

  const checkApiKey = async () => {
    const selected = await window.aistudio.hasSelectedApiKey();
    setHasApiKey(selected);
  };

  const handleSelectKey = async () => {
    await window.aistudio.openSelectKey();
    setHasApiKey(true);
  };

  const handleResolveLocation = async () => {
    if (!locationAssistant.trim()) return;
    setIsResolvingLocation(true);
    const result = await resolveLocationToCoords(locationAssistant);
    if (result) {
      setCoords(result);
      setLocationAssistant('');
    }
    setIsResolvingLocation(false);
  };

  const handleCloseTutorial = () => {
    setShowTutorial(false);
    localStorage.setItem('chronos_tutorial_seen', 'true');
  };

  const tutorialSteps = [
    {
      title: "Welcome to Chronos Gate",
      description: "You are about to embark on a journey through time and space. Let's get you calibrated.",
      icon: Clock
    },
    {
      title: "Select Your Timeline",
      description: "Choose between the Prime timeline, Alternate realities, or even the Multiverse. Each offers a unique perspective on existence.",
      icon: Globe
    },
    {
      title: "Target Your Destination",
      description: "Enter a year and era (AD/BCE). Leave it empty for a random surprise jump across the eons.",
      icon: History
    },
    {
      title: "Earth or Cosmos?",
      description: "Travel to specific coordinates on Earth or venture into the deep Cosmos by specifying galactic coordinates.",
      icon: MapPin
    },
    {
      title: "Location Assistant",
      description: "Not sure about coordinates? Type a place name (e.g., 'Ancient Rome') and our AI will resolve it for you. The compass will help you orient.",
      icon: Search
    },
    {
      title: "Specific Events",
      description: "Want to witness something specific? Add an optional event like 'The Great Fire' or 'A Future Festival' to refine your destination.",
      icon: Sparkles
    },
    {
      title: "Relativistic Dilation",
      description: "Adjust the flow of time. Accelerate or decelerate the local timeline relative to your point of origin.",
      icon: Wind
    },
    {
      title: "Initiate the Jump",
      description: "Once calibrated, hit JUMP. You can also PREVIEW your destination before committing to the displacement.",
      icon: Zap
    }
  ];

  const handlePreview = async () => {
    setIsGeneratingPreview(true);
    const yearToUse = targetYear === '' ? Math.floor(Math.random() * 3000) : targetYear;
    const eraToUse = targetYear === '' ? (Math.random() > 0.5 ? 'AD' : 'BCE') : era;
    const actualYear = eraToUse === 'BCE' ? -Math.abs(yearToUse) : Math.abs(yearToUse);
    
    const timeString = `${targetMonth}/${targetDay} ${targetHour.toString().padStart(2, '0')}:${targetMinute.toString().padStart(2, '0')}:${targetSecond.toString().padStart(2, '0')}`;
    const dilationContext = `Time Dilation: ${timeDilation}x`;

    const spaceContext = spaceLocation 
      ? `${spaceLocation} (Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z})`
      : `Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z}`;

    if (isSimulationMode) {
      // Mock preview
      await new Promise(resolve => setTimeout(resolve, 1000));
      setPreviewImage(`https://picsum.photos/seed/${actualYear}${locationMode}${spaceLocation}${timeString}${timeDilation}/1280/720`);
      setIsGeneratingPreview(false);
      setIsPreviewing(true);
      return;
    }

    const img = await generateDestinationPreview(
      actualYear, 
      locationMode === 'earth' ? coords.lat : undefined, 
      locationMode === 'earth' ? coords.lng : undefined,
      locationMode === 'space' ? spaceContext : undefined,
      timeline,
      `${specificEvent} (Precise Time: ${timeString}, ${dilationContext})`
    );
    setPreviewImage(img);
    setIsGeneratingPreview(false);
    setIsPreviewing(true);
  };

  const handleTravel = async () => {
    setIsPreviewing(false);
    setIsTraveling(true);
    setDestinationInfo(null);
    setDestinationVideo(null);
    setShowArrival(false);
    setIsGeneratingVideo(true);
    setEraExperience(null);
    setYearEvents([]);

    audioService.playEngage();
    audioService.startWormholeHum();

    const yearToUse = targetYear === '' ? Math.floor(Math.random() * 3000) : targetYear;
    const eraToUse = targetYear === '' ? (Math.random() > 0.5 ? 'AD' : 'BCE') : era;
    const actualYear = eraToUse === 'BCE' ? -Math.abs(yearToUse) : Math.abs(yearToUse);

    const timeString = `${targetMonth}/${targetDay} ${targetHour.toString().padStart(2, '0')}:${targetMinute.toString().padStart(2, '0')}:${targetSecond.toString().padStart(2, '0')}`;
    const dilationContext = `Time Dilation: ${timeDilation}x`;

    const spaceContext = spaceLocation 
      ? `${spaceLocation} (Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z})`
      : `Galactic Coords: X:${galacticCoords.x}, Y:${galacticCoords.y}, Z:${galacticCoords.z}`;

    if (isSimulationMode) {
      // Simulation Mode Logic
      const startTime = Date.now();
      
      const eventText = specificEvent ? ` specifically during the event: "${specificEvent}"` : "";
      // Mock data
      const mockInfo = `[SIMULATION] You have arrived in the year ${actualYear > 0 ? actualYear + ' AD' : Math.abs(actualYear) + ' BCE'} at ${timeString}${eventText}. Time dilation is currently active at ${timeDilation}x, causing the local flow of time to feel ${timeDilation > 1 ? 'accelerated' : 'decelerated'}.`;
      const mockVisual = `https://picsum.photos/seed/${actualYear}${locationMode}${spaceLocation}${specificEvent}${timeString}${timeDilation}/1280/720`;
      const mockExperience = {
        sights: "Reconstructed vistas of a bygone age.",
        sounds: "The rhythmic hum of a simulated atmosphere.",
        smells: "Ozone and the faint scent of digital memories.",
        social: "Echoes of inhabitants captured in the temporal data."
      };
      const mockEvents = [
        { 
          title: "Temporal Reconstruction", 
          description: "The gate has successfully mapped the local timeline.",
          type: 'historical' as const,
          year: actualYear, month: targetMonth, day: targetDay, hour: targetHour, minute: targetMinute, second: targetSecond
        },
        { 
          title: "Era Synchronization", 
          description: "Sensory data has been calibrated for maximum immersion.",
          type: 'historical' as const,
          year: actualYear, month: targetMonth, day: targetDay, hour: targetHour, minute: targetMinute, second: targetSecond
        },
        { 
          title: "Celestial Alignment", 
          description: "A rare planetary conjunction is visible in the local sky.",
          type: 'celestial' as const,
          year: actualYear, month: targetMonth, day: targetDay, hour: targetHour, minute: targetMinute, second: targetSecond
        }
      ];

      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, 3000 - elapsedTime);

      setTimeout(() => {
        setDestinationInfo({ text: mockInfo, urls: [] });
        setDestinationVideo(mockVisual);
        setVisualGallery([mockVisual]);
        setEraExperience(mockExperience);
        setYearEvents(mockEvents);
        setCurrentYear(actualYear);
        setIsTraveling(false);
        setIsGeneratingVideo(false);
        setShowArrival(true);
        audioService.stopWormholeHum();
        audioService.playArrival();
      }, remainingTime);
      return;
    }

    // Start fetching description, video/image, experience, and events
    const descriptionPromise = getDestinationDescription(
      actualYear, 
      locationMode === 'earth' ? coords.lat : undefined, 
      locationMode === 'earth' ? coords.lng : undefined,
      locationMode === 'space' ? spaceContext : undefined,
      timeline,
      `${specificEvent} (Precise Time: ${timeString}, ${dilationContext})`
    );

    const visualPromise = (videoEnabled && hasApiKey)
      ? generateDestinationVideo(
          actualYear, 
          locationMode === 'earth' ? coords.lat : undefined, 
          locationMode === 'earth' ? coords.lng : undefined,
          locationMode === 'space' ? spaceContext : undefined,
          timeline,
          `${specificEvent} (Precise Time: ${timeString}, ${dilationContext})`
        )
      : generateDestinationPreview(
          actualYear, 
          locationMode === 'earth' ? coords.lat : undefined, 
          locationMode === 'earth' ? coords.lng : undefined,
          locationMode === 'space' ? spaceContext : undefined,
          timeline,
          `${specificEvent} (Precise Time: ${timeString}, ${dilationContext})`
        );

    const experiencePromise = generateEraExperience(
      actualYear, 
      locationMode === 'earth' ? coords.lat : undefined, 
      locationMode === 'earth' ? coords.lng : undefined,
      locationMode === 'space' ? spaceContext : undefined,
      timeline,
      `${specificEvent} (Precise Time: ${timeString}, ${dilationContext})`
    );

    const eventsPromise = getYearEvents(actualYear, timeline, timeString);
    
    // Simulate travel time (min 4s)
    const startTime = Date.now();
    
    try {
      const [info, visualResult, experience, events] = await Promise.all([
        descriptionPromise,
        visualPromise.catch(async (err) => {
          console.error("Visual generation failed, attempting image fallback:", err);
          if (err.message === "AUTH_ERROR_403") {
            setHasApiKey(false);
            setAuthError("The selected API key does not have permission for cinematic video generation (Veo models). This usually means the key is from a free project or billing is not enabled. Switching to static conceptual art fallback.");
          }
          // Fallback to static image preview if not already tried
          if (videoEnabled) {
            try {
              return await generateDestinationPreview(
                actualYear, 
                locationMode === 'earth' ? coords.lat : undefined, 
                locationMode === 'earth' ? coords.lng : undefined,
                locationMode === 'space' ? spaceLocation : undefined,
                timeline
              );
            } catch (imgErr) {
              console.error("Image fallback also failed:", imgErr);
              return null;
            }
          }
          return null;
        }),
        experiencePromise,
        eventsPromise
      ]);
      
      const elapsedTime = Date.now() - startTime;
      const travelDuration = videoEnabled ? 6000 : 3000; // Faster travel if video is disabled
      const remainingTime = Math.max(0, travelDuration - elapsedTime);

      setTimeout(() => {
        setDestinationInfo(info);
        setDestinationVideo(visualResult);
        if (visualResult) setVisualGallery([visualResult]);
        setEraExperience(experience);
        setYearEvents(events);
        setCurrentYear(actualYear);
        setIsTraveling(false);
        setIsGeneratingVideo(false);
        setShowArrival(true);
        audioService.stopWormholeHum();
        audioService.playArrival();
      }, remainingTime);
    } catch (error: any) {
      console.error("Travel error:", error);
      setIsTraveling(false);
      setIsGeneratingVideo(false);
      
      // Fallback for other errors
      setShowArrival(true);
      setDestinationInfo({ text: "The temporal currents are unstable, but you have reached your destination.", urls: [] });
    }
  };

  const reset = () => {
    setShowArrival(false);
    setDestinationInfo(null);
    setDestinationVideo(null);
    setVisualGallery([]);
    setEraExperience(null);
    setPreviewImage(null);
    setIsPreviewing(false);
    setAuthError(null);
  };

  const presets = [
    { label: 'Prehistory', lat: 45.0322, lng: 1.1657, year: 50000, era: 'BCE' as const, mode: 'earth' as const },
    { label: 'Giza', lat: 29.9792, lng: 31.1342, year: 2560, era: 'BCE' as const, mode: 'earth' as const },
    { label: 'Rome', lat: 41.8902, lng: 12.4922, year: 80, era: 'AD' as const, mode: 'earth' as const },
    { label: 'Mars Colony', spaceLocation: 'Mars, Valles Marineris', galacticCoords: { x: 0.0001, y: 0.0001, z: 0.0001 }, year: 2150, era: 'AD' as const, mode: 'space' as const },
    { label: 'Saturn Rings', spaceLocation: 'Orbit of Saturn', galacticCoords: { x: 0.0008, y: 0.0008, z: 0.0008 }, year: 2300, era: 'AD' as const, mode: 'space' as const },
    { label: 'Cyberpunk', lat: 35.6762, lng: 139.6503, year: 2077, era: 'AD' as const, mode: 'earth' as const },
    { label: 'Andromeda', spaceLocation: 'Andromeda Galaxy, Core', galacticCoords: { x: 2537000, y: 150000, z: -200000 }, year: 1000000, era: 'AD' as const, mode: 'space' as const },
    { label: 'Void', spaceLocation: 'Deep Intergalactic Space', galacticCoords: { x: 100000000, y: 100000000, z: 100000000 }, year: 1000000000, era: 'AD' as const, mode: 'space' as const },
  ];

  return (
    <div className="min-h-screen text-white font-sans selection:bg-purple-500/30 overflow-hidden">
      <Wormhole isTraveling={isTraveling} dilationFactor={timeDilation} />

      {/* Main UI Overlay */}
      <AnimatePresence>
        {showTutorial && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-md bg-zinc-900 border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
                <motion.div 
                  className="h-full bg-purple-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${((tutorialStep + 1) / tutorialSteps.length) * 100}%` }}
                />
              </div>

              <button 
                onClick={handleCloseTutorial}
                className="absolute top-4 right-4 text-white/20 hover:text-white/60 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 rotate-180" />
              </button>

              <div className="space-y-6">
                <div className="w-16 h-16 bg-purple-500/10 rounded-2xl flex items-center justify-center border border-purple-500/20 mx-auto">
                  {React.createElement(tutorialSteps[tutorialStep].icon, { className: "w-8 h-8 text-purple-400" })}
                </div>

                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-bold tracking-tight">{tutorialSteps[tutorialStep].title}</h2>
                  <p className="text-white/60 leading-relaxed">{tutorialSteps[tutorialStep].description}</p>
                </div>

                <div className="flex gap-3 pt-4">
                  {tutorialStep > 0 && (
                    <button 
                      onClick={() => setTutorialStep(prev => prev - 1)}
                      className="flex-1 py-3 px-4 rounded-xl border border-white/10 hover:bg-white/5 transition-all font-semibold text-sm"
                    >
                      Back
                    </button>
                  )}
                  <button 
                    onClick={() => {
                      if (tutorialStep < tutorialSteps.length - 1) {
                        setTutorialStep(prev => prev + 1);
                      } else {
                        handleCloseTutorial();
                      }
                    }}
                    className="flex-[2] py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 transition-all font-semibold text-sm shadow-lg shadow-purple-600/20"
                  >
                    {tutorialStep === tutorialSteps.length - 1 ? "Begin Journey" : "Next"}
                  </button>
                </div>

                <div className="flex justify-center gap-1.5">
                  {tutorialSteps.map((_, i) => (
                    <div 
                      key={i}
                      className={cn(
                        "w-1.5 h-1.5 rounded-full transition-all",
                        i === tutorialStep ? "bg-purple-500 w-4" : "bg-white/10"
                      )}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!isTraveling && !showArrival && !isPreviewing && (
          <motion.main
            key="controls"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6"
          >
            {!hasApiKey && !isSimulationMode && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mb-6 p-4 bg-amber-500/20 border border-amber-500/30 rounded-2xl flex items-center gap-4 max-w-md"
              >
                <ShieldAlert className="w-8 h-8 text-amber-400 shrink-0" />
                <div className="text-xs">
                  <p className="font-bold text-amber-200">{authError ? "Permission Denied" : "Video Generation Required"}</p>
                  <p className="text-white/60 mb-2">
                    {authError || "To generate cinematic visuals of your destination, a paid API key is required."}
                  </p>
                  <div className="flex gap-2">
                    <button 
                      onClick={handleSelectKey}
                      className="px-3 py-1 bg-amber-500 text-black font-bold rounded-lg hover:bg-amber-400 transition-colors"
                    >
                      Select API Key
                    </button>
                    {authError && (
                      <a 
                        href="https://ai.google.dev/gemini-api/docs/billing" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="px-3 py-1 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors flex items-center gap-1"
                      >
                        Billing Info
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            <div className="max-w-md w-full bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-500/20 rounded-2xl">
                    <DoorOpen className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold tracking-tight">Chronos Gate</h1>
                    <p className="text-xs text-white/50 uppercase tracking-widest">Stargate Displacement Unit</p>
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setTutorialStep(0);
                    setShowTutorial(true);
                  }}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white/60 transition-all"
                  title="Tutorial"
                >
                  <History className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Current Era</label>
                    <div className="text-2xl font-mono font-bold text-white/90 tabular-nums">
                      {currentYear > 0 ? `${currentYear} AD` : `${Math.abs(currentYear)} BCE`}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Location</label>
                    <div className="text-[10px] font-mono text-white/60 leading-tight">
                      {coords.lat.toFixed(4)}° N<br />
                      {coords.lng.toFixed(4)}° W
                    </div>
                  </div>
                </div>

                <div className="h-px bg-white/10" />

                <div className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Temporal Timeline</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'prime', label: 'Prime', icon: Globe },
                        { id: 'alternate', label: 'Alt', icon: Layers },
                        { id: 'multiverse', label: 'Multi', icon: InfinityIcon },
                        { id: 'portal', label: 'Portal', icon: DoorOpen }
                      ].map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setTimeline(t.id as any)}
                          className={cn(
                            "flex flex-col items-center gap-1 p-2 rounded-xl border transition-all",
                            timeline === t.id 
                              ? "bg-purple-600/20 border-purple-500 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)]" 
                              : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                          )}
                        >
                          <t.icon className="w-4 h-4" />
                          <span className="text-[8px] font-bold uppercase tracking-tighter">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between items-end">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Target Destination</label>
                    <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
                      <button 
                        onClick={() => setEra('AD')}
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-bold rounded-md transition-all",
                          era === 'AD' ? "bg-purple-600 text-white" : "text-white/40 hover:text-white/60"
                        )}
                      >
                        AD
                      </button>
                      <button 
                        onClick={() => setEra('BCE')}
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-bold rounded-md transition-all",
                          era === 'BCE' ? "bg-purple-600 text-white" : "text-white/40 hover:text-white/60"
                        )}
                      >
                        BCE
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    value={targetYear}
                    placeholder="Random Year"
                    onChange={(e) => {
                      const val = e.target.value;
                      setTargetYear(val === '' ? '' : Math.abs(parseInt(val)));
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-2xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all placeholder:text-white/10"
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-semibold text-white/30 uppercase">Temporal Precision</label>
                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        <span className="text-[8px] font-bold text-amber-500/60 uppercase tracking-tighter">Solar Clock Active</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {[
                        { label: 'Month', value: targetMonth, setter: setTargetMonth, min: 1, max: 12 },
                        { label: 'Day', value: targetDay, setter: setTargetDay, min: 1, max: 31 },
                        { label: 'Hour', value: targetHour, setter: setTargetHour, min: 0, max: 23 },
                        { label: 'Min', value: targetMinute, setter: setTargetMinute, min: 0, max: 59 },
                        { label: 'Sec', value: targetSecond, setter: setTargetSecond, min: 0, max: 59 }
                      ].map((field) => (
                        <div key={field.label} className="space-y-1">
                          <label className="text-[8px] text-white/20 uppercase ml-1">{field.label}</label>
                          <input
                            type="number"
                            min={field.min}
                            max={field.max}
                            value={field.value}
                            onChange={(e) => field.setter(parseInt(e.target.value) || field.min)}
                            className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                          />
                        </div>
                      ))}
                    </div>
                    
                    {/* Solar Clock Visualization */}
                    <div className="relative h-1 bg-white/5 rounded-full overflow-hidden mt-2">
                      <motion.div 
                        className="absolute top-0 left-0 h-full bg-gradient-to-r from-amber-500/20 via-amber-500 to-amber-500/20"
                        animate={{ left: `${(targetHour / 24) * 100}%` }}
                        style={{ width: '20%' }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Relativistic Dilation</label>
                      <span className="text-xs font-mono text-purple-400 font-bold">{timeDilation.toFixed(1)}x</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <input 
                        type="range" 
                        min="0.1" 
                        max="10.0" 
                        step="0.1" 
                        value={timeDilation}
                        onChange={(e) => setTimeDilation(parseFloat(e.target.value))}
                        className="flex-1 accent-purple-500 bg-white/5 h-1 rounded-full appearance-none cursor-pointer"
                      />
                      <button 
                        onClick={() => setTimeDilation(1.0)}
                        className="text-[10px] font-bold text-white/20 hover:text-white/60 uppercase tracking-tighter"
                      >
                        Reset
                      </button>
                    </div>
                    <p className="text-[8px] text-white/20 italic">Adjust the local flow of time relative to the home timeline.</p>
                  </div>

                  <div className="h-px bg-white/10" />

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Specific Event (Optional)</label>
                    <div className="relative">
                      <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-purple-400" />
                      <input 
                        type="text" 
                        placeholder="e.g. The signing of a treaty, a solar eclipse..."
                        value={specificEvent}
                        onChange={(e) => setSpecificEvent(e.target.value)}
                        className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                      />
                    </div>
                  </div>
                  
                <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
                  <button
                    onClick={() => setLocationMode('earth')}
                    className={cn(
                      "flex-1 py-1.5 px-3 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-2",
                      locationMode === 'earth' ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20" : "text-white/40 hover:text-white/60"
                    )}
                  >
                    <MapPin className="w-3 h-3" />
                    EARTH
                  </button>
                  <button
                    onClick={() => setLocationMode('space')}
                    className={cn(
                      "flex-1 py-1.5 px-3 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-2",
                      locationMode === 'space' ? "bg-purple-500 text-white shadow-lg shadow-purple-500/20" : "text-white/40 hover:text-white/60"
                    )}
                  >
                    <Sparkles className="w-3 h-3" />
                    COSMOS
                  </button>
                </div>

                {locationMode === 'earth' ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <Compass lat={coords.lat} lng={coords.lng} />
                      <div className="flex-1 space-y-2">
                        <label className="text-[10px] font-semibold text-white/30 uppercase">Location Assistant</label>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-white/40" />
                          <input 
                            type="text" 
                            placeholder="e.g. Paris, Ancient Rome..."
                            value={locationAssistant}
                            onChange={(e) => setLocationAssistant(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleResolveLocation()}
                            className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-10 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                          />
                          <button 
                            onClick={handleResolveLocation}
                            disabled={isResolvingLocation}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-white/10 rounded-md transition-colors disabled:opacity-50"
                          >
                            {isResolvingLocation ? <Loader2 className="w-3 h-3 animate-spin" /> : <Zap className="w-3 h-3 text-purple-400" />}
                          </button>
                        </div>
                        <p className="text-[8px] text-white/20 italic">Type a place name and hit Enter or the bolt icon.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-white/30 uppercase">Latitude</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={coords.lat}
                          onChange={(e) => setCoords(prev => ({ ...prev, lat: parseFloat(e.target.value) || 0 }))}
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-white/30 uppercase">Longitude</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={coords.lng}
                          onChange={(e) => setCoords(prev => ({ ...prev, lng: parseFloat(e.target.value) || 0 }))}
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-white/30 uppercase">Cosmic Destination</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-white/40" />
                        <input 
                          type="text" 
                          placeholder="e.g. Orion Nebula, Mars Base Alpha..."
                          value={spaceLocation}
                          onChange={(e) => setSpaceLocation(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-semibold text-white/30 uppercase">Galactic Coordinates (LY)</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['x', 'y', 'z'].map((axis) => (
                          <div key={axis} className="space-y-1">
                            <label className="text-[8px] font-bold text-white/20 uppercase ml-1">{axis}</label>
                            <input
                              type="number"
                              value={galacticCoords[axis as keyof typeof galacticCoords]}
                              onChange={(e) => setGalacticCoords(prev => ({ ...prev, [axis]: parseFloat(e.target.value) || 0 }))}
                              className="w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-purple-500/30"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                  <div className="flex flex-wrap gap-2">
                    {presets.map((loc) => (
                      <button
                        key={loc.label}
                        onClick={() => {
                          setTargetYear(loc.year);
                          setEra(loc.era);
                          setLocationMode(loc.mode);
                          if (loc.mode === 'earth') {
                            setCoords({ lat: loc.lat!, lng: loc.lng! });
                          } else {
                            setSpaceLocation(loc.spaceLocation!);
                            if ('galacticCoords' in loc) {
                              setGalacticCoords(loc.galacticCoords!);
                            }
                          }
                        }}
                        className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] hover:bg-white/10 transition-colors"
                      >
                        {loc.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg transition-colors", isSimulationMode ? "bg-amber-500/20 text-amber-400" : "bg-white/5 text-white/20")}>
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider">Simulation Mode</p>
                      <p className="text-[9px] text-white/40">{isSimulationMode ? "Using local temporal reconstruction (No API)" : "Using live Gemini temporal feed"}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsSimulationMode(!isSimulationMode)}
                    className={cn(
                      "w-10 h-5 rounded-full relative transition-colors",
                      isSimulationMode ? "bg-amber-600" : "bg-white/10"
                    )}
                  >
                    <motion.div 
                      animate={{ x: isSimulationMode ? 22 : 2 }}
                      className="absolute top-1 left-0 w-3 h-3 bg-white rounded-full shadow-sm"
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg transition-colors", videoEnabled ? "bg-purple-500/20 text-purple-400" : "bg-white/5 text-white/20")}>
                      <Video className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider">Cinematic Feed</p>
                      <p className="text-[9px] text-white/40">{videoEnabled ? "High-fidelity temporal video" : "Static conceptual visualization"}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setVideoEnabled(!videoEnabled)}
                    className={cn(
                      "w-10 h-5 rounded-full relative transition-colors",
                      videoEnabled ? "bg-purple-600" : "bg-white/10"
                    )}
                  >
                    <motion.div 
                      animate={{ x: videoEnabled ? 22 : 2 }}
                      className="absolute top-1 left-0 w-3 h-3 bg-white rounded-full shadow-sm"
                    />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={handlePreview}
                    disabled={isGeneratingPreview}
                    className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold py-4 rounded-2xl transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isGeneratingPreview ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Search className="w-5 h-5" />
                    )}
                    <span>PREVIEW</span>
                  </button>
                  <button
                    onClick={handleTravel}
                    className="group relative overflow-hidden bg-purple-600 hover:bg-purple-500 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-purple-500/20 active:scale-95"
                  >
                    <div className="relative z-10 flex items-center justify-center gap-2">
                      <Zap className="w-5 h-5 fill-current" />
                      <span>ENGAGE GATE</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            <p className="mt-8 text-white/30 text-xs flex items-center gap-2">
              <Sparkles className="w-3 h-3" />
              Spatial coordinates locked to local gravity well
            </p>
          </motion.main>
        )}

        {isPreviewing && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6"
          >
            <div className="max-w-2xl w-full bg-black/60 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] p-8 shadow-2xl overflow-hidden text-center">
              <div className="space-y-6">
                <div className="flex justify-between items-center text-left">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight">Temporal Preview</h2>
                    <p className="text-xs text-purple-400 font-mono uppercase tracking-widest">
                      {era === 'BCE' ? `${targetYear} BCE` : `${targetYear} AD`} @ {coords.lat.toFixed(2)}°, {coords.lng.toFixed(2)}°
                    </p>
                  </div>
                  <button onClick={() => setIsPreviewing(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                    <ArrowLeft className="w-6 h-6" />
                  </button>
                </div>

                <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black/40">
                  {previewImage ? (
                    <img src={previewImage} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/20">
                      <Sparkles className="w-12 h-12 animate-pulse" />
                      <p className="text-xs font-mono mt-4">VISUALIZING DESTINATION...</p>
                    </div>
                  )}
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setIsPreviewing(false)}
                    className="flex-1 px-6 py-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-semibold"
                  >
                    BACK
                  </button>
                  <button
                    onClick={handleTravel}
                    className="flex-[2] px-6 py-4 rounded-2xl bg-purple-600 hover:bg-purple-500 transition-all font-bold shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2"
                  >
                    <Zap className="w-5 h-5 fill-current" />
                    INITIATE FULL JUMP
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {isTraveling && (
          <motion.div
            key="traveling"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/20 backdrop-blur-[2px]"
          >
            <motion.div
              animate={{ 
                scale: [1, 1.1, 1],
                opacity: [0.5, 1, 0.5]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-center"
            >
              <h2 className="text-5xl font-black tracking-tighter italic uppercase mb-2">Dialing Spacetime</h2>
              <p className="text-purple-400 font-mono text-xs tracking-[0.5em] animate-pulse">
                {isGeneratingVideo ? "ESTABLISHING WORMHOLE..." : "LOCKING CHEVRONS..."}
              </p>
              
              <div className="relative w-32 h-32 mx-auto mt-8">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-dashed border-purple-500/30 rounded-full"
                />
                <motion.div 
                  animate={{ rotate: -360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-4 border-2 border-dotted border-purple-400/20 rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)] animate-ping" />
                </div>
              </div>

              <div className="flex justify-center gap-1 mt-8">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ height: [4, 16, 4] }}
                        transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                        className="w-1 bg-purple-400 rounded-full"
                      />
                    ))}
                  </div>
            </motion.div>
          </motion.div>
        )}

        {showArrival && (
          <motion.div
            key="arrival"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6"
          >
            <div className="max-w-4xl w-full bg-black/60 backdrop-blur-2xl border border-white/20 rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent" />
              
              <div className="grid md:grid-cols-2 gap-10 items-center">
                <div className="space-y-8">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-purple-400 text-xs font-bold uppercase tracking-[0.3em]">
                      <MapPin className="w-4 h-4" />
                      Arrival Confirmed: {coords.lat.toFixed(2)}°, {coords.lng.toFixed(2)}°
                    </div>
                    <h2 className="text-7xl font-mono font-black tracking-tighter">
                      {currentYear > 0 ? currentYear : `${Math.abs(currentYear)} BCE`}
                    </h2>
                  </div>

                  <div className="relative">
                    <div className="absolute -inset-4 bg-purple-500/10 blur-2xl rounded-full" />
                    <div className="relative space-y-4">
                      <p className="text-xl font-serif italic leading-relaxed text-white/90">
                        "{destinationInfo?.text}"
                      </p>
                      {destinationInfo?.urls && destinationInfo.urls.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {destinationInfo.urls.map((url, idx) => (
                            <a 
                              key={idx}
                              href={url.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/5 border border-white/10 text-[9px] font-mono text-white/40 hover:bg-white/10 hover:text-white/60 transition-all"
                            >
                              <Globe className="w-2.5 h-2.5" />
                              {url.title || 'Historical Record'}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {eraExperience && (
                    <div className="grid grid-cols-2 gap-4 pt-4">
                      <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-1">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                          <EyeIcon className="w-3 h-3" />
                          Visuals
                        </div>
                        <p className="text-[11px] text-white/70 leading-tight">{eraExperience.sights}</p>
                      </div>
                      <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-1">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                          <Ear className="w-3 h-3" />
                          Auditory
                        </div>
                        <p className="text-[11px] text-white/70 leading-tight">{eraExperience.sounds}</p>
                      </div>
                      <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-1">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                          <Wind className="w-3 h-3" />
                          Olfactory
                        </div>
                        <p className="text-[11px] text-white/70 leading-tight">{eraExperience.smells}</p>
                      </div>
                      <div className="p-3 bg-white/5 border border-white/10 rounded-2xl space-y-1">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                          <Users className="w-3 h-3" />
                          Social
                        </div>
                        <p className="text-[11px] text-white/70 leading-tight">{eraExperience.social}</p>
                      </div>
                    </div>
                  )}

                  {/* Year Events Section */}
                  {yearEvents.length > 0 && (
                    <div className="space-y-4 pt-4">
                      <div className="flex items-center gap-2 text-white/40">
                        <History className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Temporal Markers</span>
                      </div>
                      <div className="space-y-3 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                        {yearEvents.map((event, idx) => (
                          <motion.div 
                            key={idx}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.5 + (idx * 0.1) }}
                            onClick={() => handleEventClick(event)}
                            className={cn(
                              "p-4 border rounded-2xl group transition-all cursor-pointer relative overflow-hidden",
                              event.type === 'celestial' 
                                ? "bg-amber-500/5 border-amber-500/20 hover:bg-amber-500/10 hover:border-amber-500/40" 
                                : "bg-white/5 border-white/10 hover:bg-purple-500/10 hover:border-purple-500/30"
                            )}
                          >
                            <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {event.type === 'celestial' ? (
                                <Sparkles className="w-3 h-3 text-amber-400" />
                              ) : (
                                <Zap className="w-3 h-3 text-purple-400" />
                              )}
                            </div>
                            <div className="flex items-center gap-2 mb-1">
                              {event.type === 'celestial' ? (
                                <div className="p-1 rounded-md bg-amber-500/20">
                                  <Globe className="w-3 h-3 text-amber-400" />
                                </div>
                              ) : (
                                <div className="p-1 rounded-md bg-purple-500/20">
                                  <History className="w-3 h-3 text-purple-400" />
                                </div>
                              )}
                              <h4 className={cn(
                                "text-xs font-bold transition-colors",
                                event.type === 'celestial' ? "text-amber-400 group-hover:text-amber-300" : "text-purple-400 group-hover:text-purple-300"
                              )}>
                                {event.title}
                              </h4>
                            </div>
                            <p className="text-[11px] text-white/60 leading-relaxed mb-2">{event.description}</p>
                            <div className="flex items-center gap-2 text-[8px] font-mono text-white/20 uppercase tracking-tighter">
                              <Clock className="w-2 h-2" />
                              {event.year < 0 ? `${Math.abs(event.year)} BCE` : `${event.year} AD`} • {event.month}/{event.day} • {event.hour.toString().padStart(2, '0')}:{event.minute.toString().padStart(2, '0')}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4 pt-4">
                    <button
                      onClick={reset}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-semibold group"
                    >
                      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                      Recalibrate
                    </button>
                    <button
                      onClick={() => {
                        setTargetYear(2026);
                        handleTravel();
                      }}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-purple-600 hover:bg-purple-500 transition-all text-sm font-semibold shadow-lg shadow-purple-500/20"
                    >
                      <History className="w-4 h-4" />
                      Return to Present
                    </button>
                    <button
                      onClick={handleToggleBlueprint}
                      className="flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-semibold group"
                    >
                      <FileText className="w-4 h-4 text-purple-400" />
                      Technical Schematics
                    </button>
                  </div>
                </div>

                <div className="relative aspect-video rounded-3xl overflow-hidden border border-white/10 bg-black/40 group">
                  {/* HUD Overlays */}
                  <div className="absolute inset-0 z-10 pointer-events-none">
                    <div className="absolute top-4 left-4 flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <div className="w-1 h-1 bg-purple-500 rounded-full animate-pulse" />
                        <span className="text-[8px] font-mono text-purple-400/60 uppercase tracking-widest">Signal Strength: 98%</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-1 h-1 bg-purple-500 rounded-full animate-pulse" />
                        <span className="text-[8px] font-mono text-purple-400/60 uppercase tracking-widest">Temporal Sync: Locked</span>
                      </div>
                    </div>
                    
                    <div className="absolute top-4 right-4 text-[8px] font-mono text-white/20 uppercase text-right">
                      Sector: {locationMode === 'earth' ? 'Sol-3' : 'Deep Space'}<br />
                      Grid: {coords.lat.toFixed(2)} / {coords.lng.toFixed(2)}
                    </div>

                    <div className="absolute inset-0 border-[20px] border-transparent border-t-white/5 border-b-white/5" />
                    <div className="absolute top-1/2 left-4 -translate-y-1/2 w-1 h-24 bg-white/5 rounded-full" />
                    <div className="absolute top-1/2 right-4 -translate-y-1/2 w-1 h-24 bg-white/5 rounded-full" />
                  </div>

                  {destinationVideo ? (
                    destinationVideo.startsWith('data:image') ? (
                      <img 
                        src={destinationVideo} 
                        alt="Destination" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <video 
                        src={destinationVideo} 
                        autoPlay 
                        loop 
                        muted 
                        className="w-full h-full object-cover"
                      />
                    )
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-white/20 space-y-4">
                      <Video className="w-12 h-12" />
                      <p className="text-xs font-mono uppercase tracking-widest">Visual Feed Offline</p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-6">
                    <div className="flex items-center gap-2 text-[10px] font-mono text-white/60">
                      <Eye className="w-3 h-3" />
                      TEMPORAL VIEWPORT ACTIVE
                    </div>
                  </div>
                </div>

                {/* Visual Controls & Gallery */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-white/40">
                      <Video className="w-4 h-4" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Temporal Captures</span>
                    </div>
                    <button
                      onClick={handleGenerateNewVisual}
                      disabled={isGeneratingNewVisual}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-400 text-[10px] font-bold uppercase tracking-wider hover:bg-purple-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isGeneratingNewVisual ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Zap className="w-3 h-3" />
                      )}
                      {isGeneratingNewVisual ? "Capturing..." : "New Capture"}
                    </button>
                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                    {visualGallery.map((visual, idx) => (
                      <motion.button
                        key={idx}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        onClick={() => setDestinationVideo(visual)}
                        className={cn(
                          "relative w-24 aspect-video rounded-xl overflow-hidden border-2 shrink-0 transition-all",
                          destinationVideo === visual ? "border-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.4)]" : "border-white/10 hover:border-white/30"
                        )}
                      >
                        {visual.startsWith('data:image') || visual.includes('picsum') ? (
                          <img src={visual} alt={`Capture ${idx}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <video src={visual} className="w-full h-full object-cover" muted />
                        )}
                        {destinationVideo === visual && (
                          <div className="absolute inset-0 bg-purple-500/20 flex items-center justify-center">
                            <Eye className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </motion.button>
                    ))}
                    {visualGallery.length === 0 && (
                      <div className="w-full py-8 text-center border-2 border-dashed border-white/5 rounded-2xl">
                        <p className="text-[10px] font-mono text-white/20 uppercase tracking-widest">No captures available</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Technical Schematics Modal */}
      <AnimatePresence>
        {showBlueprint && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="max-w-3xl w-full bg-[#141414] border border-white/20 rounded-[2rem] overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
            >
              {/* Header - Recipe 1 style */}
              <div className="p-6 border-bottom border-white/10 flex items-center justify-between bg-white/5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-purple-400">
                    <Cpu className="w-5 h-5" />
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em]">System Schematics</h3>
                  </div>
                  <p className="text-[10px] font-mono text-white/40 uppercase">Project: Chronos Gate • Build v4.2.0-Alpha</p>
                </div>
                <button 
                  onClick={() => setShowBlueprint(false)}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                {isGeneratingBlueprint ? (
                  <div className="h-64 flex flex-col items-center justify-center space-y-4">
                    <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                    <p className="text-[10px] font-mono text-purple-400 uppercase tracking-widest animate-pulse">Accessing Encrypted Schematics...</p>
                  </div>
                ) : blueprint && (
                  <div className="grid md:grid-cols-2 gap-8">
                    {/* Power Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/40 border-b border-white/5 pb-2">
                        <Zap className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Energy Requirements</span>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <p className="text-sm font-mono text-purple-300 leading-relaxed">{blueprint.power}</p>
                      </div>
                    </div>

                    {/* Materials Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/40 border-b border-white/5 pb-2">
                        <Layers className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Exotic Materials</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {blueprint.materials.map((mat, i) => (
                          <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/10">
                            <div className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                            <span className="text-xs text-white/70">{mat}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Mechanism Section */}
                    <div className="md:col-span-2 space-y-4">
                      <div className="flex items-center gap-2 text-white/40 border-b border-white/5 pb-2">
                        <Activity className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Displacement Mechanism</span>
                      </div>
                      <div className="p-6 bg-white/5 rounded-2xl border border-white/10 relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-10">
                          <InfinityIcon className="w-24 h-24" />
                        </div>
                        <p className="text-sm text-white/80 leading-relaxed relative z-10 font-serif italic">
                          {blueprint.mechanism}
                        </p>
                      </div>
                    </div>

                    {/* Safety Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/40 border-b border-white/5 pb-2">
                        <Shield className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Containment & Safety</span>
                      </div>
                      <div className="p-4 bg-amber-500/5 rounded-2xl border border-amber-500/20">
                        <p className="text-xs text-amber-200/70 leading-relaxed">{blueprint.safety}</p>
                      </div>
                    </div>

                    {/* Maintenance Section */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-white/40 border-b border-white/5 pb-2">
                        <Clock className="w-4 h-4" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">Maintenance Cycle</span>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                        <p className="text-xs text-white/60 leading-relaxed">{blueprint.maintenance}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-white/10 bg-black/40 text-center">
                <p className="text-[8px] font-mono text-white/20 uppercase tracking-[0.5em]">
                  Confidential • Unauthorized Reproduction Prohibited by Temporal Law
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decorative HUD Elements */}
      <div className="fixed bottom-8 left-8 z-20 pointer-events-none opacity-40">
        <div className="flex items-center gap-4 text-[10px] font-mono">
          <div className="flex items-center gap-2">
            <div className={cn("w-2 h-2 rounded-full", hasApiKey ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]")} />
            <span>PAID KEY: {hasApiKey ? 'ACTIVE' : 'MISSING'}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <span>FREE KEY: ACTIVE</span>
          </div>
        </div>
      </div>

      <div className="fixed top-8 left-8 z-20 pointer-events-none opacity-20">
        <div className="text-[10px] font-mono space-y-1">
          <div>LAT: {coords.lat.toFixed(4)}° N</div>
          <div>LONG: {coords.lng.toFixed(4)}° W</div>
          <div>ALT: 452.1m</div>
          <div>XR: READY</div>
        </div>
      </div>
      <div className="fixed bottom-8 right-8 z-20 pointer-events-none opacity-20">
        <div className="text-[10px] font-mono text-right space-y-1">
          <div>FLUX: 1.21 GW</div>
          <div>TEMP: 2.7K</div>
          <div>SYNC: {isTraveling ? 'LOCKING' : 'ACTIVE'}</div>
          <div>VIDEO: {destinationVideo ? 'BUFFERED' : 'IDLE'}</div>
        </div>
      </div>
    </div>
  );
}

