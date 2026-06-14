'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useSlides, Slide } from '@/context/SlidesContext';

async function pdfToImageSlides(file: File): Promise<Slide[]> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const slides: Slide[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const viewport = page.getViewport({ scale: 2 });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;

    await page.render({ canvasContext: ctx, canvas, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/png');
    slides.push({
      id: `${file.name}-page-${pageNum}-${Date.now()}`,
      src: dataUrl,
      name: `${file.name} \u2013 page ${pageNum}`,
    });
  }

  return slides;
}

function imageFileToSlide(file: File): Slide {
  return {
    id: `${file.name}-${Date.now()}-${Math.random()}`,
    src: URL.createObjectURL(file),
    name: file.name,
  };
}

export default function HomePage() {
  const { slides, setSlides } = useSlides();
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setLoading(true);

    const newSlides: Slide[] = [];

    for (const file of Array.from(files)) {
      if (file.type === 'application/pdf') {
        const pages = await pdfToImageSlides(file);
        newSlides.push(...pages);
      } else if (file.type.startsWith('image/')) {
        newSlides.push(imageFileToSlide(file));
      }
    }

    setSlides((prev) => [...prev, ...newSlides]);
    setLoading(false);
  }

  function moveUp(index: number) {
    if (index === 0) return;
    setSlides((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  function moveDown(index: number) {
    setSlides((prev) => {
      if (index === prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }

  function removeSlide(index: number) {
    setSlides((prev) => prev.filter((_, i) => i !== index));
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    handleFiles(e.dataTransfer.files);
  }

  return (
    <main className='min-h-screen bg-background p-8'>
      <div className='max-w-3xl mx-auto flex flex-col gap-6'>
        <h1 className='text-3xl font-bold tracking-tight'>Presentation App</h1>

        {/* Upload area */}
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className='border-2 border-dashed border-muted-foreground/40 rounded-xl p-12 text-center cursor-pointer hover:bg-muted/40 transition-colors'
        >
          <p className='text-muted-foreground text-sm'>
            Click or drag &amp; drop images (PNG, JPG, WEBP) or PDF files here
          </p>
          <input
            ref={fileInputRef}
            type='file'
            multiple
            accept='image/*,.pdf'
            className='hidden'
            onChange={(e) => handleFiles(e.target.files)}
          />
        </div>

        {loading && (
          <p className='text-sm text-muted-foreground text-center animate-pulse'>
            Processing files&hellip;
          </p>
        )}

        {/* Slide list */}
        {slides.length > 0 && (
          <div className='flex flex-col gap-3'>
            <div className='flex items-center justify-between'>
              <span className='text-sm text-muted-foreground'>
                {slides.length} slide{slides.length !== 1 ? 's' : ''}
              </span>
              <Button
                size='sm'
                variant='destructive'
                onClick={() => setSlides([])}
              >
                Clear all
              </Button>
            </div>

            {slides.map((slide, index) => (
              <Card key={slide.id} className='overflow-hidden'>
                <CardContent className='flex items-center gap-4 p-3'>
                  {/* Order number */}
                  <span className='text-muted-foreground font-mono text-sm w-6 text-center shrink-0'>
                    {index + 1}
                  </span>

                  {/* Thumbnail */}
                  <div className='relative w-24 h-14 shrink-0 rounded overflow-hidden bg-muted'>
                    <Image
                      src={slide.src}
                      alt={slide.name}
                      fill
                      className='object-cover'
                      unoptimized
                    />
                  </div>

                  {/* Name */}
                  <span className='flex-1 text-sm truncate'>{slide.name}</span>

                  {/* Reorder controls */}
                  <div className='flex flex-col gap-1 shrink-0'>
                    <Button
                      size='icon'
                      variant='ghost'
                      className='h-7 w-7'
                      disabled={index === 0}
                      onClick={() => moveUp(index)}
                      aria-label='Move up'
                    >
                      ▲
                    </Button>
                    <Button
                      size='icon'
                      variant='ghost'
                      className='h-7 w-7'
                      disabled={index === slides.length - 1}
                      onClick={() => moveDown(index)}
                      aria-label='Move down'
                    >
                      ▼
                    </Button>
                  </div>

                  <Button
                    size='icon'
                    variant='ghost'
                    className='h-7 w-7 text-destructive hover:text-destructive shrink-0'
                    onClick={() => removeSlide(index)}
                    aria-label='Remove slide'
                  >
                    &#x2715;
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Start button */}
        {slides.length > 0 && (
          <Button
            size='lg'
            className='w-full text-lg py-6'
            onClick={() => router.push('/present')}
          >
            Start Presentation
          </Button>
        )}
      </div>
    </main>
  );
}
