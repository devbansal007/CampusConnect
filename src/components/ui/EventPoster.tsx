import { useState } from 'react';
import { Calendar } from 'lucide-react';

interface EventPosterProps {
  src: string;
  alt: string;
  category: string;
  className?: string;
}

export function EventPoster({ src, alt, category, className = '' }: EventPosterProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#151A2B] via-[#101626] to-[#080B16] p-6 text-center ${className}`}
      >
        <Calendar className="h-8 w-8 text-[#815BFF]" aria-hidden="true" />
        <span className="font-display text-sm font-semibold text-white">{category}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
