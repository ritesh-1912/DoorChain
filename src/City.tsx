// Decorative skyline only. A schematic street cannot establish a real route.
export function City({ practice }: { practice: boolean }) {
  return (
    <svg className="city" aria-hidden="true" viewBox="0 0 550 182" fill="none">
      <defs>
        <pattern
          id="windows"
          patternUnits="userSpaceOnUse"
          width="10"
          height="13"
        >
          <rect x="2" y="2" width="5" height="8" fill="#fff" opacity=".52" />
        </pattern>
        <pattern
          id="glass"
          patternUnits="userSpaceOnUse"
          width="18"
          height="22"
        >
          <rect width="17" height="21" fill="#20766e" />
          <path d="M3 2v16" stroke="#69ada1" strokeWidth="3" />
        </pattern>
      </defs>
      <circle cx="319" cy="68" r="52" fill={practice ? "#ffbf78" : "#ffdb88"} />
      <circle
        cx="339"
        cy="53"
        r="45"
        fill="light-dark(transparent,var(--wash))"
      />
      <path
        d="M10 163V92h42V58h18V43h22v15h10v59h36V76h22V46h24V24h20v22h11v66h17V57h30v34h28v30h30V70h32V48h48v22h23V23h24v15h20v91h29V76h29v87Z"
        fill="var(--skyline)"
      />
      <path
        d="M56 68h40v77H56zM166 52h45v88h-45zM236 65h23v77h-23zM359 51h34v47h-34zM426 40h35v103h-35zM498 82h24v67h-24z"
        fill="url(#windows)"
      />
      <circle
        cx="339"
        cy="53"
        r="45"
        fill="light-dark(transparent,var(--wash))"
      />
      <path
        d="M108 41h39m-27-8h16M248 23h35m-26-6h12M462 11h32"
        stroke="#9fc9bc"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M334 90h148v72H334z" fill="#13534f" />
      <path d="M349 91h118v71H349z" fill="url(#glass)" />
      <path d="M338 80l36-20h73l34 20" fill="#98cbbb" />
      <path d="M327 79h161v10H327z" fill="#103e3d" />
      <path d="M331 89h152v5H331z" fill="#8ebfae" />
      {[337, 365, 393, 421, 449, 477].map((x) => (
        <path key={x} d={"M" + x + " 91v69"} stroke="#fff9e7" strokeWidth="7" />
      ))}
      <path d="M394 159v-24h26v24" fill="#ffd997" />
      <path d="M407 135v23M326 160h165" stroke="#124440" strokeWidth="4" />
      <path
        d="M339 154h-26l-39 11H120"
        stroke="#056e62"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M15 166h518" stroke="#1c514b" strokeWidth="2" />
      <path d="M27 148h142l-16 16H39Z" fill="#123938" />
      <g fill="#126158">
        <circle cx="64" cy="160" r="8" />
        <circle cx="132" cy="160" r="8" />
      </g>
      <path d="M22 157V90h122q19 0 23 18l8 31v18Z" fill="#007467" />
      <path d="M24 91h116q21 0 26 17" stroke="#134a47" strokeWidth="5" />
      <path d="M25 101h115q14 0 16 12l4 15H25Z" fill="#cceee6" />
      <path
        d="M46 100v31m32-31v31m32-31v31m24-31v31"
        stroke="#006c60"
        strokeWidth="6"
      />
      <path d="M22 140h152" stroke="#f3ca79" strokeWidth="5" />
      <rect x="61" y="97" width="31" height="60" rx="3" fill="#174d4b" />
      <path d="M68 104h17v26H68Z" fill="#b9e2d4" />
      <path d="M76 99v57" stroke="#174d4b" strokeWidth="2" />
      <circle cx="158" cy="148" r="5" fill="#ffefb2" />
      <path
        d="M196 134h75q21 0 21-21V94q0-18 18-18h6"
        stroke="#92531f"
        strokeDasharray="5 7"
        strokeLinecap="round"
        strokeWidth="3"
      />
      {[195, 316].map((x, i) => (
        <circle
          key={x}
          cx={x}
          cy={i ? 76 : 134}
          r="6"
          stroke="#945721"
          strokeWidth="3"
          fill="#fff"
        />
      ))}
      {[234, 512].map((x, i) => (
        <g key={x} transform={"translate(" + x + " " + (i ? 0 : 18) + ")"}>
          <ellipse cy="100" rx="20" ry="31" fill={i ? "#64ac92" : "#8ac9ab"} />
          <path
            d={"M0 " + (i ? "165" : "147") + "V91m0 21-11-11m11 19 12-14"}
            stroke="#16534b"
            strokeWidth="3"
          />
        </g>
      ))}
      <path
        d="M25 175h103m13 0h56m171 0h126"
        stroke="#bad6ca"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
