// Eigen lijntekeningen (64x64) en de knoppen van Medelotapps
(function(){
const P={
helm:'<path d="M14 40c0-16 8-24 20-24s18 9 18 22v4H34l-4 12H18z"/><path d="M12 24C16 8 40 2 54 18"/><path d="M34 42l4-10h14"/>',
aambeeld:'<path d="M8 26h48c-2 9-10 11-18 12v8h8v8H20v-8h8v-8C16 38 10 34 8 26z"/><path d="M22 8h18v9H22zM40 12h16"/>',
kruik:'<path d="M24 8h16v8c10 6 12 14 12 22 0 12-8 18-20 18S12 50 12 38c0-8 2-16 12-22z"/><path d="M40 14c14-2 16 12 10 18"/>',
munt:'<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="18"/><path d="M32 20v24M24 26h16"/>',
kandelaar:'<path d="M27 26h10v18H27zM22 44h20l6 12H16zM32 26V18M32 6c6 7 4 12 0 12s-6-5 0-12z"/>',
dakpan:'<path d="M12 10h40v44H12zM20 10v44M44 10v44"/><path d="M27 36v-8h5v4h-5M34 28l2 8 2-8"/>',
bij:'<path d="M14 54c-4-22 4-44 18-44s22 22 18 44z"/><path d="M15 40h34M18 28h28M24 17h16"/><circle cx="32" cy="48" r="4"/>',
vis:'<path d="M6 32c10-16 28-16 40 0-12 16-30 16-40 0zM46 32l12-10v20z"/><circle cx="17" cy="29" r="2"/>',
molen:'<circle cx="28" cy="34" r="20"/><circle cx="28" cy="34" r="5"/><path d="M28 14v40M8 34h40M14 20l28 28M42 20L14 48M4 58h56"/>',
schild:'<path d="M32 6l22 8c0 22-6 34-22 44C16 48 10 36 10 14z"/><path d="M32 16v30M20 26h24"/>',
vogel:'<path d="M8 40c10 0 12-20 28-20 8 0 10 4 12 6l10 2-10 4c-2 14-12 20-22 20-8 0-12-4-18-12z"/><path d="M28 52v8M36 50v8"/><circle cx="42" cy="27" r="1.5"/>',
vliegtuig:'<path d="M32 4c4 4 4 12 4 18l22 12v6l-22-6-1 14 7 6v4l-10-3-10 3v-4l7-6-1-14-22 6v-6l22-12c0-6 0-14 4-18z"/>',
kerk:'<path d="M12 58V30l12-8 12 8v28zM36 58V38h18v20zM24 22V6M18 11h12M21 58V46h6v12"/>',
tafel:'<path d="M4 24h56v8H4zM12 32v26M52 32v26M22 24V14h16v10"/>',
jurk:'<path d="M22 8l10 6 10-6 8 12-8 4 10 32H12l10-32-8-4z"/><path d="M22 26h20"/>',
wierook:'<path d="M18 36h28c0 12-6 18-14 18s-14-6-14-18zM20 36c2-10 22-10 24 0M32 28V4M22 32L32 6l10 26"/>',
fabriek:'<path d="M6 58V34l14 8v-8l14 8V20h8v38zM42 58V8h8v50M4 58h56"/>',
boek:'<path d="M32 16C24 8 12 8 6 10v40c8-2 18-2 26 6 8-8 18-8 26-6V10c-6-2-18-2-26 6zM32 16v40"/>',
penseel:'<path d="M44 6l12 12-24 24-12-12zM20 30l12 12c-4 12-14 14-24 12 6-6 2-18 12-24z"/>',
persoon:'<circle cx="32" cy="20" r="12"/><path d="M10 58c0-16 8-22 22-22s22 6 22 22z"/>',
sneeuw:'<path d="M32 4v56M8 18l48 28M56 18L8 46M26 8l6 6 6-6M26 56l6-6 6 6"/>',
hert:'<path d="M20 58V40c0-6 8-8 16-8h12l4 6v20M28 58V46M44 58V46M48 32l6-12h-8L42 8M46 20l8-14M54 20l8-4"/>',
idee:'<path d="M32 6c-12 0-20 9-20 20 0 8 4 12 8 17 2 3 3 5 3 8h18c0-3 1-5 3-8 4-5 8-9 8-17 0-11-8-20-20-20zM24 58h16M32 50V34M25 27l7 7 7-7"/>'};
window.icoon=n=>`<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${P[n]||P.boek}</svg>`;
const u=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
window.UI={close:u('<path d="M6 6l12 12M18 6L6 18"/>'),arrow:u('<path d="M5 12h14M13 6l6 6-6 6"/>')};
})();
