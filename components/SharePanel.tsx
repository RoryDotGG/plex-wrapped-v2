import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { SCENES, type Scene } from '../lib';
import type { WrappedV2 } from '../types';
import { renderSharePoster } from './sharePoster';

export const SharePanel = ({ data, scene, onReplay }: { data: WrappedV2; scene: Scene; onReplay: () => void }) => {
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let url = '';
    let cancelled = false;
    renderSharePoster(data, SCENES.ink)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setImage({ blob, url });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [data]);

  const fileName = `plex-wrapped-${data.year}.png`;
  const save = () => {
    if (!image) return;
    const a = document.createElement('a');
    a.href = image.url;
    a.download = fileName;
    a.click();
    setStatus('Saved');
  };
  const share = async () => {
    if (!image) return;
    const file = new File([image.blob], fileName, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: `My ${data.year} on Plex` });
      } catch {
        // The share sheet was dismissed.
      }
      return;
    }
    save();
  };

  const button = 'rounded-full px-5 py-3 font-display text-base font-bold transition-transform active:scale-95';
  return (
    <>
      <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] opacity-75">That's a wrap</div>
      <h2 className="mt-2 font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.02em]">Show them your year</h2>
      <div className="my-auto flex justify-center py-4">
        {image ? (
          <motion.img src={image.url} alt={`Your ${data.year} share image: ${data.persona.name}`} className="max-h-[52vh] rounded-2xl shadow-[0_30px_80px_-15px_rgba(0,0,0,0.6)]" style={{ aspectRatio: '9 / 16' }} initial={{ y: 40, rotate: -4, opacity: 0 }} animate={{ y: 0, rotate: -2, opacity: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} />
        ) : (
          <div className="flex aspect-[9/16] h-[52vh] items-center justify-center rounded-2xl font-mono text-xs uppercase tracking-widest" style={{ background: 'var(--soft)' }}>
            {failed ? 'Could not draw the image' : 'Drawing…'}
          </div>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2.5" data-interactive>
        <button type="button" className={button} style={{ background: scene.fg, color: scene.bg }} onClick={share} disabled={!image}>
          Share
        </button>
        <button type="button" className={button} style={{ background: 'var(--soft)' }} onClick={save} disabled={!image}>
          Save image
        </button>
        <button type="button" className={button} style={{ boxShadow: `inset 0 0 0 2px ${scene.fg}` }} onClick={onReplay}>
          Replay
        </button>
      </div>
      <div className="mt-2 h-4 text-center font-mono text-[11px] opacity-70" aria-live="polite">
        {status}
      </div>
    </>
  );
};
