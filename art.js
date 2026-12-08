const glyphs = {
  share:
    '<path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.1"/>',
  alert:
    '<path d="m10.3 4-8 14a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3v.2"/>',
  retry: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  snow: '<path d="M12 2v20M3.4 7l17.2 10M3.4 17 20.6 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1"/>',
  temp: '<path d="M9 14.5V5a3 3 0 0 1 6 0v9.5a5 5 0 1 1-6 0Z"/><path d="M12 8v10"/><circle cx="12" cy="18" r="1"/>',
  drop: '<path d="M12 2s-7 8.5-7 13a7 7 0 0 0 14 0c0-4.5-7-13-7-13Z"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-2-5M4 16h10a3 3 0 1 1-3 3"/>',
  cloud:
    '<path d="M6 18a4.5 4.5 0 0 1-.2-9 6 6 0 0 1 11.5.2A4.5 4.5 0 1 1 18 18Z"/>',
  partly:
    '<path d="M6 20a4 4 0 1 1 .5-8 5 5 0 0 1 9.6 1.1A3.5 3.5 0 1 1 17 20Z"/><path d="M12 7a4 4 0 0 1 7 5M16 2v2m6 2-1.7 1M10 3l1 1.7"/>',
  rain: '<path d="M5 14a4 4 0 0 1 .5-8 5 5 0 0 1 9.7 1A4 4 0 1 1 17 15M8 17l-2 4m7-4-2 4m7-4-2 4"/>',
  fog: '<path d="M3 8h17M6 12h15M2 16h16M8 20h12"/>',
  storm: '<path d="m13 2-9 12h7l-1 8 10-13h-8Z"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  search: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  locate:
    '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  layers: '<path d="m3 7 9-5 9 5-9 5Zm0 5 9 5 9-5M3 17l9 5 9-5"/>',
  sort: '<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
};
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (glyphs[name] || glyphs.cloud) +
    "</svg>"
  );
}
const path = (d) => '<path d="' + d + '"/>';
const circle = (x, y, r) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>';
function sunArt(x, y, r) {
  let rays = "";
  for (let a = 0; a < 360; a += 30)
    rays +=
      '<path transform="rotate(' +
      a +
      " " +
      x +
      " " +
      y +
      ')" d="M' +
      x +
      " " +
      (y - r - 4) +
      'v-4"/>';
  return circle(x, y, r) + rays;
}
function hills() {
  return Array.from({ length: 7 }, (_, i) =>
    path(
      "M-8 " +
        (83 + i * 4) +
        " Q 12 " +
        (70 + i * 3) +
        " 35 " +
        (76 + i * 3) +
        " T 83 " +
        (76 + i * 3) +
        " T 137 " +
        (65 + i * 4),
    ),
  ).join("");
}
function clouds(x, y, s = 1) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    s +
    ')">' +
    path(
      "M3 23c-7-8 2-17 9-14 2-13 20-13 24-3 8-4 17 2 16 10 10-2 15 9 6 12H9q-5 0-6-5Z",
    ) +
    "</g>"
  );
}
function tree(x, y, s) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    s +
    ')">' +
    path("m0 0-5 9h3l-6 8h4l-7 9h22l-7-9h4L2 9h3Zm0 27v5") +
    "</g>"
  );
}
const pictures = [
  sunArt(78, 40, 15) +
    path(
      "M0 83 28 65l16 6 17-18 29 23 21-14 23 14M29 65l-5 9m37-21-2 12 7-5 7 9",
    ) +
    hills(),
  circle(94, 32, 7) +
    path(
      "M-5 92 34 52l7 8 26-37 38 51 12-15 16 19M30 57l5 4 3-5m15-11 8 4 6-9 8 6 3-4M67 24 52 64 36 85m26-38-6 16m16-17 13 22m-4-11 13 18M1 91l38-13 21 3 26-13 48 16",
    ) +
    hills(),
  path(
    "M8 62C29 57 37 40 54 47s20 18 40 9 28-19 43-17M5 72c26-11 36-20 53-13s23 12 43 3 19-13 35-13",
  ) +
    sunArt(88, 31, 9) +
    hills(),
  clouds(21, 17, 1.24) +
    clouds(64, 40, 0.82) +
    Array.from({ length: 12 }, (_, i) =>
      path("M" + (27 + i * 7) + " " + (60 + (i % 3) * 4) + "l-5 10"),
    ).join("") +
    path("M14 88q19-6 40 0t43 0 39-1M46 94q17-3 31 0"),
  path(
    "M6 86 40 53 57 64 82 37 130 78M31 62l8 2 2-7 9 8m19-14 9 3 4-9 7 8 3-3",
  ) +
    tree(92, 58, 0.88) +
    tree(110, 46, 1.15) +
    tree(67, 71, 0.55) +
    hills() +
    circle(51, 37, 1) +
    circle(70, 24, 1.5) +
    circle(29, 48, 1),
  sunArt(77, 52, 18) + path("M7 74q23-12 45-5t44-1 40-5") + hills(),
  Array.from({ length: 6 }, (_, i) =>
    path(
      "M" +
        (4 + (i % 3) * 8) +
        " " +
        (42 + i * 7) +
        "C38 " +
        (40 + i * 7) +
        " 45 " +
        (16 + i * 6) +
        " 67 " +
        (30 + i * 6) +
        "S97 " +
        (49 + i * 6) +
        " 131 " +
        (25 + i * 7),
    ),
  ).join("") + path("M56 83q15-7 30 0t37-1M20 78h12"),
  clouds(55, 24, 0.83) +
    clouds(11, 45, 1.08) +
    path("M73 70h48M88 76h26M17 85h47m8 0h19M41 90h32"),
];
function illustration(i) {
  return (
    '<svg class="illustration" viewBox="0 0 130 100" preserveAspectRatio="xMaxYMax meet" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    pictures[i] +
    "</svg>"
  );
}
