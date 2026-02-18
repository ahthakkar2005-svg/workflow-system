import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

export default function ConfettiCelebration({ trigger }) {
    const firedRef = useRef(false);

    useEffect(() => {
        if (trigger && !firedRef.current) {
            firedRef.current = true;

            // Fire confetti from both sides
            const duration = 2500;
            const end = Date.now() + duration;

            const frame = () => {
                confetti({
                    particleCount: 3,
                    angle: 60,
                    spread: 55,
                    origin: { x: 0, y: 0.7 },
                    colors: ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899"]
                });
                confetti({
                    particleCount: 3,
                    angle: 120,
                    spread: 55,
                    origin: { x: 1, y: 0.7 },
                    colors: ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899"]
                });

                if (Date.now() < end) {
                    requestAnimationFrame(frame);
                }
            };

            frame();

            // Big burst
            setTimeout(() => {
                confetti({
                    particleCount: 100,
                    spread: 100,
                    origin: { y: 0.6 },
                    colors: ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899"]
                });
            }, 300);
        }
    }, [trigger]);

    return null;
}
