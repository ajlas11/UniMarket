import { useTranslation } from 'react-i18next';
export function HeroArt() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 580 440"
      className="mx-auto w-full max-w-[580px]"
      role="img"
      aria-label={t('heroArt')}
    >
      <defs>
        <path
          id="spark"
          d="M0 -20Q2 -2 16 0Q2 2 0 20Q-2 2 -16 0Q-2 -2 0 -20"
          fill="#ffefc9"
        />
      </defs>
      <circle cx="293" cy="219" r="185" fill="#e9a15b" />
      <path d="M78 291C-20 305 58 412 354 387S581 289 487 280" fill="#bc7040" />
      <ellipse cx="288" cy="331" rx="252" ry="55" fill="#f3cb94" />
      <ellipse cx="291" cy="344" rx="222" ry="31" fill="#bd7746" />
      <g fill="#89ad8d">
        <path d="M411 300Q390 180 544 151Q512 249 411 300M440 235Q412 143 488 96Q506 159 440 235M427 303Q492 228 557 249Q521 307 427 303" />
      </g>
      <g fill="none" stroke="#365d4b" strokeWidth="3">
        <path d="M406 321Q459 222 522 171M454 212L476 129M430 291L534 260" />
      </g>
      <image href="/bag.svg" x="158" y="34" width="317" height="317" />
      <image href="/books.svg" x="20" y="148" width="246" height="246" />
      <image
        href="/headphones.svg"
        x="307"
        y="189"
        width="217"
        height="217"
        transform="rotate(18 416 296)"
      />
      <use href="#spark" x="101" y="117" />
      <use href="#spark" x="446" y="66" />
      <use href="#spark" transform="translate(73 149) scale(.5)" />
      <path
        d="M122 203l-34 -21m51 9-16-35m-19 64-37-4"
        stroke="#f8dfaf"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
