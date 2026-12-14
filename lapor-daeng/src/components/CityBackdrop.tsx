export function CityBackdrop() {
  return (
    <div className="report-background" aria-hidden="true">
      <svg viewBox="0 0 1440 500" preserveAspectRatio="xMidYMax slice">
        <circle cx="1240" cy="125" r="72" fill="#e9b565" opacity=".38" />
        <path d="M0 372 Q180 325 360 374 T720 374 T1080 374 T1440 374 V500 H0Z" fill="#a5d6cd" />
        <path d="M0 406 Q180 358 360 406 T720 406 T1080 406 T1440 406 V500 H0Z" fill="#70b8ad" opacity=".6" />
        <g fill="#0b5965" opacity=".6">
          <path d="M62 352 H360 L326 379 H105 Z" />
          <path d="M160 344 V190 H165 V344 M244 344 V152 H249 V344" />
          <path d="M154 208 L85 325 L154 325 Z M170 208 L222 325 L170 325 Z" />
          <path d="M238 170 L180 325 L238 325 Z M254 170 L325 325 L254 325 Z" />
          <path d="M280 326 H337 L350 345 H275 Z" />
        </g>
        <path d="M0 450 Q180 415 360 450 T720 450 T1080 450 T1440 450" fill="none" stroke="#f7fcfa" strokeWidth="4" opacity=".65" />
      </svg>
    </div>
  );
}
