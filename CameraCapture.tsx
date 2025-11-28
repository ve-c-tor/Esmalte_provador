import React, { useRef, useState, useEffect } from 'react';
import { Camera, Upload, RefreshCw, Clipboard, Loader2 } from 'lucide-react';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string>('');
  const [isClipboardSupported, setIsClipboardSupported] = useState(false);

  useEffect(() => {
    if (navigator.clipboard && navigator.clipboard.read) {
        setIsClipboardSupported(true);
    }
  }, []);

  const startCamera = async () => {
    // Stop previous stream if it exists
    stopCamera();

    const preferredConstraints = { 
        video: { facingMode: 'environment' } 
    };
    const fallbackConstraints = { video: true };

    let mediaStream: MediaStream | null = null;

    try {
        mediaStream = await navigator.mediaDevices.getUserMedia(preferredConstraints);
    } catch (err) {
        console.warn("Câmera traseira não disponível, tentando câmera frontal.", err);
        try {
            mediaStream = await navigator.mediaDevices.getUserMedia(fallbackConstraints);
        } catch (finalErr) {
            console.error("Nenhuma câmera disponível.", finalErr);
            setError('Não foi possível acessar a câmera. Verifique as permissões e tente fazer upload ou colar uma imagem.');
            return;
        }
    }

    if (mediaStream) {
        setStream(mediaStream);
        if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
        }
        setError('');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const handlePasteClick = async () => {
    try {
        const clipboardItems = await navigator.clipboard.read();
        for (const item of clipboardItems) {
            if (item.types.some(type => type.startsWith('image/'))) {
                const blob = await item.getType(item.types.find(type => type.startsWith('image/'))!);
                const reader = new FileReader();
                reader.onload = (e) => {
                    if (typeof e.target?.result === 'string') onCapture(e.target.result);
                };
                reader.readAsDataURL(blob);
                return;
            }
        }
        alert("Nenhuma imagem encontrada na área de transferência.");
    } catch (err) {
        console.error(err);
        alert("Para colar, pressione Ctrl+V no teclado.");
    }
  };

  useEffect(() => {
    startCamera();
    
    const handlePaste = (e: ClipboardEvent) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                const blob = item.getAsFile();
                if (blob) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        if (typeof event.target?.result === 'string') {
                            onCapture(event.target.result);
                        }
                    };
                    reader.readAsDataURL(blob);
                }
            }
        }
    };

    window.addEventListener('paste', handlePaste);

    return () => {
        stopCamera();
        window.removeEventListener('paste', handlePaste);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const takePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        onCapture(dataUrl);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          onCapture(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto p-4 bg-white rounded-2xl shadow-xl">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Tire uma foto da sua mão</h2>
      
      {/* Reduced max-height to ensure buttons are visible on small screens */}
      <div className="relative w-full aspect-[3/4] max-h-[50vh] bg-gray-100 rounded-xl overflow-hidden mb-6 border-2 border-dashed border-gray-300">
        {!stream && !error && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
                <Loader2 className="animate-spin mb-3" size={32} />
                <p className="font-medium">Iniciando câmera...</p>
            </div>
        )}
        {error && <div className="absolute inset-0 flex items-center justify-center text-red-500 p-4 text-center">{error}</div>}
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          className={`w-full h-full object-cover ${!stream ? 'hidden' : ''}`}
        />
        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="flex flex-col gap-3 w-full">
        <div className="flex gap-4 w-full">
            {stream ? (
            <button 
                onClick={takePhoto}
                className="flex-1 bg-primary hover:bg-pink-600 text-white font-semibold py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95"
            >
                <Camera size={20} />
                Capturar
            </button>
            ) : (
            <button 
                onClick={startCamera}
                className="flex-1 bg-gray-800 text-white py-3 px-6 rounded-full flex items-center justify-center gap-2"
            >
                <RefreshCw size={20} /> Câmera
            </button>
            )}

            <label className="flex-1 bg-secondary text-pink-900 font-semibold py-3 px-6 rounded-full flex items-center justify-center gap-2 cursor-pointer hover:bg-pink-300 transition-all shadow-md active:scale-95 text-center">
            <Upload size={20} />
            Galeria
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
        </div>
        
        {isClipboardSupported && (
            <button 
                onClick={handlePasteClick}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-full flex items-center justify-center gap-2 transition-all"
            >
                <Clipboard size={18} />
                Colar (Clipboard)
            </button>
        )}
        
        {!isClipboardSupported && (
            <p className="text-sm text-gray-500 text-center mt-1 font-medium">
                Ou pressione <strong>Ctrl+V</strong> para colar
            </p>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
