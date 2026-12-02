/* 앱 첫 진입과 문항 교체의 공통 모션을 정의한다. */

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { motion, type Variants } from 'motion/react';

const FirstEntrance = createContext(false);
const easeOut = [0.22, 1, 0.36, 1] as const;
let entranceShown = false;

export function StudyEntrance({ children, enabled }: { children: ReactNode; enabled: boolean }) {
  const [first] = useState(() => !entranceShown && enabled);
  useEffect(() => {
    entranceShown = true;
  }, []);
  return <FirstEntrance.Provider value={first && enabled}>{children}</FirstEntrance.Provider>;
}

export function StudyEntranceHeader(props: React.ComponentProps<'header'>) {
  const first = useContext(FirstEntrance);
  const { className, children } = props;
  return (
    <motion.header
      className={className}
      initial={first ? { opacity: 0, y: -8 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: easeOut }}
    >
      {children}
    </motion.header>
  );
}

export function StudyEntranceContent({ children, className }: { children: ReactNode; className: string }) {
  const first = useContext(FirstEntrance);
  return (
    <motion.div
      className={className}
      initial={first ? { opacity: 0, y: 12 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: first ? 0.06 : 0, duration: 0.46, ease: easeOut }}
    >
      {children}
    </motion.div>
  );
}

export function questionStart(direction: number) {
  return { opacity: 0, x: direction * 14, y: 4 };
}

export const questionEnter: Variants = {
  ready: (index: number) => ({
    opacity: 1,
    x: 0,
    y: 0,
    transition: {
      duration: 0.22,
      delay: Math.min(index, 5) * 0.025,
      ease: easeOut,
    },
  }),
};
