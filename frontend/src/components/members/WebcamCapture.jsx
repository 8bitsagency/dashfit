import { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, X, RotateCcw, Check } from 'lucide-react';

export default function WebcamCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [captured, setCaptured] = useState(null);
  const [error, setError] = useState('');

  const startCamera = useCallback(async () => {
    setError('');
    setCaptured(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setReady(true);
        };
      }
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        setError('Permiso de cámara denegado. Habilita el acceso a la cámara en tu navegador.');
      } else if (err.name === 'NotFoundError') {
        setError('No se encontró una cámara conectada.');
      } else {
        setError('No se pudo acceder a la cámara.');
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setReady(false);
  }, []);

  useEffect(() => {
    startCamera();
    return stopCamera;
  }, [startCamera, stopCamera]);

  const takePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCaptured(dataUrl);
    stopCamera();
  };

  const retake = () => {
    setCaptured(null);
    startCamera();
  };

  const confirm = () => {
    if (!captured) return;
    // Convert data URL to File
    const arr = captured.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    const u8arr = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i);
    const file = new File([u8arr], `webcam-${Date.now()}.jpg`, { type: mime });
    onCapture(file, captured);
  };

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60]">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-5 py-3 border-b bg-gray-50 rounded-t-xl">
          <div className="flex items-center gap-2">
            <Camera size={18} className="text-primary-600" />
            <h3 className="font-bold text-gray-700">Capturar Foto</h3>
          </div>
          <button onClick={handleClose} className="p-1.5 hover:bg-gray-200 rounded-lg">
            <X size={18} />
          </button>
        </div>

        <div className="p-4">
          {error ? (
            <div className="text-center py-10">
              <p className="text-red-500 text-sm mb-4">{error}</p>
              <button onClick={startCamera}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700">
                Reintentar
              </button>
            </div>
          ) : (
            <div className="relative rounded-lg overflow-hidden bg-black aspect-[4/3]">
              {captured ? (
                <img src={captured} alt="Captura" className="w-full h-full object-cover" />
              ) : (
                <>
                  <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                  {!ready && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <p className="text-white text-sm">Iniciando cámara...</p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {!error && (
          <div className="flex items-center justify-center gap-3 px-4 pb-4">
            {captured ? (
              <>
                <button onClick={retake}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700">
                  <RotateCcw size={16} /> Repetir
                </button>
                <button onClick={confirm}
                  className="flex items-center gap-2 px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-medium">
                  <Check size={16} /> Usar esta foto
                </button>
              </>
            ) : (
              <button onClick={takePhoto} disabled={!ready}
                className="flex items-center gap-2 px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium disabled:opacity-50">
                <Camera size={18} /> Capturar
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
