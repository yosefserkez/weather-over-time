// GHCN-Daily station metadata and fixed-width format: NOAA NCEI, GHCN-Daily v3.
let ghcnDirectory;
async function nearbyStations(place, signal) {
  if (!ghcnDirectory)
    ghcnDirectory = await json("data/ghcn-stations.json", signal);
  const rad = Math.PI / 180;
  return ghcnDirectory
    .filter((s) => Math.abs(s[1] - place.lat) < 0.46)
    .map(([id, lat, lon, name, start, end]) => {
      const a =
        Math.sin(((lat - place.lat) * rad) / 2) ** 2 +
        Math.cos(lat * rad) *
          Math.cos(place.lat * rad) *
          Math.sin(((lon - place.lon) * rad) / 2) ** 2;
      const distance = 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
      return {
        id,
        name,
        distance,
        score:
          distance +
          0.45 * (start - 1940 + Math.max(0, yesterday.getFullYear() - end)),
      };
    })
    .filter((s) => s.distance <= 50)
    .sort((a, b) => a.score - b.score)
    .slice(0, 2);
}
const ghcnElements = {
  TMAX: ["temperature_2m_max", (v) => 32 + v * 0.18],
  TMIN: ["temperature_2m_min", (v) => 32 + v * 0.18],
  PRCP: ["precipitation_sum", (v) => v / 254],
  SNOW: ["snowfall_sum", (v) => v / 25.4],
  TSUN: ["sunshine_duration", (v) => v * 60],
};
function stationRecords(text, station, month, day) {
  const records = new Map();
  const offset = 21 + (day - 1) * 8;
  for (const line of text.split("\n")) {
    if (line.slice(0, 11) !== station.id || +line.slice(15, 17) !== month)
      continue;
    const type = ghcnElements[line.slice(17, 21)];
    const value = Number(line.slice(offset, offset + 5));
    if (
      !type ||
      line[offset + 6] !== " " ||
      !Number.isFinite(value) ||
      value === -9999
    )
      continue;
    const date = line.slice(11, 15) + "-" + pad(month) + "-" + pad(day);
    if (date < "1940-01-01" || date > endDate) continue;
    if (!records.has(date)) records.set(date, Array(fields.length).fill(null));
    records.get(date)[fields.indexOf(type[0])] = type[1](value);
  }
  return records;
}
async function stationFile(id, signal) {
  const url =
    "https://www.ncei.noaa.gov/pub/data/ghcn/daily/all/" + id + ".dly";
  let disk, saved;
  try {
    disk = await caches.open("weather-atlas-ghcn-v1");
    saved = await disk.match(url);
  } catch {}
  if (saved && Date.now() - Number(saved.headers.get("X-Saved-At")) < 86400000)
    return saved.text();
  try {
    const response = await fetch(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(18000)]),
    });
    if (!response.ok) throw Error("Station file unavailable");
    const text = await response.text();
    if (!text.startsWith(id)) throw Error("Invalid station file");
    try {
      await disk?.put(
        url,
        new Response(text, { headers: { "X-Saved-At": String(Date.now()) } }),
      );
    } catch {}
    return text;
  } catch (error) {
    if (saved && !signal.aborted) return saved.text();
    throw error;
  }
}
