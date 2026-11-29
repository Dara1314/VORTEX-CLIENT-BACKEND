import React, { useEffect, useRef, useState } from 'react';
import { SkinViewer, WalkingAnimation, IdleAnimation } from 'skinview3d';
import { RotateCw, Play, Pause, ZoomIn, ZoomOut } from 'lucide-react';

interface SkinViewerProps {
  skinUrl: string;
  capeUrl?: string;
  width?: number;
  height?: number;
  showBackDefault?: boolean;
}

export const SkinViewer3D: React.FC<SkinViewerProps> = ({
  skinUrl,
  capeUrl,
  width = 240,
  height = 340,
  showBackDefault = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewerRef = useRef<SkinViewer | null>(null);
  const [isWalking, setIsWalking] = useState(true);
  const [isBackView, setIsBackView] = useState(showBackDefault);

  useEffect(() => {
    if (!canvasRef.current) return;

    try {
      const viewer = new SkinViewer({
        canvas: canvasRef.current,
        width,
        height,
        skin: skinUrl || 'https://mc-heads.net/skin/Brendan',
      });

      viewerRef.current = viewer;

      // Start with walking animation
      viewer.animation = new WalkingAnimation();
      viewer.animation.speed = 0.8;

      // Rotate to show back if requested (so cape is prominent like screenshot)
      if (showBackDefault) {
        viewer.playerObject.rotation.y = Math.PI;
      }

      // Load cape if provided
      if (capeUrl) {
        viewer.loadCape(capeUrl).catch(() => {});
      }

      return () => {
        viewer.dispose();
      };
    } catch (e) {
      console.error('Failed to initialize 3D skin viewer:', e);
    }
  }, []);

  // Update skin if prop changes
  useEffect(() => {
    if (viewerRef.current && skinUrl) {
      viewerRef.current.loadSkin(skinUrl).catch(() => {});
    }
  }, [skinUrl]);

  // Update cape if prop changes
  useEffect(() => {
    if (viewerRef.current && capeUrl) {
      viewerRef.current.loadCape(capeUrl).catch(() => {});
    }
  }, [capeUrl]);

  const toggleRotate = () => {
    if (!viewerRef.current) return;
    const nextBack = !isBackView;
    setIsBackView(nextBack);
    viewerRef.current.playerObject.rotation.y = nextBack ? Math.PI : 0;
  };

  const toggleAnimation = () => {
    if (!viewerRef.current) return;
    if (isWalking) {
      viewerRef.current.animation = new IdleAnimation();
      viewerRef.current.animation.speed = 0.6;
      setIsWalking(false);
    } else {
      viewerRef.current.animation = new WalkingAnimation();
      viewerRef.current.animation.speed = 0.8;
      setIsWalking(true);
    }
  };

  const handleZoom = (delta: number) => {
    if (!viewerRef.current) return;
    viewerRef.current.zoom = Math.max(0.5, Math.min(2.5, viewerRef.current.zoom + delta));
  };

  return (
    <div className="relative flex flex-col items-center justify-center group select-none">
      <div className="relative rounded-2xl bg-gradient-to-b from-[#141220]/80 to-[#0c0b14]/90 border border-purple-500/30 p-2 shadow-inner overflow-hidden">
        <canvas
          ref={canvasRef}
          className="cursor-grab active:cursor-grabbing rounded-xl"
          width={width}
          height={height}
        />

        {/* Ambient Cape Glow Effect */}
        <div className="absolute inset-0 pointer-events-none rounded-2xl bg-radial-purple opacity-30"></div>

        {/* Floating Controls Overlay */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-[#0B0B10]/85 border border-purple-500/30 px-2 py-1 rounded-full backdrop-blur-md opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            onClick={toggleRotate}
            className="p-1 hover:bg-white/10 rounded-full text-purple-300 hover:text-white transition-colors"
            title="Flip Front / Back"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleAnimation}
            className="p-1 hover:bg-white/10 rounded-full text-purple-300 hover:text-white transition-colors"
            title={isWalking ? 'Switch to Idle' : 'Switch to Walking'}
          >
            {isWalking ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <div className="w-px h-3 bg-purple-500/30"></div>
          <button
            onClick={() => handleZoom(0.2)}
            className="p-1 hover:bg-white/10 rounded-full text-purple-300 hover:text-white transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleZoom(-0.2)}
            className="p-1 hover:bg-white/10 rounded-full text-purple-300 hover:text-white transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
