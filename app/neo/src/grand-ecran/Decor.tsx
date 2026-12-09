// ─── Le fond du grand écran : nuages, colline, petites étoiles ──────────────
// Purement décoratif (aria-hidden), derrière tout le reste.

export function Decor() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <svg className="absolute inset-0 size-full" viewBox="0 0 1440 900" preserveAspectRatio="none">
                <path d="M0 640 C240 590 420 660 720 620 S1200 580 1440 630 L1440 900 L0 900 Z" fill="#D7F5E1" />
            </svg>
            <svg className="absolute left-[34%] top-[11%] w-[13%]" viewBox="0 0 186 70"><g fill="#fff" opacity="0.9"><ellipse cx="70" cy="44" rx="70" ry="26" /><ellipse cx="120" cy="30" rx="46" ry="30" /></g></svg>
            <svg className="absolute right-[2%] top-[9%] w-[8%]" viewBox="0 0 120 48"><g fill="#fff" opacity="0.9"><ellipse cx="60" cy="26" rx="60" ry="22" /><ellipse cx="96" cy="24" rx="24" ry="24" /></g></svg>
            <span className="absolute left-[4.5%] top-[62%] size-5 rounded-full bg-[#FACC15]/60" />
            <span className="absolute right-[2.5%] top-[51%] size-7 rounded-full bg-[#F9A8D4]/60" />
            <span className="absolute left-[50%] top-[13%] size-3.5 rounded-full bg-[#7C3AED]/35" />
            <span className="ge-scintille absolute left-[48%] top-[33%] text-[22px]">✨</span>
            <span className="ge-scintille absolute right-[6%] top-[22%] text-xl [animation-delay:1s]">⭐</span>
        </div>
    );
}
