
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { geminiService } from './services/geminiService';
import { VoiceName } from './types';
import { decodeBase64, decodePCMToAudioBuffer, createWavBlob } from './utils/audioUtils';

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isRefining, setIsRefining] = useState<boolean>(false);
  const [voice, setVoice] = useState<VoiceName>(VoiceName.KORE);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
  };

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  };

  const handleRefine = async () => {
    if (!text.trim()) return;
    setIsRefining(true);
    setError(null);
    try {
      const refined = await geminiService.refineText(text);
      setText(refined);
    } catch (err: any) {
      setError("Failed to refine text. Please check your connection.");
    } finally {
      setIsRefining(false);
    }
  };

  const handleConvert = async () => {
    if (!text.trim()) return;
    setIsProcessing(true);
    setError(null);
    
    // Stop any existing playback
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
    }

    try {
      const ctx = initAudioContext();
      const base64Audio = await geminiService.textToSpeech(text, voice);
      const rawData = decodeBase64(base64Audio);
      
      // For playback
      const audioBuffer = await decodePCMToAudioBuffer(rawData, ctx);
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.start();
      sourceNodeRef.current = source;

      // For download
      const wavBlob = createWavBlob(rawData);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      const url = URL.createObjectURL(wavBlob);
      setAudioUrl(url);

    } catch (err: any) {
      setError("Speech synthesis failed. Check your API key or text length.");
      console.error(err);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `speech_${Date.now()}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-5xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
            VoxStream AI
          </h1>
          <p className="text-slate-400 mt-2">Professional Grade Text-to-Speech Studio</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-slate-300">Voice Profile:</span>
          <select 
            value={voice}
            onChange={(e) => setVoice(e.target.value as VoiceName)}
            className="bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          >
            <option value={VoiceName.KORE}>Kore (Bold Female)</option>
            <option value={VoiceName.PUCK}>Puck (Playful Female)</option>
            <option value={VoiceName.ZEPHYR}>Zephyr (Neutral)</option>
            <option value={VoiceName.CHARON}>Charon (Authoritative)</option>
            <option value={VoiceName.FENRIR}>Fenrir (Bold Male)</option>
          </select>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-8 mb-24">
        {/* Editor Area */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="relative group">
            <textarea
              className="w-full h-96 p-6 bg-slate-900 border border-slate-800 rounded-2xl text-lg text-slate-100 placeholder-slate-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all resize-none shadow-2xl"
              placeholder="Type or paste your text here for unlimited word conversion..."
              value={text}
              onChange={handleTextChange}
            />
            <div className="absolute bottom-4 right-6 text-sm text-slate-500">
              {text.length} characters
            </div>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handleRefine}
              disabled={isRefining || !text.trim()}
              className="flex-1 min-w-[150px] py-4 px-6 bg-slate-800 hover:bg-slate-700 text-blue-400 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed border border-blue-500/20 shadow-lg"
            >
              {isRefining ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-400"></div>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
              )}
              {isRefining ? "Enhancing..." : "Generate Better Information"}
            </button>
            
            <button
              onClick={handleConvert}
              disabled={isProcessing || !text.trim()}
              className="flex-1 min-w-[150px] py-4 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-blue-500/20"
            >
              {isProcessing ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              )}
              {isProcessing ? "Synthesizing..." : "Convert to Speech"}
            </button>
          </div>
          
          {error && (
            <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-xl text-red-400 text-sm animate-pulse">
              {error}
            </div>
          )}
        </div>

        {/* Sidebar Info & Recent */}
        <div className="flex flex-col gap-6">
          <section className="p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
            <h3 className="text-xl font-semibold mb-4 text-slate-200 flex items-center gap-2">
              <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
              Pro Studio Features
            </h3>
            <ul className="space-y-4 text-slate-400 text-sm">
              <li className="flex gap-3">
                <span className="text-blue-500">✔</span>
                <span><strong>High-Fidelity:</strong> Studio-grade 24kHz audio synthesis.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-blue-500">✔</span>
                <span><strong>AI Refinement:</strong> Polish text with the "Generate Better Info" button.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-blue-500">✔</span>
                <span><strong>Format:</strong> Professional WAV exports ready for video editing.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-blue-500">✔</span>
                <span><strong>Voices:</strong> Natural female & male profiles including 'Kore Bold'.</span>
              </li>
            </ul>
          </section>

          <section className="p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
            <h3 className="text-xl font-semibold mb-4 text-slate-200">Audio Preview</h3>
            {audioUrl ? (
              <div className="space-y-4">
                <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex items-center justify-between">
                  <span className="text-xs text-slate-400 truncate max-w-[150px]">Last conversion result</span>
                  <button 
                    onClick={downloadAudio}
                    className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Download
                  </button>
                </div>
                <audio controls src={audioUrl} className="w-full h-10 filter invert opacity-80" />
              </div>
            ) : (
              <div className="h-24 flex items-center justify-center border-2 border-dashed border-slate-800 rounded-xl text-slate-600 text-sm italic">
                No audio generated yet
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Floating Action Bar (Sticky Footer) */}
      <footer className="fixed bottom-0 left-0 right-0 p-4 bg-slate-950/80 backdrop-blur-md border-t border-slate-800 flex justify-center z-50">
        <div className="w-full max-w-5xl flex items-center justify-between gap-4">
          <div className="hidden md:flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${isProcessing ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`}></div>
            <span className="text-xs font-mono text-slate-500 uppercase tracking-widest">
              {isProcessing ? 'System Processing...' : 'Ready for Input'}
            </span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setText('')}
              className="px-6 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all text-sm font-medium"
            >
              Clear Workspace
            </button>
            <button 
              onClick={handleConvert}
              disabled={isProcessing || !text.trim()}
              className="px-8 py-2 bg-white text-black font-bold rounded-lg hover:bg-blue-50 transition-all disabled:opacity-50"
            >
              Generate Audio
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
