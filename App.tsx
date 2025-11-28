import React, { useState, useRef } from 'react';
import { AppState, NailColorRecommendation } from './types';
import CameraCapture from './components/CameraCapture';
import VirtualTryOn from './components/VirtualTryOn';
import RealProducts from './components/RealProducts';
import { analyzeSkinToneAndSuggestColors, getColorFromQuery } from './services/geminiService';
import { Loader2, Sparkles, ChevronLeft, Palette, Camera, Search, ArrowRight } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.HOME);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  
  // Data State
  const [recommendations, setRecommendations] = useState<NailColorRecommendation[]>([]);
  const [selectedColor, setSelectedColor] = useState<NailColorRecommendation | null>(null);
  
  // UI State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<NailColorRecommendation | null>(null);

  const handleCapture = async (imageData: string) => {
    setCapturedImage(imageData);
    
    // If we already have a search result, skip skin analysis and go straight to try-on
    if (searchResult) {
      setAppState(AppState.TRY_ON);
      setSelectedColor(searchResult);
      // We clear recommendations so the UI focuses on the searched color
      setRecommendations([searchResult]); 
      return;
    }

    // Otherwise, do the AI Analysis
    setAppState(AppState.ANALYZING);
    setIsAnalyzing(true);
    
    try {
      const colors = await analyzeSkinToneAndSuggestColors(imageData);
      setRecommendations(colors);
      if (colors.length > 0) {
        setSelectedColor(colors[0]);
      }
      setAppState(AppState.TRY_ON);
    } catch (error) {
      alert("Erro ao analisar imagem. Tente novamente.");
      setAppState(AppState.CAMERA);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchResult(null); // Clear previous results
    try {
      const result = await getColorFromQuery(searchQuery);
      if (result) {
        setSearchResult(result);
        setSelectedColor(result); // Set as selected for product fetching
      } else {
        alert("Não consegui identificar essa cor. Tente algo como 'Vermelho Escuro' ou 'Marsala'.");
      }
    } catch (error) {
      console.error(error);
      alert("Erro na busca.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleReset = () => {
    setCapturedImage(null);
    setRecommendations([]);
    setSelectedColor(null);
    setSearchResult(null);
    setSearchQuery('');
    setAppState(AppState.HOME);
  };

  // --- Screens ---

  const renderHome = () => (
    <div className="flex flex-col min-h-[100dvh] bg-white">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-pink-50 to-white">
        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center shadow-lg shadow-pink-200 mb-6 transform -rotate-3">
          <Sparkles className="text-white w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2 tracking-tight">
          NailGlow <span className="text-primary">AI</span>
        </h1>
        <p className="text-gray-600 mb-8 max-w-xs mx-auto leading-relaxed">
          Seu personal stylist de unhas. Encontre produtos reais e prove virtualmente.
        </p>

        <div className="w-full max-w-sm space-y-4">
          <button 
            onClick={() => setAppState(AppState.SEARCH)}
            className="w-full bg-white border-2 border-primary text-primary font-bold py-4 px-6 rounded-2xl shadow-sm hover:bg-pink-50 transition-all flex items-center justify-between group"
          >
            <span className="flex items-center gap-3">
              <Search size={20} />
              Buscar Esmalte
            </span>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>

          <button 
            onClick={() => setAppState(AppState.CAMERA)}
            className="w-full bg-primary text-white font-bold py-4 px-6 rounded-2xl shadow-lg shadow-pink-200 hover:bg-pink-600 transition-all flex items-center justify-between group"
          >
             <span className="flex items-center gap-3">
              <Sparkles size={20} />
              Recomendação IA
            </span>
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
        <p className="mt-8 text-xs text-gray-400">Powered by Gemini</p>
      </div>
    </div>
  );

  const renderSearch = () => (
    <div className="min-h-[100dvh] bg-gray-50 flex flex-col">
      <div className="bg-white p-4 shadow-sm flex items-center gap-2 sticky top-0 z-10">
        <button onClick={handleReset} className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-full">
          <ChevronLeft size={24} />
        </button>
        <h2 className="font-semibold text-gray-800">Buscar Cor</h2>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <form onSubmit={handleSearch} className="mb-6">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ex: Marsala, Azul Bebê, Glitter..."
              className="w-full p-4 pl-12 rounded-xl border border-gray-200 shadow-sm focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-lg"
              autoFocus
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <button 
              type="submit"
              disabled={isSearching || !searchQuery}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary text-white p-2 rounded-lg disabled:opacity-50"
            >
              {isSearching ? <Loader2 size={20} className="animate-spin" /> : <ArrowRight size={20} />}
            </button>
          </div>
        </form>

        {searchResult && (
          <div className="animate-fade-in space-y-6">
            {/* Color Result Card */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center text-center">
              <div 
                className="w-24 h-24 rounded-full shadow-inner mb-4 border-4 border-white ring-1 ring-gray-100"
                style={{ backgroundColor: searchResult.hex }}
              />
              <h3 className="text-2xl font-bold text-gray-900">{searchResult.name}</h3>
              <p className="text-gray-500 mb-2 font-mono text-sm">{searchResult.hex}</p>
              <p className="text-gray-600 text-sm max-w-xs">{searchResult.description}</p>
              
              <button 
                onClick={() => setAppState(AppState.CAMERA)}
                className="mt-6 w-full bg-gray-900 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-lg hover:bg-gray-800 transition-all active:scale-95"
              >
                <Camera size={18} />
                Provar na Minha Mão
              </button>
            </div>

            {/* Real Products Section */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
              <RealProducts 
                colorName={searchResult.name} 
                colorDescription={searchResult.description} 
                colorHex={searchResult.hex}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderAnalyzing = () => (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-white">
      <div className="relative">
        <div className="absolute inset-0 bg-pink-100 rounded-full animate-ping opacity-75"></div>
        <div className="relative bg-white p-4 rounded-full shadow-lg">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
      </div>
      <h2 className="mt-8 text-xl font-semibold text-gray-800">Analisando seu tom de pele...</h2>
      <p className="text-gray-500 mt-2">Nossa IA está escolhendo as melhores cores.</p>
    </div>
  );

  const renderTryOn = () => (
    <div className="min-h-[100dvh] bg-gray-50 flex flex-col md:flex-row h-[100dvh] overflow-hidden">
      
      {/* Navigation Header for Mobile */}
      <div className="md:hidden bg-white p-3 shadow-sm flex items-center justify-between z-20 shrink-0">
         <button onClick={handleReset} className="flex items-center gap-1 text-gray-600 font-medium">
            <ChevronLeft size={20} /> Início
         </button>
         <span className="font-bold text-gray-800">Provador</span>
         <div className="w-16"></div> 
      </div>

      {/* Main Content Area (Canvas) */}
      <div className="flex-1 relative bg-gray-100 flex items-center justify-center overflow-hidden">
         {/* Desktop Back Button */}
        <button 
          onClick={handleReset} 
          className="hidden md:flex absolute top-4 left-4 z-20 bg-white/90 p-3 rounded-full shadow hover:bg-white transition-all text-gray-700"
          aria-label="Voltar ao início"
        >
          <ChevronLeft size={24} />
        </button>

        <div className="w-full h-full flex items-center justify-center p-4">
          {capturedImage && selectedColor && (
            <VirtualTryOn imageSrc={capturedImage} selectedColor={selectedColor} />
          )}
        </div>
      </div>

      {/* Bottom Sheet / Side Panel */}
      <div className="w-full md:w-[400px] bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.1)] md:shadow-[-4px_0_20px_rgba(0,0,0,0.05)] z-30 flex flex-col rounded-t-3xl md:rounded-none max-h-[45vh] md:max-h-screen">
        
        {/* Drag Handle for mobile visual cue */}
        <div className="w-full flex justify-center pt-3 pb-1 md:hidden">
            <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
        </div>

        {/* Color Palette (Only if we have multiple recommendations) */}
        {recommendations.length > 1 && (
           <div className="p-4 border-b border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                    <Palette className="text-primary" size={16} />
                    <h2 className="text-sm font-bold text-gray-900">Outras Sugestões</h2>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar snap-x">
                    {recommendations.map((rec, idx) => (
                        <button
                            key={idx}
                            onClick={() => setSelectedColor(rec)}
                            className={`flex-shrink-0 snap-center flex flex-col items-center gap-1 transition-all ${selectedColor?.hex === rec.hex ? 'scale-105 opacity-100' : 'opacity-60 hover:opacity-100'}`}
                            aria-label={`Selecionar cor ${rec.name}`}
                        >
                            <div 
                                className={`w-10 h-10 rounded-full shadow-sm border-2 ${selectedColor?.hex === rec.hex ? 'border-primary' : 'border-transparent'}`}
                                style={{ backgroundColor: rec.hex }}
                            />
                        </button>
                    ))}
                </div>
           </div>
        )}

        {/* Selected Color Details */}
        <div className="flex-1 overflow-y-auto p-6 pt-2 no-scrollbar">
            {selectedColor && (
                <div className="animate-fade-in">
                    <div className="mb-6 text-center md:text-left">
                        <div className="flex flex-col md:flex-row items-center gap-3 mb-2">
                            <div className="w-6 h-6 rounded-full border border-gray-200 md:hidden" style={{backgroundColor: selectedColor.hex}}></div>
                            <h3 className="text-xl font-bold text-gray-900">{selectedColor.name}</h3>
                        </div>
                        <p className="text-sm text-gray-500 mb-2 uppercase tracking-wider font-semibold">{selectedColor.hex}</p>
                        <p className="text-gray-600 text-sm leading-relaxed bg-pink-50/50 p-3 rounded-xl border border-pink-100/50">
                           {selectedColor.reason}
                        </p>
                    </div>

                    <div className="border-t border-gray-100 pt-4">
                        <RealProducts 
                            colorName={selectedColor.name} 
                            colorDescription={selectedColor.description}
                            colorHex={selectedColor.hex}
                        />
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="font-sans text-gray-900 bg-gray-50 h-[100dvh] w-full overflow-hidden">
      {appState === AppState.HOME && renderHome()}
      
      {appState === AppState.SEARCH && renderSearch()}

      {appState === AppState.CAMERA && (
        <div className="h-full flex flex-col bg-black">
            <div className="p-4 flex items-center bg-black text-white z-10 shrink-0">
                <button onClick={() => setAppState(searchResult ? AppState.SEARCH : AppState.HOME)} className="p-2">
                    <ChevronLeft />
                </button>
                <h1 className="ml-2 font-semibold">Tirar Foto da Mão</h1>
            </div>
            <div className="flex-1 overflow-y-auto bg-black w-full">
                <div className="min-h-full flex flex-col p-4">
                   <div className="m-auto w-full flex justify-center">
                       <CameraCapture onCapture={handleCapture} />
                   </div>
                </div>
            </div>
        </div>
      )}
      
      {appState === AppState.ANALYZING && renderAnalyzing()}
      
      {appState === AppState.TRY_ON && renderTryOn()}
    </div>
  );
};

export default App;