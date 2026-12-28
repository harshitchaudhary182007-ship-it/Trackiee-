// Art and joint pivots share a 150 x 150 view box, with the feet at (75,140).
export const penguin = `<svg class="pip" viewBox="0 0 150 150" aria-hidden="true">
<defs>
<radialGradient id="plume" cx=".68" cy=".24" r=".75">
<stop stop-color="#428aff"/><stop offset=".63" stop-color="#104bb4"/><stop offset="1" stop-color="#072a78"/>
</radialGradient>
<radialGradient id="down" cx=".67" cy=".3" r=".76">
<stop stop-color="white"/><stop offset=".65" stop-color="#f8fcff"/><stop offset="1" stop-color="#aed3ff"/>
</radialGradient>
<linearGradient id="boot" x2=".2" y2="1"><stop stop-color="#ffe098"/><stop offset=".58" stop-color="#ffac39"/><stop offset="1" stop-color="#e47722"/></linearGradient>
<linearGradient id="knit" x2="0" y2="1"><stop stop-color="#81ebff"/><stop offset=".56" stop-color="#27b8f9"/><stop offset="1" stop-color="#1170de"/></linearGradient>
<linearGradient id="wool"><stop stop-color="#134ddb"/><stop offset=".53" stop-color="#329dff"/><stop offset="1" stop-color="#85dcff"/></linearGradient>
</defs>
<g class="pipStep">
<g class="pipFeet" fill="url(#boot)" stroke="#ce7125" stroke-width="1.2">
<path d="M81 126q12-7 26 3c11 8 6 12-9 12H82q-8-4-1-15"/>
<path d="M46 126q14-10 25 4c10 10 3 13-12 13-18 0-21-4-13-17"/>
</g>
<g class="pipTorso">
<path class="pipRight" d="M102 89c15 3 26-17 31-10 6 11-8 34-28 32z" fill="url(#plume)" stroke="#143478" stroke-width="2"/>
<path d="M39 80Q32 93 30 111q-7 1-10 7c6 7 19 11 32 10 22 14 66 5 68-17 3-17-9-31-11-34Z" fill="url(#plume)" stroke="#103985" stroke-width="2"/>
<ellipse cx="87" cy="107" rx="31" ry="26" fill="url(#down)"/>
<path d="M35 89c-17-8-23 3-21 14s5 13 20 9Z" fill="url(#wool)" stroke="#163d9f" stroke-width="2"/>
<path d="M14 97l11 1" stroke="#b6ebff" stroke-width="3"/>
<path class="pipLeft" d="M57 90c-11-3-27 7-29 20-2 12 23 5 35-10" fill="url(#plume)" stroke="#0b3078" stroke-width="2"/>
<path class="scarfEnd" d="M55 86Q39 73 24 81Q10 88 6 78L2 92Q13 106 29 94T52 99Z" fill="url(#knit)" stroke="#0879d6" stroke-width="2"/>
<path d="M38 78Q71 95 114 76C135 94 73 102 42 92Q32 89 38 78" fill="url(#knit)" stroke="#106aca" stroke-width="2"/>
<path d="M59 92L60 86M65 93L66 87M105 91L103 83" stroke="white" stroke-width="3" opacity=".75"/>
<g class="pipHead">
<path d="M33 56C34 10 115 10 122 57Q129 91 81 90Q29 92 33 56" fill="url(#plume)" stroke="#103882" stroke-width="2"/>
<path d="M46 63C48 40 77 36 89 54C99 39 118 41 122 61C126 95 40 100 46 63" fill="url(#down)"/>
<g class="pipEyes" fill="#071d45">
<ellipse cx="68" cy="62" rx="7" ry="9"/><ellipse cx="108" cy="60" rx="6" ry="8"/>
<g fill="white"><circle cx="70" cy="59" r="2.8"/><circle cx="110" cy="57" r="2.5"/><circle cx="66" cy="66" r="1.4"/><circle cx="106" cy="64" r="1.2"/></g>
</g>
<path d="M79 67q11-11 20-1-10 20-20 1" fill="url(#boot)" stroke="#e18c29" stroke-width="1"/>
<path d="M80 67q9 4 18-1" stroke="#bb6231" stroke-width="1.5" fill="none"/>
<g fill="#ffa7ad" opacity=".85"><ellipse cx="56" cy="72" rx="7" ry="4"/><ellipse cx="114" cy="70" rx="5.5" ry="3.5"/></g>
<g transform="rotate(-7 75 44)">
<path d="M35 40C38-2 102-3 115 36Z" fill="url(#wool)" stroke="#154fae" stroke-width="1.5"/>
<path d="M48 30Q50 16 62 12M62 32q1-14 8-22M81 32l-4-21M100 32q-2-10-13-19" fill="none" stroke="#98e6ff" stroke-width="3" opacity=".6"/>
<circle class="pom" cx="69" cy="10" r="10" fill="url(#down)" stroke="#a8dcff"/>
<rect x="30" y="29" width="90" height="17" rx="8" fill="url(#knit)" stroke="#1167c5" stroke-width="1.5"/>
<path d="M41 34h65" stroke="#c5f9ff" stroke-width="3" opacity=".6" stroke-linecap="round"/>
<circle cx="87" cy="38" r="8" fill="white"/><path d="m83 38 3 3 5-6" stroke="#1273f3" stroke-width="2.2" fill="none" stroke-linecap="round"/>
</g></g></g></g></svg>`;
