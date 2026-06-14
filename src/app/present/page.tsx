'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useSlides } from '@/context/SlidesContext';
import { useState } from 'react';

export default function PresentPage() {
  const { slides } = useSlides();
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  // True only after fullscreen is confirmed active — prevents false exit on navigation
  const canExitRef = useRef(false);

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, slides.length - 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  // Enter native fullscreen on mount, exit on unmount
  useEffect(() => {
    if (slides.length === 0) {
      router.replace('/');
      return;
    }

    canExitRef.current = false;
    document.documentElement.requestFullscreen().catch(() => {
      /* denied — continue without fullscreen */
    });

    return () => {
      canExitRef.current = false;
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (slides.length === 0) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') goNext();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') goPrev();
      if (e.key === 'Escape') router.push('/');
    }

    // Go back to main only after fullscreen was confirmed active and then exited
    function onFullscreenChange() {
      if (document.fullscreenElement) {
        canExitRef.current = true;
      } else if (canExitRef.current) {
        canExitRef.current = false;
        router.push('/');
      }
    }

    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [slides.length, goNext, goPrev, router]);

  if (slides.length === 0) return null;

  const current = slides[index];

  return (
    <div
      ref={containerRef}
      className='fixed inset-0 bg-black flex items-center justify-center'
    >
      <Image
        src={current.src}
        alt={current.name}
        fill
        className='object-contain'
        unoptimized
        priority
      />
    </div>
  );
}
