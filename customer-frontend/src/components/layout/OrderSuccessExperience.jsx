import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, CakeSlice, Check, Volume2, VolumeX, X } from "lucide-react";

async function playSuccessChime() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  try {
    const context = new AudioContextClass();
    await context.resume();
    const startAt = context.currentTime;
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = startAt + index * 0.12;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.12, noteStart + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.38);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + 0.4);
    });
    window.setTimeout(() => void context.close().catch(() => {}), 900);
    return true;
  } catch {
    return false;
  }
}

function ParticleBackdrop({ reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !context) return undefined;
    let animationFrame = 0;
    let width = 0;
    let height = 0;
    let lastFrame = 0;
    let stars = [];
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const count = Math.min(100, Math.max(38, Math.floor((width * height) / 12500)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.76,
        radius: 0.4 + Math.random() * 1.2,
        alpha: 0.28 + Math.random() * 0.68,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const draw = (timestamp) => {
      if (timestamp - lastFrame < 32) {
        animationFrame = window.requestAnimationFrame(draw);
        return;
      }
      lastFrame = timestamp;
      const time = reducedMotion ? 0 : timestamp * 0.00048;
      const backdrop = context.createLinearGradient(0, 0, 0, height);
      backdrop.addColorStop(0, "#10051e");
      backdrop.addColorStop(0.58, "#160829");
      backdrop.addColorStop(1, "#08040f");
      context.fillStyle = backdrop;
      context.fillRect(0, 0, width, height);

      const glow = context.createRadialGradient(width * 0.5, height * 0.32, 0, width * 0.5, height * 0.32, width * 0.72);
      glow.addColorStop(0, "rgba(127, 40, 190, 0.27)");
      glow.addColorStop(1, "rgba(45, 10, 82, 0)");
      context.fillStyle = glow;
      context.fillRect(0, 0, width, height * 0.82);

      stars.forEach((star) => {
        const twinkle = reducedMotion ? 0.75 : 0.65 + Math.sin(time * 5 + star.phase) * 0.28;
        context.beginPath();
        context.fillStyle = `rgba(239, 220, 255, ${star.alpha * twinkle})`;
        context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        context.fill();
      });

      const columns = Math.min(58, Math.max(34, Math.floor(width / 23)));
      const rows = 10;
      for (let column = 0; column < columns; column += 1) {
        const x = (column / (columns - 1)) * width;
        const distance = (column / (columns - 1) - 0.5) * 2;
        for (let row = 0; row < rows; row += 1) {
          const depth = row / (rows - 1);
          const wave = Math.sin(distance * 7.4 + time * 5.2 + depth * 2.2)
            * (18 + depth * 15)
            + Math.cos(distance * 3.1 - time * 3.4) * 11;
          const y = height * 0.82 + wave + (depth - 0.5) * 72;
          const radius = 0.65 + (1 - depth) * 1.2;
          const alpha = Math.max(0.04, (1 - Math.abs(distance) * 0.57) * (0.23 + (1 - depth) * 0.52));
          context.beginPath();
          context.fillStyle = row % 3 === 0
            ? `rgba(244, 157, 255, ${alpha})`
            : `rgba(172, 102, 255, ${alpha * 0.82})`;
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
        }
      }

      if (!reducedMotion) animationFrame = window.requestAnimationFrame(draw);
    };
    resize();
    const onResize = () => {
      resize();
      if (reducedMotion) draw(0);
    };
    window.addEventListener("resize", onResize, { passive: true });
    draw(0);
    if (!reducedMotion) animationFrame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", onResize);
    };
  }, [reducedMotion]);

  return <canvas className="order-success-canvas" aria-hidden="true" ref={canvasRef} />;
}

function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount) || 0);
}

export default function OrderSuccessExperience({ order, onClose, onTrack, reducedMotion = false }) {
  const systemReducedMotion = useReducedMotion();
  const reduceMotion = reducedMotion || systemReducedMotion;
  const playedOrderRef = useRef("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundPlayed, setSoundPlayed] = useState(false);
  const id = String(order?.id || "");

  useEffect(() => {
    if (!order || !soundEnabled || !id || playedOrderRef.current === id) return;
    playedOrderRef.current = id;
    void playSuccessChime().then(setSoundPlayed);
  }, [id, order, soundEnabled]);

  useEffect(() => {
    if (!order) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [order, onClose]);

  if (!order) return null;
  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <AnimatePresence>
      <motion.section
        className="order-success-overlay"
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0.12 : 0.35 }}
      >
        <ParticleBackdrop reducedMotion={reduceMotion} />
        <motion.div
          className="order-success-card"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: reduceMotion ? 0.16 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        >
          <button className="order-success-close" type="button" onClick={onClose} aria-label="Close order confirmation"><X size={19} /></button>
          <div className="order-success-brand"><span><CakeSlice size={19} /></span> Bake<span>Free</span></div>
          <div className="order-success-seal"><span className="order-success-seal-glow" /><Check size={35} strokeWidth={2.5} /></div>
          <p className="order-success-eyebrow">A little something wonderful</p>
          <h1 id="order-success-title">Your order is placed!</h1>
          <p className="order-success-intro">We’re getting your freshly made treats ready.</p>

          <div className="order-success-details">
            <div className="order-success-meta"><span>ORDER</span><strong>#{order.id}</strong></div>
            <div className="order-success-meta"><span>TOTAL</span><strong>{formatMoney(order.total)}</strong></div>
            <div className="order-success-items">
              {items.slice(0, 3).map((item, index) => (
                <div className="order-success-item" key={`${item.productId || item.name}-${index}`}>
                  <span>{item.name || "Bakery treat"}</span><span>× {Number(item.qty) || 1}</span>
                </div>
              ))}
              {items.length > 3 && <p className="order-success-more">and {items.length - 3} more delicious item{items.length - 3 === 1 ? "" : "s"}</p>}
            </div>
          </div>

          <div className="order-success-actions">
            <button type="button" className="order-success-track" onClick={onTrack}>Track your order <ArrowRight size={17} /></button>
            <button type="button" className="order-success-sound" onClick={() => {
              if (soundEnabled && soundPlayed) setSoundEnabled(false);
              else {
                setSoundEnabled(true);
                playedOrderRef.current = "";
                void playSuccessChime().then((didPlay) => {
                  setSoundPlayed(didPlay);
                  playedOrderRef.current = id;
                });
              }
            }} aria-label={soundEnabled && soundPlayed ? "Mute success sound" : "Play success sound"}>
              {soundEnabled && soundPlayed ? <Volume2 size={17} /> : <VolumeX size={17} />}
              <span>{soundEnabled && soundPlayed ? "Sound on" : "Play sound"}</span>
            </button>
          </div>
        </motion.div>
      </motion.section>
    </AnimatePresence>
  );
}
