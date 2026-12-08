const $ = (id) => document.getElementById(id);
const NYC = { name: "New York City, NY", lat: 40.7128, lon: -74.006 };
const fields = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "temperature_2m_mean",
  "precipitation_sum",
  "rain_sum",
  "snowfall_sum",
  "sunshine_duration",
  "wind_speed_10m_max",
];
const labels = [
  "Year",
  "Condition",
  "High",
  "Low",
  "Precip",
  "Snow",
  "Sunshine",
  "Max wind",
];
const keys = [
  "year",
  "condition",
  "high",
  "low",
  "precip",
  "snow",
  "sun",
  "wind",
];
const icons = [
  "calendar",
  "partly",
  "temp",
  "temp",
  "drop",
  "snow",
  "sun",
  "wind",
];
const today = new Date(),
  yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
const pad = (n) => String(n).padStart(2, "0");
const endDate =
  yesterday.getFullYear() +
  "-" +
  pad(yesterday.getMonth() + 1) +
  "-" +
  pad(yesterday.getDate());
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2000, i, 1).toLocaleString("en-US", { month: "long" }),
);
let place = NYC,
  daily = null,
  rows = [],
  metric = false,
  mode = "temp",
  sortKey = "year",
  ascending = false,
  chart,
  loadId = 0,
  geoId = 0,
  searchId = 0,
  debounce,
  loading = true,
  controller;
const missing = "—",
  valid = Number.isFinite;
function wmo(c) {
  if (!valid(c)) return [missing, "cloud"];
  if (c <= 1)
    return [c === 0 ? "Clear" : "Mostly clear", c === 0 ? "sun" : "partly"];
  if (c === 2) return ["Partly cloudy", "partly"];
  if (c === 3) return ["Overcast", "cloud"];
  if (c === 45 || c === 48) return ["Fog", "fog"];
  if (c >= 95) return ["Thunderstorm", "storm"];
  if ([71, 73, 75, 77, 85, 86].includes(c)) return ["Snow", "snow"];
  if ([56, 57, 66, 67].includes(c)) return ["Freezing rain", "rain"];
  if ([51, 53, 55].includes(c)) return ["Drizzle", "rain"];
  if ([61, 63, 65, 80, 81, 82].includes(c)) return ["Rain", "rain"];
  return ["Unknown", "cloud"];
}
function days(wanted) {
  const count = new Date(2000, +$("month").value, 0).getDate();
  $("day").replaceChildren(
    ...Array.from({ length: count }, (_, i) => new Option(i + 1, i + 1)),
  );
  $("day").value = Math.min(wanted, count);
}
function filterRows() {
  rows = [];
  if (!daily) return;
  const suffix = "-" + pad($("month").value) + "-" + pad($("day").value);
  daily.time.forEach((date, i) => {
    if (!date.endsWith(suffix) || date > endDate) return;
    const [code, high, low, mean, precip, rain, snow, seconds, wind] =
      fields.map((k) => daily[k][i]);
    if (![code, high, low, mean, precip, rain, snow, seconds, wind].some(valid))
      return;
    const [condition, symbol] = wmo(code);
    rows.push({
      station: daily.station?.[i],
      year: +date.slice(0, 4),
      date,
      code,
      condition,
      symbol,
      high,
      low,
      precip,
      snow,
      sun: valid(seconds) ? seconds / 3600 : null,
      wind,
    });
  });
  rows.sort((a, b) => a.year - b.year);
}
const unit = (k) =>
  ({
    high: metric ? "°C" : "°F",
    low: metric ? "°C" : "°F",
    precip: metric ? "mm" : "in",
    snow: metric ? "mm" : "in",
    sun: "hrs",
    wind: metric ? "km/h" : "mph",
  })[k];
function conv(n, k) {
  if (!valid(n)) return null;
  if (!metric) return n;
  if (k === "high" || k === "low") return ((n - 32) * 5) / 9;
  if (k === "precip" || k === "snow") return n * 25.4;
  if (k === "wind") return n * 1.609344;
  return n;
}
function fmt(n, k) {
  const v = conv(n, k);
  return v === null
    ? missing
    : v.toFixed(
        ["high", "low"].includes(k)
          ? 0
          : ["snow", "precip"].includes(k) && !metric
            ? 2
            : 1,
      );
}
function extreme(k, min = false) {
  return rows.reduce(
    (best, r) =>
      valid(r[k]) && (!best || (min ? r[k] <= best[k] : r[k] >= best[k]))
        ? r
        : best,
    null,
  );
}
function avg(k) {
  const a = rows.filter((r) => valid(r[k]));
  return a.length ? a.reduce((s, r) => s + r[k], 0) / a.length : null;
}
let highlightedYear = null,
  birthdayYear = null,
  revealSharedYear = false;
function cards() {
  const high = extreme("high"),
    low = extreme("low", true),
    wet = extreme("precip"),
    snow = extreme("snow"),
    wind = extreme("wind");
  const counts = new Map();
  rows
    .filter((r) => valid(r.code))
    .forEach((r) =>
      counts.set(r.condition, (counts.get(r.condition) || 0) + 1),
    );
  const common = [...counts].sort((a, b) => b[1] - a[1])[0];
  const withUnit = (n, k) =>
    fmt(n, k) + (valid(n) ? "<em>" + unit(k) + "</em>" : "");
  const year = (r) => (r ? "Recorded in " + r.year : "No observations");
  const entries = [
    [
      "Record high",
      "temp",
      "#fff5ec",
      "#c77243",
      withUnit(high?.high, "high"),
      year(high),
    ],
    [
      "Record low",
      "snow",
      "#eef5ff",
      "#6388be",
      withUnit(low?.low, "low"),
      year(low),
    ],
    [
      "Average high / low",
      "temp",
      "#f0f6ee",
      "#79936a",
      fmt(avg("high"), "high") + "° / " + fmt(avg("low"), "low") + "°",
      "Historical average",
    ],
    [
      "Wettest day",
      "drop",
      "#edf8f7",
      "#518e91",
      withUnit(wet?.precip, "precip"),
      year(wet),
    ],
    [
      "Snowiest day",
      "snow",
      "#eff5fa",
      "#7496b0",
      withUnit(snow?.snow, "snow"),
      year(snow),
    ],
    [
      "Average sunshine",
      "sun",
      "#fff8e7",
      "#c69639",
      withUnit(avg("sun"), "sun"),
      "Per calendar day",
    ],
    [
      "Strongest wind",
      "wind",
      "#f5f1fb",
      "#9581aa",
      withUnit(wind?.wind, "wind"),
      year(wind),
    ],
    [
      "Most common condition",
      rows.find((r) => r.condition === common?.[0])?.symbol || "cloud",
      "#f0f4f6",
      "#7b95a3",
      common?.[0] || missing,
      common ? "Observed in " + common[1] + " years" : "No observations",
    ],
  ];
  const records = {
    0: [high, "high", "Highest so far"],
    1: [low, "low", "Lowest so far"],
    3: [wet, "precip", "Wettest so far"],
    4: [snow, "snow", "Snowiest so far"],
    6: [wind, "wind", "Strongest wind so far"],
  };
  const incomplete =
    loading ||
    rows.length < archiveDates(+$("month").value, +$("day").value).length;
  for (const [index, [record, key, partialTitle]] of Object.entries(records)) {
    if (!record) continue;
    const n = rows.filter((r) => valid(r[key])).length;
    if (incomplete) entries[index][0] = partialTitle;
    entries[index][5] =
      record.year +
      " · " +
      n +
      (n === 1 ? " observed year" : " observed years");
  }
  $("cards").innerHTML = entries
    .map(
      ([title, symbol, bg, ink, value, desc], i) =>
        '<article class="metric" style="--bg:' +
        bg +
        ";--ink:" +
        ink +
        '"><div class="mlabel"><span class="mi">' +
        icon(symbol) +
        "</span>" +
        title +
        '</div><div class="value ' +
        (i === 7 ? "words" : "") +
        '">' +
        (!daily && loading ? '<span class="skeleton"></span>' : value) +
        "</div><small>" +
        (!daily && loading ? "Loading records…" : desc) +
        "</small>" +
        (records[i]?.[0]
          ? '<button class="record-link" data-year="' +
            records[i][0].year +
            '" aria-label="View ' +
            records[i][0].year +
            " history for " +
            title +
            '"><span aria-hidden="true">↗</span></button>'
          : "") +
        illustration(i) +
        "</article>",
    )
    .join("");
}
function revealYear(year) {
  const row = $("year-" + year);
  if (row) {
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: "center" });
  }
}
function selectYear(year) {
  highlightedYear = year;
  table();
  revealYear(year);
}
$("cards").onclick = (e) => {
  const button = e.target.closest("[data-year]");
  if (button) selectYear(+button.dataset.year);
};
function renderInsights() {
  const frequency = $("frequency");
  const dateName = months[$("month").selectedIndex] + " " + $("day").value;
  const clauses = [];
  for (const [key, test, label] of [
    ["low", (v) => v <= 32, "temperatures reached freezing or below"],
    ["snow", (v) => v > 0, "measurable snow fell"],
    ["precip", (v) => v > 0, "precipitation was recorded"],
  ]) {
    const observations = rows.filter((r) => valid(r[key]));
    if (!observations.length) continue;
    const n = observations.filter((r) => test(r[key])).length;
    if (!n && key === "snow") continue;
    clauses.push(label + " in " + n + " of " + observations.length + " years");
    if (clauses.length === 2) break;
  }
  frequency.hidden = !clauses.length;
  frequency.textContent = clauses.length
    ? "On " + dateName + ", " + clauses.join(", and ") + "."
    : "";
  const result = $("birthday-result");
  result.hidden = !birthdayYear;
  if (!birthdayYear) return;
  const row = rows.find((r) => r.year === birthdayYear);
  const label = dateName + ", " + birthdayYear;
  if (!row) {
    result.textContent = loading
      ? "Looking for " + label + "…"
      : "No observation is available for " + label + ".";
    return;
  }
  const observed = rows.filter((r) => valid(r.high));
  const rank = 1 + observed.filter((r) => r.high > row.high).length;
  const tied = observed.filter((r) => r.high === row.high).length > 1;
  const headline = document.createElement("strong");
  headline.textContent = label;
  const summary = document.createElement("p");
  summary.textContent = valid(row.high)
    ? "High of " +
      fmt(row.high, "high") +
      unit("high") +
      " · " +
      (tied ? "Tied for rank " : "Rank ") +
      rank +
      " of " +
      observed.length +
      " by highest temperature" +
      (loading ? " so far." : ".")
    : "The high temperature is unavailable for this observation.";
  const link = document.createElement("button");
  link.textContent = "View year in table ↗";
  link.onclick = () => selectYear(birthdayYear);
  result.replaceChildren(headline, summary, link);
}
function ordered() {
  return [...rows].sort((a, b) => {
    const x = a[sortKey],
      y = b[sortKey];
    if (x == null || y == null) return x == null ? Number(y != null) : -1;
    return (
      (ascending ? 1 : -1) *
      (typeof x === "string" ? x.localeCompare(y) : x - y)
    );
  });
}
function table() {
  $("columns").innerHTML = keys
    .map(
      (k, i) =>
        '<th aria-sort="' +
        (sortKey === k ? (ascending ? "ascending" : "descending") : "none") +
        '"><button data-sort="' +
        k +
        '">' +
        icon(icons[i]) +
        labels[i] +
        (sortKey === k ? (ascending ? " ↑" : " ↓") : "") +
        "</button></th>",
    )
    .join("");
  const sorted = ordered(),
    colors = {
      high: "#e6a18a",
      low: "#91afdb",
      precip: "#88b9bd",
      sun: "#e7c376",
    };
  const scale = Object.fromEntries(
    Object.keys(colors).map((k) => [
      k,
      Math.max(1, ...rows.map((r) => r[k] ?? 0)),
    ]),
  );
  $("body").innerHTML =
    sorted
      .map(
        (r) =>
          '<tr tabindex="-1" id="year-' +
          r.year +
          '"' +
          (r.year === highlightedYear ? ' class="chosen-year"' : "") +
          "><td>" +
          r.year +
          (r.station
            ? ' <small class="station-tag">NOAA</small>'
            : r.year === highlightedYear
              ? ' <small class="station-tag">Open-Meteo</small>'
              : "") +
          "</td><td>" +
          icon(r.symbol) +
          r.condition +
          "</td>" +
          keys
            .slice(2)
            .map(
              (k) =>
                "<td>" +
                fmt(r[k], k) +
                (valid(r[k]) ? " " + unit(k) : "") +
                (colors[k] && valid(r[k])
                  ? '<div class="mini" style="--c:' +
                    colors[k] +
                    ";width:" +
                    Math.max(
                      0,
                      Math.min(
                        100,
                        (100 *
                          (r[k] + (["high", "low"].includes(k) ? 60 : 0))) /
                          (scale[k] + (["high", "low"].includes(k) ? 60 : 0)),
                      ),
                    ) +
                    '%"></div>'
                  : "") +
                "</td>",
            )
            .join("") +
          "</tr>",
      )
      .join("") ||
    '<tr><td colspan="8">' +
      (loading ? "Loading history…" : "No records available for this date.") +
      "</td></tr>";
  $("count").textContent = rows.length + " records";
  const chosen = rows.find((r) => r.year === highlightedYear);
  $("row-detail").hidden = !highlightedYear;
  $("row-detail").textContent = chosen
    ? "Selected year · " +
      chosen.year +
      " · " +
      (chosen.station
        ? "NOAA GHCN-Daily · " +
          chosen.station.name +
          " (" +
          chosen.station.id +
          ")"
        : "Open-Meteo historical archive")
    : highlightedYear
      ? loading
        ? "Looking for " + highlightedYear + "…"
        : "No observation available for " + highlightedYear + "."
      : "";
  if (revealSharedYear && chosen) {
    revealSharedYear = false;
    requestAnimationFrame(() => {
      if (birthdayYear === chosen.year)
        $("birthday-result").scrollIntoView({ block: "center" });
      else revealYear(chosen.year);
    });
  }
}
function draw() {
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  const temp = mode === "temp",
    wet = mode === "wet",
    k = temp ? "high" : wet ? "precip" : "sun";
  const items = temp
    ? [
        ["High temperature", "high", "#de896b"],
        ["Low temperature", "low", "#799dc7"],
        ["10-year avg. high", "avg", "#566579"],
      ]
    : wet
      ? [
          ["Precipitation", "precip", "#569b9f"],
          ["Snowfall", "snow", "#93b3d0"],
        ]
      : [["Sunshine hours", "sun", "#d9a941"]];
  $("legend").innerHTML = items
    .map(
      ([name, key, c]) =>
        '<span class="key"><b style="--c:' +
        c +
        ";" +
        (key === "avg" ? "border-top-style:dashed" : "") +
        '"></b>' +
        name +
        "</span>",
    )
    .join("");
  $("chartdesc").textContent =
    "Year-by-year " +
    (temp
      ? "temperatures"
      : wet
        ? "precipitation and snowfall"
        : "sunshine hours") +
    " on " +
    months[$("month").value - 1] +
    " " +
    $("day").value +
    ".";
  if (!window.Chart) return;
  chart?.destroy();
  const datasets = items.map(([label, key, color]) => ({
    label,
    data: rows.map((r) => {
      if (key !== "avg") return conv(r[key], key);
      if (!daily || r.year - 9 < +daily.time[0].slice(0, 4)) return null;
      const values = rows.filter(
        (v) => v.year > r.year - 10 && v.year <= r.year && valid(v.high),
      );
      return values.length
        ? conv(values.reduce((n, v) => n + v.high, 0) / values.length, "high")
        : null;
    }),
    borderColor: color,
    backgroundColor: temp ? color + "10" : color,
    fill: temp && key !== "avg" ? "origin" : false,
    borderWidth: temp ? 2 : 0,
    borderDash: key === "avg" ? [5, 4] : [],
    tension: 0.22,
    pointRadius: 0,
    pointHoverRadius: 3,
  }));
  const font = { family: "Inter, system-ui, sans-serif", size: 10 };
  chart = new Chart($("chart"), {
    type: temp ? "line" : "bar",
    data: { labels: rows.map((r) => r.year), datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (c) =>
              c.dataset.label +
              "  " +
              Number(c.parsed.y).toFixed(1) +
              " " +
              unit(k),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            autoSkip: true,
            maxTicksLimit: 11,
            maxRotation: 0,
            color: "#788390",
            font,
          },
          border: { display: false },
        },
        y: {
          beginAtZero: !temp,
          grid: { color: "#e9edf1" },
          border: { display: false, dash: [3, 4] },
          ticks: {
            count: 5,
            padding: 8,
            color: "#788390",
            font,
            callback: (v) =>
              Number(v.toFixed(1)) + (temp ? "°" : " " + unit(k)),
          },
        },
      },
    },
  });
}
let currentReading = null,
  currentState = "loading",
  currentRequest;
const currentMaxAge = 15 * 60 * 1000;
function renderCurrent() {
  const box = $("current");
  const c = currentReading?.current;
  const label = document.createElement("small");
  label.textContent =
    currentState === "stale" ? "Last known weather" : "Current weather";
  const reading = document.createElement("strong");
  const detail = document.createElement("small");
  if (c) {
    reading.textContent = fmt(c.temperature_2m, "high") + " " + unit("high");
    detail.textContent =
      wmo(c.weather_code)[0] +
      " · " +
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
        month: "short",
        day: "numeric",
        timeZone: currentReading.zone,
      }).format(c.time * 1000);
  } else {
    reading.textContent =
      currentState === "loading" ? "Loading…" : "Unavailable";
    detail.textContent =
      currentState === "loading"
        ? "Getting local conditions"
        : "Current conditions couldn’t be retrieved.";
  }
  const mark = document.createElement("span");
  mark.className = "current-icon";
  mark.innerHTML = icon(c ? wmo(c.weather_code)[1] : "cloud");
  const copy = document.createElement("div");
  copy.append(label, reading, detail);
  box.replaceChildren(mark, copy);
  if (currentState === "error" || currentState === "stale") {
    const retry = document.createElement("button");
    retry.title = "Retry current weather";
    retry.setAttribute("aria-label", retry.title);
    retry.innerHTML = icon("retry");
    retry.onclick = () => loadCurrent(place, true);
    box.append(retry);
  }
}
async function loadCurrent(p, force = false) {
  const key = "weather-atlas/current/" + locationKey(p);
  if (!force && currentRequest?.key === key && currentState === "loading")
    return;
  currentRequest?.controller.abort();
  const request = { key, controller: new AbortController() };
  currentRequest = request;
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  currentReading = saved;
  if (!force && saved && Date.now() - saved.fetched < currentMaxAge) {
    currentState = "ready";
    renderCurrent();
    return;
  }
  currentState = saved ? "stale" : "loading";
  renderCurrent();
  const timer = setTimeout(() => request.controller.abort(), 15000);
  try {
    const params = new URLSearchParams({
      latitude: p.lat.toFixed(3),
      longitude: p.lon.toFixed(3),
      current: "temperature_2m,weather_code",
      temperature_unit: "fahrenheit",
      timezone: "auto",
      timeformat: "unixtime",
    });
    const data = await json(
      "https://api.open-meteo.com/v1/forecast?" + params,
      request.controller.signal,
    );
    if (currentRequest !== request) return;
    if (!valid(data.current?.temperature_2m) || !valid(data.current.time))
      throw Error("Missing current weather");
    currentReading = {
      current: data.current,
      zone: data.timezone,
      fetched: Date.now(),
    };
    currentState = "ready";
    try {
      localStorage.setItem(key, JSON.stringify(currentReading));
    } catch {}
  } catch {
    if (currentRequest !== request) return;
    currentState = saved ? "stale" : "error";
  } finally {
    clearTimeout(timer);
    if (currentRequest === request) renderCurrent();
  }
}
function render() {
  for (const id of ["month", "day"]) {
    const option = $(id).selectedOptions[0];
    if (option) {
      const trigger = $(id + "-trigger");
      trigger.firstElementChild.textContent = option.text;
      trigger.setAttribute(
        "aria-label",
        (id === "month" ? "Month" : "Day") + ", " + option.text,
      );
    }
  }
  renderCurrent();
  filterRows();
  const dateName = months[$("month").value - 1] + " " + $("day").value;
  const isNYC = locationKey(place) === locationKey(NYC);
  const [city, ...region] = place.name.split(", ");
  const cityName = isNYC ? "New York City" : city;
  $("headline").textContent =
    dateName +
    (city === "Current location" && !isNYC
      ? " at your location"
      : " in " + cityName);
  $("region").textContent = isNYC
    ? "New York, United States"
    : region.join(", ");
  document.title = $("headline").textContent + " · Weather Atlas";
  $("range").innerHTML =
    icon("layers") +
    (rows.length ? rows[0].year + " – " + rows.at(-1).year : "Archive");
  $("coords").textContent =
    Math.abs(place.lat).toFixed(2) +
    "° " +
    (place.lat < 0 ? "S" : "N") +
    ", " +
    Math.abs(place.lon).toFixed(2) +
    "° " +
    (place.lon < 0 ? "W" : "E");
  $("fahr").setAttribute("aria-pressed", !metric);
  $("cels").setAttribute("aria-pressed", metric);
  $("export").disabled = !rows.length;
  for (const section of document.querySelectorAll(
    ".summary,.chartpanel,.tablepanel",
  ))
    section.hidden = !daily && !loading;
  renderInsights();
  cards();
  table();
  draw();
}
function notice(
  title,
  { detail = "", warning = false, retry = false, fallback = false } = {},
) {
  const box = $("notice");
  box.replaceChildren();
  if (!title) return;
  box.dataset.tone = warning ? "warning" : "info";
  const mark = document.createElement("span");
  mark.innerHTML = icon(warning ? "alert" : "info");
  const copy = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = title;
  copy.append(heading);
  if (detail) {
    const text = document.createElement("p");
    text.textContent = detail;
    copy.append(text);
  }
  box.append(mark, copy);
  if (retry || fallback) {
    const actions = document.createElement("div");
    actions.className = "notice-actions";
    if (retry) {
      const button = document.createElement("button");
      button.innerHTML = icon("retry") + "Retry download";
      button.onclick = () => load(place, true);
      actions.append(button);
    }
    if (fallback) {
      const button = document.createElement("button");
      button.textContent = "View NYC archive";
      button.onclick = () => {
        ++geoId;
        load(NYC);
      };
      actions.append(button);
    }
    box.append(actions);
  }
}
function archiveProblem(error) {
  if (error.status === 429) {
    const period = /hour/i.test(error.message)
      ? "hourly"
      : /minute/i.test(error.message)
        ? "per-minute"
        : /day|daily/i.test(error.message)
          ? "daily"
          : "request";
    return [
      "Weather download paused",
      "Open-Meteo reached its " +
        period +
        " limit. " +
        (error.retryAfter ||
          (/hour/i.test(error.message)
            ? "Try again in an hour."
            : /minute/i.test(error.message)
              ? "Try again in a minute."
              : /daily|day/i.test(error.message)
                ? "Try again tomorrow."
                : "Try again later.")),
    ];
  }
  if (!navigator.onLine)
    return ["You’re offline", "Reconnect to download weather records."];
  if (error.name === "AbortError")
    return [
      "The download timed out",
      "Open-Meteo took too long to respond. Retry the download in a moment.",
    ];
  if (error instanceof TypeError)
    return [
      "Weather service unreachable",
      "Your browser couldn’t reach Open-Meteo. Check your connection and retry.",
    ];
  if (error.status >= 500)
    return [
      "Weather service temporarily unavailable",
      "Open-Meteo couldn’t complete the request. Try again later.",
    ];
  return [
    "Weather download interrupted",
    error.message + " Retry the download or choose another location.",
  ];
}
async function json(url, signal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw Error("Request failed");
  return r.json();
}
const cache = new Map();
const locationKey = (p) => p.lat.toFixed(3) + "," + p.lon.toFixed(3);

const windowCache = new Map();
let activeSelection = "",
  cooldown = null;
const cooldownKey = "weather-atlas/archive-cooldown";
function archiveDates(month, day) {
  const dates = [];
  for (let year = yesterday.getFullYear(); year >= 1940; year--) {
    if (day > new Date(year, month, 0).getDate()) continue;
    const date = year + "-" + pad(month) + "-" + pad(day);
    if (date <= endDate) dates.push(date);
  }
  return dates;
}
function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function writeSaved(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
function checkCooldown() {
  const saved = readSaved(cooldownKey);
  const until = Math.max(saved?.until || 0, cooldown?.until || 0);
  if (until <= Date.now()) return;
  const error = new Error((saved?.until === until ? saved : cooldown).reason);
  error.status = 429;
  error.retryAfter =
    "Try again after " +
    new Date(until).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }) +
    ".";
  throw error;
}
async function archiveBatch(p, ranges, signal) {
  checkCooldown();
  const params = new URLSearchParams({
    latitude: ranges.map(() => p.lat.toFixed(3)).join(","),
    longitude: ranges.map(() => p.lon.toFixed(3)).join(","),
    timezone: "auto",
    start_date: ranges.map((r) => r[0]).join(","),
    end_date: ranges.map((r) => r[1]).join(","),
    daily: fields.join(","),
    temperature_unit: "fahrenheit",
    precipitation_unit: "inch",
    wind_speed_unit: "mph",
  });
  const request = new AbortController();
  const cancel = () => request.abort();
  signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(cancel, 45000);
  try {
    const response = await fetch(
      "https://archive-api.open-meteo.com/v1/archive?" + params,
      { signal: request.signal },
    );
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const error = new Error(
        body.reason ||
          (response.status === 429
            ? "The weather service has reached its request limit. Please try again later."
            : "The weather service returned HTTP " + response.status + "."),
      );
      error.status = response.status;
      const header = response.headers.get("Retry-After");
      if (error.status === 429) {
        const fallbackSeconds = /daily|day/i.test(error.message)
          ? 86400
          : /hour/i.test(error.message)
            ? 3600
            : 60;
        const parsed =
          header &&
          (/^\d+$/.test(header)
            ? Number(header)
            : (Date.parse(header) - Date.now()) / 1000);
        cooldown = {
          until: Date.now() + 1000 * (parsed > 0 ? parsed : fallbackSeconds),
          reason: error.message,
        };
        writeSaved(cooldownKey, cooldown);
      }
      if (header) {
        const seconds = /^\d+$/.test(header)
          ? Number(header)
          : (Date.parse(header) - Date.now()) / 1000;
        if (Number.isFinite(seconds) && seconds > 0) {
          const minutes = Math.ceil(seconds / 60);
          error.retryAfter =
            "Try again in " +
            minutes +
            (minutes === 1 ? " minute." : " minutes.");
        }
      }
      throw error;
    }
    const data = await response.json();
    const batches = (Array.isArray(data) ? data : [data]).map(
      (item) => item.daily,
    );
    if (
      batches.length !== ranges.length ||
      !batches.every(
        (batch, i) =>
          batch?.time?.[0] === ranges[i][0] &&
          batch.time.at(-1) === ranges[i][1] &&
          fields.every(
            (k) =>
              Array.isArray(batch[k]) && batch[k].length === batch.time.length,
          ),
      )
    )
      throw new Error("The weather service returned an incomplete batch.");
    return batches;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}
let dayStepTimer;
async function load(p, force = false) {
  clearTimeout(dayStepTimer);
  if (Math.abs(p.lat - NYC.lat) < 0.005 && Math.abs(p.lon - NYC.lon) < 0.005) {
    p.lat = NYC.lat;
    p.lon = NYC.lon;
  }
  const key = locationKey(p),
    month = +$("month").value,
    day = +$("day").value;
  const selection = key + "/" + month + "/" + day;
  if (key !== locationKey(place) || !controller) {
    loadCityPhoto(p);
    loadCurrent(p);
  }
  place = p;
  if (!force && loading && controller && activeSelection === selection) {
    render();
    return;
  }
  activeSelection = selection;

  const id = ++loadId;
  controller?.abort();
  controller = new AbortController();
  const signal = controller.signal;
  const dates = archiveDates(month, day);
  const startDay = 1 + 14 * Math.floor((day - 1) / 14);
  const bucket =
    "weather-atlas/window-v2/" + key + "/" + month + "/" + startDay;
  const records = windowCache.get(bucket) || {};
  windowCache.set(bucket, records);
  const observations = new Map();
  function showRecords() {
    const fromStation = (d) => observations.has(d) && !records[d]?.some(valid);
    const selected = dates
      .filter((d) => records[d] || observations.has(d))
      .reverse();
    daily = selected.length
      ? Object.fromEntries([
          ["time", selected],
          [
            "station",
            selected.map((d) =>
              fromStation(d) ? observations.get(d).station : null,
            ),
          ],
          ...fields.map((k, i) => [
            k,
            selected.map((d) =>
              fromStation(d) ? observations.get(d).values[i] : records[d][i],
            ),
          ]),
        ])
      : null;
    render();
  }
  loading = true;
  notice("");
  showRecords();
  try {
    // Reuse contiguous archives saved by earlier versions and the bundled NYC archive.
    if (!cache.has(key)) {
      let legacy;
      try {
        const disk = await window.caches?.open("weather-atlas-archives-v1");
        legacy = await (
          await disk?.match(new URL("./weather-cache/v1/" + key, location.href))
        )?.json();
      } catch {}
      if (id !== loadId) return;
      if (key === locationKey(NYC)) {
        try {
          const local = await json("data/nyc.json", signal);
          legacy = [legacy, local.daily];
        } catch {}
      }
      if (id !== loadId) return;
      cache.set(
        key,
        [legacy].flat().filter((x) => x?.time?.length),
      );
    }
    for (const data of cache.get(key)) {
      for (const date of dates) {
        // Older archives contain a consecutive row for every UTC calendar day.
        const i = (Date.parse(date) - Date.parse(data.time[0])) / 86400000;
        if (data.time[i] === date)
          records[date] = fields.map((k) => data[k][i]);
      }
    }
    Object.assign(records, readSaved(bucket));
    showRecords();
    const legacyContains = (d) =>
      cache.get(key).some((a) => d >= a.time[0] && d <= a.time.at(-1));
    function missingRange(date) {
      const prefix = date.slice(0, 8);
      const lastDay = Math.min(
        startDay + 13,
        new Date(+date.slice(0, 4), month, 0).getDate(),
      );
      const missing = (d) => !records[d] && !legacyContains(d);
      let first = day,
        last = day;
      while (first > startDay && missing(prefix + pad(first - 1))) first--;
      while (
        last < lastDay &&
        prefix + pad(last + 1) <= endDate &&
        missing(prefix + pad(last + 1))
      )
        last++;
      return [prefix + pad(first), prefix + pad(last)];
    }
    async function fetchGroup() {
      if (signal.aborted) return;
      Object.assign(records, readSaved(bucket));
      const missing = dates.filter((date) => !records[date]);
      if (!missing.length) return;
      const count = dates.length - missing.length;
      const group = missing.slice(0, count === 0 ? 5 : 10);
      notice("Loading weather history…", {
        detail:
          "Fetching " +
          group.at(-1).slice(0, 4) +
          "–" +
          group[0].slice(0, 4) +
          " · " +
          count +
          " of " +
          dates.length +
          " years checked.",
      });
      const batches = await archiveBatch(p, group.map(missingRange), signal);
      if (id !== loadId) return;
      const updated = readSaved(bucket) || {};
      for (const batch of batches)
        batch.time.forEach((d, i) => {
          const values = fields.map((k) => batch[k][i]);
          records[d] = values;
          if (
            values.some(valid) ||
            Date.parse(endDate) - Date.parse(d) > 7 * 86400000
          )
            updated[d] = values;
        });
      writeSaved(bucket, updated);
    }
    while (dates.some((date) => !records[date])) {
      if (navigator.locks)
        await navigator.locks.request(bucket, { signal }, fetchGroup);
      else await fetchGroup();
      if (id !== loadId) return;
      showRecords();
    }
    notice("");
  } catch (error) {
    if (id !== loadId) return;
    const [title, explanation] = archiveProblem(error);
    const used = [];
    if (
      error.status === 429 ||
      error.status >= 500 ||
      error instanceof TypeError ||
      error.name === "AbortError"
    ) {
      notice("Checking nearby NOAA stations…", { detail: explanation });
      try {
        const candidates = await nearbyStations(p, signal);
        for (const station of candidates) {
          if (signal.aborted) return;
          const gaps = dates.filter(
            (d) => !records[d]?.some(valid) && !observations.has(d),
          );
          if (!gaps.length) break;
          let text;
          try {
            text = await stationFile(station.id, signal);
          } catch {
            continue;
          }
          if (id !== loadId) return;
          const found = stationRecords(text, station, month, day);
          let added = 0;
          for (const date of gaps) {
            if (found.has(date)) {
              observations.set(date, { values: found.get(date), station });
              added++;
            }
          }
          if (added) {
            used.push(
              station.name + " (" + station.distance.toFixed(1) + " km)",
            );
            showRecords();
            notice("Checking station coverage through 1940…");
          }
        }
      } catch {}
      if (id !== loadId) return;
    }
    if (used.length) {
      notice(
        "NOAA station history · " +
          rows.length +
          " of " +
          dates.length +
          " years available",
        {
          detail:
            explanation +
            " Station observations: " +
            used.join("; ") +
            ". NOAA rows are marked in the table. Dashes indicate unavailable measurements.",
          retry: true,
        },
      );
      return;
    }
    notice(title, {
      detail:
        explanation +
        " " +
        (daily
          ? "Showing available history for the selected date."
          : "No records are saved for this date yet."),
      warning: true,
      retry: true,
      fallback: !daily && key !== locationKey(NYC),
    });
  } finally {
    if (id === loadId) {
      loading = false;
      render();
    }
  }
}
function locate(manual = false) {
  const id = ++geoId;
  if (!navigator.geolocation) {
    if (manual)
      notice(
        "Your browser does not support location access. Search for a city instead.",
      );
    return;
  }
  if (manual) notice("Finding your location…");
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      if (id !== geoId) return;
      const { latitude: lat, longitude: lon } = pos.coords;
      const p = { name: "Current location", lat, lon };
      load(p);
      try {
        const g = await json(
          "https://api.bigdatacloud.net/data/reverse-geocode-client?" +
            new URLSearchParams({
              latitude: lat,
              longitude: lon,
              localityLanguage: "en",
            }),
          AbortSignal.timeout(6000),
        );
        if (id !== geoId || place !== p) return;
        p.name =
          [g.city || g.locality, g.principalSubdivision || g.countryName]
            .filter(Boolean)
            .join(", ") || p.name;
        render();
      } catch {}
    },
    (error) => {
      if (manual && id === geoId) {
        const title =
          error.code === 1
            ? "Location access is off"
            : error.code === 3
              ? "Finding your location timed out"
              : "Your location is unavailable";
        const detail =
          error.code === 1
            ? "Allow location access in your browser’s site settings, or search for a city or ZIP code."
            : "Try Use my location again, or search for a city or ZIP code.";
        notice(title, { detail, warning: true });
      }
    },
    { timeout: manual ? 10000 : 3500, maximumAge: 300000 },
  );
}
function closeSearch() {
  ++searchId;
  clearTimeout(debounce);
  $("results").hidden = true;
}
$("query").oninput = () => {
  closeSearch();
  const id = searchId,
    q = $("query").value.trim();
  if (q.length < 2) return;
  debounce = setTimeout(async () => {
    try {
      const data = await json(
        "https://geocoding-api.open-meteo.com/v1/search?" +
          new URLSearchParams({ name: q, count: 5, language: "en" }),
        AbortSignal.timeout(7000),
      );
      if (id !== searchId) return;
      const box = $("results");
      box.replaceChildren();
      box.hidden = false;
      for (const r of data.results || []) {
        const b = document.createElement("button");
        const name = [
          ...new Set([r.name, r.admin1, r.country].filter(Boolean)),
        ].join(", ");
        b.textContent = name;
        b.onclick = () => {
          ++geoId;
          closeSearch();
          $("query").value = "";
          load({ name, lat: r.latitude, lon: r.longitude });
        };
        box.append(b);
      }
      if (!box.children.length) box.textContent = "No matching locations.";
    } catch {
      if (id === searchId) {
        $("results").hidden = false;
        $("results").textContent = "Search unavailable. Please try again.";
      }
    }
  }, 240);
};
document.addEventListener("click", (e) => {
  if (!e.target.closest(".searchbox")) closeSearch();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSearch();
  if (!$("results").hidden && e.target.closest(".searchbox")) {
    const bs = [...$("results").querySelectorAll("button")],
      index = bs.indexOf(document.activeElement);
    if (bs.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      bs[
        (index + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length
      ].focus();
    }
    if (e.key === "Enter" && e.target === $("query")) bs[0]?.click();
  }
});
$("geo").onclick = () => locate(true);
$("month").replaceChildren(...months.map((m, i) => new Option(m, i + 1)));
const dateMenu = $("date-menu"),
  dateOptions = $("date-options");
let picker = null,
  activeIndex = 0,
  datePrefix = "",
  lastKeyTime = 0;
function closeDateMenu() {
  if (!picker) return;
  const button = $(picker + "-trigger");
  button.setAttribute("aria-expanded", "false");
  button.removeAttribute("aria-activedescendant");
  dateMenu.hidden = true;
  picker = null;
}
function positionDateMenu() {
  if (!picker) return;
  const rect = document.querySelector(".date-entry").getBoundingClientRect();
  const below = innerHeight - rect.bottom - 12,
    above = rect.top - 12;
  const up = below < dateMenu.scrollHeight && above > below;
  dateMenu.style.maxHeight = Math.max(60, up ? above : below) + "px";
  dateMenu.style.left =
    Math.max(8, Math.min(rect.left, innerWidth - dateMenu.offsetWidth - 8)) +
    "px";
  dateMenu.style.top =
    (up ? rect.top - dateMenu.offsetHeight - 5 : rect.bottom + 5) + "px";
}
function highlightDate(index) {
  activeIndex = Math.max(0, Math.min(index, dateOptions.children.length - 1));
  dateOptions.querySelector(".active")?.classList.remove("active");
  const option = dateOptions.children[activeIndex];
  option.classList.add("active");
  $(picker + "-trigger").setAttribute("aria-activedescendant", option.id);
  const offset = option.offsetTop;
  if (offset < dateMenu.scrollTop) dateMenu.scrollTop = offset;
  else if (
    offset + option.offsetHeight >
    dateMenu.scrollTop + dateMenu.clientHeight
  )
    dateMenu.scrollTop = offset + option.offsetHeight - dateMenu.clientHeight;
}
function openDateMenu(id) {
  closeDateMenu();
  picker = id;
  datePrefix = "";
  const select = $(id);
  dateMenu.dataset.picker = id;
  $("date-menu-title").textContent =
    id === "month"
      ? "Choose a month"
      : months[$("month").selectedIndex] + " · Choose a day";
  dateOptions.replaceChildren(
    ...Array.from(select.options, (o, i) => {
      const item = document.createElement("div");
      item.className = "date-option";
      item.id = "date-option-" + i;
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(o.selected));
      item.setAttribute("aria-label", o.text);
      item.textContent = id === "month" ? o.text.slice(0, 3) : o.text;
      return item;
    }),
  );
  $(id + "-trigger").setAttribute("aria-expanded", "true");
  dateMenu.hidden = false;
  positionDateMenu();
  highlightDate(select.selectedIndex);
}
function chooseDate(index) {
  const select = $(picker);
  closeDateMenu();
  select.selectedIndex = index;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}
dateOptions.onpointerdown = (e) => e.preventDefault();
dateOptions.onclick = (e) => {
  const item = e.target.closest('[role="option"]');
  if (item && picker)
    chooseDate(Array.from(dateOptions.children).indexOf(item));
};
for (const id of ["month", "day"]) {
  const button = $(id + "-trigger");
  button.onclick = () => (picker === id ? closeDateMenu() : openDateMenu(id));
  button.onblur = closeDateMenu;
  button.onkeydown = (e) => {
    if (e.key === "Escape" && picker) {
      e.preventDefault();
      closeDateMenu();
      return;
    }
    if (e.key === "Tab") {
      closeDateMenu();
      return;
    }
    if ((e.key === "Enter" || e.key === " ") && picker) {
      e.preventDefault();
      chooseDate(activeIndex);
      return;
    }
    const cols = id === "month" ? 3 : 7;
    const steps = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -cols,
      ArrowDown: cols,
    };
    if (e.key in steps || e.key === "Home" || e.key === "End") {
      e.preventDefault();
      const wasOpen = picker === id;
      if (!wasOpen) openDateMenu(id);
      if (e.key === "Home") highlightDate(0);
      else if (e.key === "End") highlightDate(dateOptions.children.length - 1);
      else if (wasOpen) highlightDate(activeIndex + steps[e.key]);
    } else if (
      e.key.length === 1 &&
      !e.ctrlKey &&
      !e.metaKey &&
      /[a-z0-9]/i.test(e.key)
    ) {
      e.preventDefault();
      if (picker !== id) openDateMenu(id);
      datePrefix =
        (Date.now() - lastKeyTime < 700 ? datePrefix : "") +
        e.key.toLowerCase();
      lastKeyTime = Date.now();
      const match = Array.from($(id).options).findIndex((o) =>
        o.text.toLowerCase().startsWith(datePrefix),
      );
      if (match >= 0) highlightDate(match);
    }
  };
}
document.addEventListener("pointerdown", (e) => {
  if (picker && !e.target.closest("#date-menu,.date-trigger")) closeDateMenu();
});
window.addEventListener("resize", positionDateMenu);
window.addEventListener("scroll", positionDateMenu);
function clearYearSelection() {
  highlightedYear = null;
  birthdayYear = null;
  revealSharedYear = false;
}
$("birthday-date").max = endDate;
$("birthday-form").onsubmit = (e) => {
  e.preventDefault();
  if (!$("birthday-form").reportValidity()) return;
  const [year, month, day] = $("birthday-date").value.split("-").map(Number);
  highlightedYear = year;
  birthdayYear = year;
  revealSharedYear = false;
  if (month === +$("month").value && day === +$("day").value) {
    render();
    return;
  }
  $("month").value = month;
  days(day);
  load(place);
};
function shareURL() {
  const url = new URL(location.href);
  const q = new URLSearchParams({
    lat: place.lat.toFixed(3),
    lon: place.lon.toFixed(3),
    place: place.name,
    date: pad($("month").value) + "-" + pad($("day").value),
    unit: metric ? "C" : "F",
    chart: mode,
  });
  if (highlightedYear) q.set("year", highlightedYear);
  if (birthdayYear && birthdayYear === highlightedYear) q.set("compare", "1");
  url.hash = q.toString();
  return url.href;
}
$("share-view").onclick = () => {
  $("share-url").value = shareURL();
  $("share-description").textContent =
    $("headline").textContent +
    (highlightedYear ? " · Selected year " + highlightedYear : "") +
    ". This link includes the location coordinates.";
  $("copy-status").textContent = "";
  $("share-dialog").showModal();
};
$("copy-view").onclick = async () => {
  const input = $("share-url");
  try {
    await navigator.clipboard.writeText(input.value);
    $("copy-status").textContent = "Link copied.";
  } catch {
    input.focus();
    input.select();
    $("copy-status").textContent = "Select Copy to copy the highlighted link.";
  }
};
function restoreSharedView() {
  const q = new URLSearchParams(location.hash.slice(1));
  if (
    !q.get("lat")?.trim() ||
    !q.get("lon")?.trim() ||
    !/^\d{2}-\d{2}$/.test(q.get("date") || "")
  )
    return false;
  const lat = Number(q.get("lat")),
    lon = Number(q.get("lon"));
  const [month, day] = q.get("date").split("-").map(Number);
  if (
    !valid(lat) ||
    !valid(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > new Date(2000, month, 0).getDate()
  )
    return false;
  ++geoId;
  clearYearSelection();
  $("month").value = month;
  days(day);
  metric = q.get("unit") === "C";
  mode = ["temp", "wet", "sun"].includes(q.get("chart"))
    ? q.get("chart")
    : "temp";
  const year = Number(q.get("year"));
  if (
    Number.isInteger(year) &&
    year >= 1940 &&
    year <= yesterday.getFullYear()
  ) {
    highlightedYear = year;
    if (q.get("compare") === "1" && day <= new Date(year, month, 0).getDate()) {
      birthdayYear = year;
      $("birthday-date").value = year + "-" + q.get("date");
    }
    revealSharedYear = true;
  }
  load({
    name: (q.get("place") || "Selected location").slice(0, 180),
    lat,
    lon,
  });
  return true;
}
function stepDay(direction) {
  clearYearSelection();
  closeDateMenu();
  const date = new Date(
    2000,
    +$("month").value - 1,
    +$("day").value + direction,
  );
  $("month").value = date.getMonth() + 1;
  days(date.getDate());
  clearTimeout(dayStepTimer);
  ++loadId;
  controller?.abort();
  activeSelection = "";
  daily = null;
  loading = true;
  notice("");
  render();
  dayStepTimer = setTimeout(() => load(place, true), 220);
}
$("prev-day").onclick = () => stepDay(-1);
$("next-day").onclick = () => stepDay(1);
function resetDate() {
  clearYearSelection();
  const d = new Date();
  $("month").value = d.getMonth() + 1;
  days(d.getDate());
  load(place);
}
$("today").onclick = resetDate;
$("month").onchange = () => {
  clearYearSelection();
  days(+$("day").value);
  load(place);
};
$("day").onchange = () => {
  clearYearSelection();
  load(place);
};
$("fahr").onclick = () => {
  metric = false;
  render();
};
$("cels").onclick = () => {
  metric = true;
  render();
};
document.querySelector(".tabs").onclick = (e) => {
  const b = e.target.closest("[data-mode]");
  if (b) {
    mode = b.dataset.mode;
    draw();
  }
};
$("columns").onclick = (e) => {
  const b = e.target.closest("[data-sort]");
  if (b) {
    ascending =
      sortKey === b.dataset.sort ? !ascending : b.dataset.sort === "condition";
    sortKey = b.dataset.sort;
    table();
  }
};
$("export").onclick = () => {
  const header = labels.map((l, i) =>
    i < 2 ? l : l + " (" + unit(keys[i]) + ")",
  );
  const lines = [
    ["Location", "Date", "Source", ...header],
    ...ordered().map((r) => [
      place.name,
      r.date,
      r.station
        ? "NOAA GHCN-Daily " + r.station.id + " — " + r.station.name
        : "Open-Meteo",
      r.year,
      r.condition,
      ...keys.slice(2).map((k) => (valid(r[k]) ? fmt(r[k], k) : "")),
    ]),
  ];
  const csv = lines
    .map((line) =>
      line.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download =
    "weather-atlas-" +
    place.name.split(",")[0] +
    "-" +
    pad($("month").value) +
    "-" +
    pad($("day").value) +
    ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.i)));
if (!restoreSharedView()) {
  resetDate();
  locate();
}
window.addEventListener("hashchange", restoreSharedView);
setInterval(() => {
  if (!document.hidden) loadCurrent(place);
}, currentMaxAge);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) loadCurrent(place);
});

function chartLibrary(src, onerror) {
  const s = document.createElement("script");
  s.src = src;
  s.onload = draw;
  s.onerror = onerror;
  document.head.append(s);
}
let fallback = false;
function localChart() {
  if (!window.Chart && !fallback) {
    fallback = true;
    chartLibrary("vendor/chart.umd.js", () =>
      notice(
        "The chart library could not load. Yearly values are available in the table.",
      ),
    );
  }
}
chartLibrary(
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.8/dist/chart.umd.min.js",
  localChart,
);
setTimeout(localChart, 900);
