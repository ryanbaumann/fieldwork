import React, { useRef, useState, useEffect } from 'react';
import { X, Camera, Upload } from 'lucide-react';
import { ViewType } from '../types';
import { processImageFile, downscaleDataUrl, ImageValidationError } from '../utils/image';

interface ImageUploadProps {
  view: ViewType;
  image: string | null;
  onUpload: (view: ViewType, base64: string) => void;
  onClear: (view: ViewType) => void;
  required?: boolean;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ view, image, onUpload, onClear, required }) => {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `${view}-photo-input`;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
    setCameraError(null);
  };

  useEffect(() => {
    let mounted = true;

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Camera API not available. Please ensure you are using HTTPS or localhost.');
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });

        if (mounted && isCameraOpen) {
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch((e) => console.error('Video play error:', e));
          }
        } else {
          stream.getTracks().forEach((track) => track.stop());
        }
      } catch (err: unknown) {
        console.warn('Camera access warning:', err);
        if (mounted) {
          const msg = err instanceof Error ? err.message : '';
          setCameraError(msg || 'Could not access camera. Please check permissions.');
        }
      }
    };

    if (isCameraOpen) {
      startCamera();
    }

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCameraOpen]);

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, 0, 0);

        const base64 = canvas.toDataURL('image/jpeg', 0.9);
        downscaleDataUrl(base64).then((processed) => onUpload(view, processed));
        stopCamera();
      }
    }
  };

  const handleFile = async (file: File) => {
    setUploadError(null);
    try {
      const processed = await processImageFile(file);
      onUpload(view, processed);
    } catch (err) {
      setUploadError(err instanceof ImageValidationError ? err.message : 'Could not process that image.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleFile(file);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!image && !isCameraOpen) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (image || isCameraOpen) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleFile(file);
    }
  };

  const viewLabel = view === 'front' ? 'Front portrait' : view === 'side' ? 'Side angle' : 'Back angle';

  const renderGuidanceOverlay = () => (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-40">
      <svg viewBox="0 0 200 200" className="w-full h-full p-8 text-white stroke-2 stroke-current fill-none" aria-hidden="true">
        {view === 'front' && <ellipse cx="100" cy="90" rx="45" ry="60" strokeDasharray="5,5" />}
        {view === 'side' && <path d="M 80,30 Q 130,30 130,90 Q 130,150 90,170" strokeDasharray="5,5" />}
        {view === 'back' && <path d="M 60,170 Q 50,150 50,100 Q 50,30 100,30 Q 150,30 150,100 Q 150,150 140,170" strokeDasharray="5,5" />}
      </svg>
      <div className="absolute bottom-4 left-0 right-0 text-center text-white text-xs font-semibold">
        {view === 'front' ? 'Center your face' : view === 'side' ? 'Turn to the side' : 'Turn around'}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex justify-between items-center gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          {viewLabel}
          {required && <span className="text-xs font-medium text-primary dark:text-primary-400">(required)</span>}
        </label>
        {image && (
          <button
            type="button"
            onClick={() => onClear(view)}
            aria-label={`Remove ${view} photo`}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950/40 transition-colors"
          >
            <X size={14} aria-hidden="true" /> Remove
          </button>
        )}
      </div>

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative overflow-hidden transition-colors w-full rounded-xl ${
          image || isCameraOpen
            ? 'aspect-[3/4] border-2 border-primary bg-slate-950'
            : `min-h-[176px] border-2 border-dashed ${
                isDragging
                  ? 'border-primary bg-primary-50/70 dark:bg-primary-950/30'
                  : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60'
              }`
        }`}
      >
        {/* State 1: Image Display */}
        {image && (
          <img
            src={image}
            alt={`${view} view`}
            className="w-full h-full object-cover"
          />
        )}

        {/* State 2: Camera Active */}
        {!image && isCameraOpen && (
          <div className="relative w-full h-full bg-slate-950">
            {cameraError ? (
              <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                <p className="text-white text-sm mb-4 bg-red-950/80 p-3 rounded-lg border border-red-700">{cameraError}</p>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-[44px] px-4 rounded-lg bg-slate-800 text-white text-sm font-semibold hover:bg-slate-700"
                >
                  Cancel camera
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover transform -scale-x-100"
                />
                {renderGuidanceOverlay()}
                <div className="absolute bottom-5 left-0 right-0 flex justify-center items-center gap-6 z-10 pointer-events-auto">
                  <button
                    type="button"
                    aria-label="Close camera"
                    onClick={stopCamera}
                    className="min-h-[44px] min-w-[44px] p-2.5 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white transition-colors"
                  >
                    <X size={22} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Capture ${view} photo`}
                    onClick={capturePhoto}
                    className="p-1.5 rounded-full border-4 border-white hover:scale-105 transition-transform shadow-md"
                  >
                    <div className="w-12 h-12 bg-white rounded-full" />
                  </button>
                  <div className="w-11" aria-hidden="true" />
                </div>
              </>
            )}
          </div>
        )}

        {/* State 3: Empty / Dropzone */}
        {!image && !isCameraOpen && (
          <div className="flex flex-col items-center justify-center min-h-[176px] p-4 gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex flex-col items-center justify-center text-center rounded-lg px-3 py-2 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 transition-colors w-full"
            >
              <Upload className="text-slate-600 dark:text-slate-300 mb-2" size={22} aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {required ? 'Drop a photo or click to upload' : `Add ${view} photo`}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                JPG, PNG, or WebP
              </span>
            </button>

            <div className={`flex gap-2 w-full ${required ? 'max-w-xs flex-row' : 'flex-col sm:flex-row'}`}>
              <button
                type="button"
                aria-label={`Upload ${view} photo`}
                onClick={() => inputRef.current?.click()}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <Upload size={14} aria-hidden="true" />
                <span>Upload</span>
              </button>
              <button
                type="button"
                aria-label={`Use camera for ${view} photo`}
                onClick={() => setIsCameraOpen(true)}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-primary-50 border border-primary-200 text-primary-700 hover:bg-primary-100 dark:bg-primary-950/60 dark:border-primary-800 dark:text-primary-300 dark:hover:bg-primary-900/50 transition-colors"
              >
                <Camera size={14} aria-hidden="true" />
                <span>Camera</span>
              </button>
            </div>
          </div>
        )}

        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {uploadError && (
        <p className="px-1 text-xs font-medium text-red-700 dark:text-red-300" role="alert">
          {uploadError}
        </p>
      )}
    </div>
  );
};
