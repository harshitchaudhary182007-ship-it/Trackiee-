// Fill is clipped to the glass silhouette. IDs stay distinct across savings jars.
export function vessel(level, index) {
  const jar = index !== undefined,
    id = jar ? "fund" + index : "bottle";
  const shape = jar
    ? "M26 29H104V40Q122 46 122 65V147Q122 166 103 166H27Q8 166 8 147V65Q8 46 26 40Z"
    : "M43 26H87V37C87 47 108 47 108 67V148Q108 166 89 166H41Q22 166 22 148V67C22 47 43 47 43 37Z";
  const fill = 165 - Math.min(1, level) * 119;
  const coins = Array.from(
    { length: Math.ceil(Math.min(level, 1) * 30) },
    (_, n) => {
      let x = 20 + (n % 5) * 22 + (Math.floor(n / 5) % 2 ? 5 : 0),
        y = 154 - Math.floor(n / 5) * 19;
      return `<g transform="translate(${x} ${y}) rotate(${((n * 31) % 36) - 18})"><circle r="12" fill="url(#${id}cap)" stroke="#caefff" stroke-width="1.8"/><circle r="9" stroke="#8acbff" fill="none"/><path d="M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z" fill="white"/></g>`;
    },
  ).join("");
  return `<svg class="vessel" viewBox="0 0 130 184" aria-hidden="true">
<defs>
<linearGradient id="${id}glass"><stop stop-color="#84c8ff"/><stop offset=".14" stop-color="#ebfaff"/><stop offset=".45" stop-color="#faffff"/><stop offset=".86" stop-color="#bce1ff"/><stop offset="1" stop-color="#6caffb"/></linearGradient>
<linearGradient id="${id}cap" x2=".8" y2="1"><stop stop-color="#74dfff"/><stop offset=".52" stop-color="#208aff"/><stop offset="1" stop-color="#034bd7"/></linearGradient>
<clipPath id="${id}mask"><path d="${shape}"/></clipPath>
</defs>
<ellipse cx="65" cy="170" rx="49" ry="6" fill="#166bdf" opacity=".13"/>
<path d="${shape}" fill="url(#${id}glass)" stroke="#70aeef" stroke-width="2"/>
<g clip-path="url(#${id}mask)">
${
  jar
    ? coins
    : `<g class="liquid" style="transform:translateY(${level ? fill : 178}px)"><path class="swell" fill="#53ccff" d="M-42 0q27 -11 54 0t54 0t54 0t54 0v160H-42Z"/><path class="swell" fill="url(#${id}cap)" d="M-42 0q27 12 54 0t54 0t54 0t54 0v160H-42Z"/><g fill="white" opacity=".6"><circle cx="45" cy="13" r="3"/><circle cx="80" cy="20" r="4"/><circle cx="56" cy="39" r="2"/></g></g>
${Array.from({ length: 8 }, (_, n) => '<path stroke="#5086c8" stroke-width="2" stroke-linecap="round" d="M104 ' + (165 - 14.875 * (n + 1)) + "h-" + (n % 2 ? 11 : 6) + '"/>').join("")}`
}
<path d="M${jar ? 17 : 32} 66v70" stroke="white" opacity=".66" stroke-width="6" stroke-linecap="round"/>
<path d="M16 155Q60 166 113 155" fill="none" stroke="white" opacity=".4" stroke-width="3"/>
</g>
<rect x="${jar ? 19 : 37}" y="10" width="${jar ? 92 : 56}" height="23" rx="8" fill="url(#${id}cap)" stroke="#2371d7"/>
<path d="M${jar ? 28 : 45} 15h${jar ? 74 : 40}" stroke="white" opacity=".5" stroke-width="3" stroke-linecap="round"/>
${jar ? '<rect x="41" y="19" width="48" height="5" rx="3" fill="#093884"/>' : '<g fill="#0d366a"><ellipse cx="49" cy="92" rx="4" ry="6"/><ellipse cx="80" cy="92" rx="4" ry="6"/></g><g fill="#fff"><circle cx="50" cy="90" r="1.6"/><circle cx="81" cy="90" r="1.6"/></g><path d="M59 99q6 9 12 0" stroke="#123863" stroke-width="3" fill="none" stroke-linecap="round"/>'}
</svg>`;
}
