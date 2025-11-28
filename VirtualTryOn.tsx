import React, { useEffect, useState, useRef } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { applyNailPolish } from '../services/geminiService';
import { NailColorRecommendation } from '../types';

interface VirtualTryOnProps {
  imageSrc: string;
  selectedColor: NailColorRecommendation;
}

const VirtualTryOn: React.FC<VirtualTryOnProps> = ({ imageSrc, selectedColor }) => {
  const [generatedImage, setGeneratedImage] = useState<string | null>(imageSrc);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastGeneratedColorHex = useRef<string | null>(null);

  useEffect(() => {
    // Evita re-gerar a imagem se a cor selecionada for a mesma que a última gerada.
    if (!selectedColor || lastGeneratedColorHex.current === selectedColor.hex) {
      return;
    }

    const generateTryOn = async () => {
      setIsGenerating(true);
      setError(null);
      lastGeneratedColorHex.current = selectedColor.hex; // Marca a cor atual como "em processo"

      try {
        const result = await applyNailPolish(imageSrc, selectedColor.hex, selectedColor.name);
        if (result) {
          setGeneratedImage(result);
        } else {
          setError("Não foi possível gerar a pré-visualização. Tente outra cor.");
          setGeneratedImage(imageSrc);
        }
      } catch (err) {
        console.error(err);
        setError("Ocorreu um erro na IA. Por favor, tente novamente.");
        setGeneratedImage(imageSrc);
      } finally {
        setIsGenerating(false);
      }
    };

    generateTryOn();
  }, [selectedColor, imageSrc]);

  return (
    <div className="flex flex-col items-center w-full h-full justify-center">
       <div 
         className="relative w-full max-w-md mx-auto shadow-lg rounded-xl overflow-hidden bg-gray-100"
       >
          <img
            src={generatedImage || imageSrc}
            alt="Mão para prova virtual de esmalte"
            className={`w-full h-auto block transition-opacity duration-300 ${isGenerating ? 'opacity-50' : 'opacity-100'}`}
          />

          {isGenerating && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 text-white p-4 backdrop-blur-sm">
              <Loader2 className="animate-spin mb-3" size={32} />
              <p className="font-semibold text-center text-shadow">Aplicando cor com IA...</p>
              <p className="text-xs text-center opacity-80 mt-1">Isso pode levar alguns segundos</p>
            </div>
          )}

          {error && (
            <div className="absolute bottom-4 left-4 right-4 bg-red-600/90 text-white text-xs text-center p-2 rounded-lg shadow-lg">
              {error}
            </div>
          )}
       </div>
       
       <div className="mt-4 flex items-center justify-center w-full gap-2 px-4 text-center">
           <Sparkles size={16} className="text-primary" />
           <p className="text-sm text-gray-500">
             Resultado gerado por <strong>Inteligência Artificial</strong>
           </p>
       </div>
    </div>
  );
};

export default VirtualTryOn;