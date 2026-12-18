import React, { useState } from 'react';
import { Scissors } from 'lucide-react';

interface PresetImageProps {
  src: string;
  alt: string;
}

export const PresetImage: React.FC<PresetImageProps> = ({ src, alt }) => {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (error) {
    return (
      <div className="absolute inset-0 bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400">
        <Scissors size={28} aria-hidden="true" />
      </div>
    );
  }

  return (
    <>
      {!loaded && <div className="absolute inset-0 bg-slate-200 dark:bg-slate-800 animate-pulse" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
      />
    </>
  );
};
