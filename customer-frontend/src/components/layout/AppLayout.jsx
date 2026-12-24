import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CakeSlice, Check, Sparkles } from "lucide-react";
import { useCustomerAppContext } from "../../app/CustomerAppContext.jsx";
import { Header, Footer, Drawer } from "./CustomerChrome.jsx";
import { navItems } from "../../data/navigation.js";
import { Button } from "../ui/Button.jsx";
import OrderSuccessExperience from "./OrderSuccessExperience.jsx";
export default function AppLayout({ children }) {
  const { page, go, toast, productsLoading, welcomeName, prefs, orderSuccess, dismissOrderSuccess } = useCustomerAppContext();
  const [showEntryLoading, setShowEntryLoading] = useState(true);
  const entryStartedAt = useRef(Date.now());
  const reduceMotion = useReducedMotion() || Boolean(prefs.reducedMotion);

  useEffect(() => {
    if (productsLoading) return undefined;
    const minimumDuration = 850;
    const remaining = Math.max(
      0,
      minimumDuration - (Date.now() - entryStartedAt.current),
    );
    const timer = window.setTimeout(() => setShowEntryLoading(false), remaining);
    return () => window.clearTimeout(timer);
  }, [productsLoading]);

  useEffect(() => {
    const failsafe = window.setTimeout(() => setShowEntryLoading(false), 2800);
    return () => window.clearTimeout(failsafe);
  }, []);

  const showWelcomeScreen = showEntryLoading || Boolean(welcomeName);
  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <Header />
      <main className="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            className="route-view"
            initial={reduceMotion ? false : {
              opacity: 0,
              y: 10,
            }}
            animate={reduceMotion ? { opacity: 1 } : {
              opacity: 1,
              y: 0,
            }}
            exit={reduceMotion ? { opacity: 1 } : {
              opacity: 0,
              y: -6,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.22,
            }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        {navItems.map(([name, Icon]) => (
          <Button
            variant="plain"
            className={page === name ? "active" : ""}
            key={name}
            onClick={() => go(name)}
            aria-current={page === name ? "page" : undefined}
          >
            <Icon size={19} />
            <span>{name}</span>
          </Button>
        ))}
      </nav>
      <Drawer />
      {orderSuccess && (
        <OrderSuccessExperience
          order={orderSuccess}
          reducedMotion={Boolean(prefs.reducedMotion)}
          onClose={dismissOrderSuccess}
          onTrack={() => {
            dismissOrderSuccess();
            go("Track Order");
          }}
        />
      )}
      <AnimatePresence>
        {showWelcomeScreen && (
          <motion.div
            className="bakefree-loading-screen"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.1 : 0.3 }}
          >
            <div className="bakefree-loading-content">
              <motion.div
                className="bakefree-loading-mark"
                animate={
                  reduceMotion ? undefined : { y: [0, -5, 0], rotate: [0, 1.5, 0] }
                }
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              >
                <CakeSlice size={32} strokeWidth={1.65} />
                <Sparkles className="bakefree-loading-sparkle" size={17} />
              </motion.div>
              <div className="bakefree-loading-brand">
                Bake<span>Free</span>
              </div>
              <p className="bakefree-loading-title">
                {welcomeName ? `Welcome back, ${welcomeName}.` : "A little something sweet is on its way."}
              </p>
              <span className="bakefree-loading-caption">
                {welcomeName ? "Your BakeFree favorites are ready." : "Preparing your bakery favorites"}
              </span>
              <div className="bakefree-loading-track" aria-hidden="true">
                <motion.span
                  animate={reduceMotion ? { scaleX: 1 } : { scaleX: [0.12, 0.88, 0.35] }}
                  transition={
                    reduceMotion
                      ? { duration: 0.1 }
                      : { duration: 1.8, repeat: Infinity, ease: "easeInOut" }
                  }
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            aria-live="polite"
            initial={{
              opacity: 0,
              y: 18,
              scale: 0.96,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 10,
            }}
          >
            <span>
              <Check size={15} />
            </span>
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
