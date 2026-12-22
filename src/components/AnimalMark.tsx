/** A compact, two-animal line mark that stays crisp at navigation size. */
export default function AnimalMark() {
  return <svg className="animal-mark" viewBox="0 0 96 76" fill="none" aria-hidden="true">
    <path d="M6 68C25 73 71 73 90 68" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <g stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 32C17 20 23 13 34 13C45 13 51 21 50 34L49 49C48 60 41 65 33 65C23 65 17 58 17 48Z" fill="#f6e4de" />
      <path d="M23 17C12 15 6 26 8 40C9 46 13 47 18 42L24 27M44 18C51 16 58 25 56 36L50 41" fill="#f6e4de" />
      <path d="M27 37V39M41 37V39M30 48L34 51L38 48ZM34 51V55M28 55Q34 60 40 55" />
      <path d="M55 35L55 16L67 27Q73 25 78 28L89 18L88 40C95 58 83 66 72 66C59 66 50 56 55 43Z" fill="#fbf8f5" />
      <path d="M63 42L66 43M79 43L82 42M70 49L73 51L76 49M73 51V55M67 55Q73 59 79 55M58 50L48 47M58 55L47 56M86 50L95 47M86 55L95 57" />
    </g>
    <path d="M39 6Q48 -2 57 6" stroke="#c9837b" strokeWidth="2" strokeLinecap="round" />
  </svg>;
}
