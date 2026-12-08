// Photo requests follow coordinates independently of the selected historical date.
const nycPhoto = {
  src: "assets/manhattan.jpg",
  title: "Lower Manhattan from Jersey City",
  author: "King of Hearts",
  license: "CC BY-SA 3.0",
  terms: "https://creativecommons.org/licenses/by-sa/3.0/",
  source:
    "https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Jersey_City_November_2014_panorama_1.jpg",
};
let photoKey, photoController;
const creditInfo = document.getElementById("photo-info");
const creditTrigger = document.getElementById("credit-trigger");
const creditPanel = document.getElementById("photo-credit");
let creditPinned = false;
function setCredit(open) {
  creditPanel.hidden = !open;
  creditTrigger.setAttribute("aria-expanded", String(open));
  if (!open) creditPinned = false;
}
creditInfo.onpointerenter = (e) => {
  if (e.pointerType === "mouse") setCredit(true);
};
creditInfo.onpointerleave = () => {
  if (!creditPinned && !creditInfo.contains(document.activeElement))
    setCredit(false);
};
creditInfo.onfocusin = () => setCredit(true);
creditInfo.onfocusout = (e) => {
  if (!creditInfo.contains(e.relatedTarget)) setCredit(false);
};
creditTrigger.onclick = () => {
  creditPinned = !creditPinned;
  setCredit(creditPinned);
};
document.addEventListener("pointerdown", (e) => {
  if (!creditInfo.contains(e.target)) setCredit(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !creditPanel.hidden) {
    if (creditInfo.contains(document.activeElement)) creditTrigger.focus();
    setCredit(false);
  }
});
function photoCredit(photo) {
  const source = document.createElement("a"),
    terms = document.createElement("a");
  source.href = photo.source;
  source.textContent = photo.author || "Wikimedia Commons";
  source.title = photo.title;
  terms.href = photo.terms;
  terms.textContent = photo.license;
  const box = document.getElementById("photo-credit");
  box.replaceChildren("Photo · ", source, " · ", terms);
  creditInfo.hidden = false;
}
function photoCandidates(pages, city) {
  const result = [];
  for (const page of Object.values(pages || {})) {
    const info = page.imageinfo?.[0],
      meta = info?.extmetadata;
    if (
      !meta ||
      info.mime !== "image/jpeg" ||
      info.width < 700 ||
      info.width / info.height < 1.15 ||
      meta.Restrictions?.value
    )
      continue;
    const license = meta.LicenseShortName?.value || "";
    if (!/^(CC BY(?:-SA)? [1-4]\.0|CC0|Public domain)$/i.test(license))
      continue;
    const text = (meta.Attribution?.value || meta.Artist?.value || "").replace(
      /<[^>]*>/g,
      " ",
    );
    const author = new DOMParser()
      .parseFromString(text, "text/html")
      .body.textContent.replace(/\s+/g, " ")
      .trim();
    const terms =
      meta.LicenseUrl?.value ||
      (license === "CC0"
        ? "https://creativecommons.org/publicdomain/zero/1.0/"
        : "https://creativecommons.org/publicdomain/mark/1.0/");
    if (
      !/^https?:\/\/creativecommons\.org\//i.test(terms) ||
      (!author && license.startsWith("CC BY"))
    )
      continue;
    const title = page.title.replace(/^File:/, "").replace(/\.jpe?g$/i, "");
    if (
      /portrait|couple|interior|selfie|logo|construction|ceremony|protest|demonstration|plaque|ticket|diagram|map of/i.test(
        title,
      )
    )
      continue;
    const score =
      (/panorama|skyline|cityscape|aerial/i.test(title) ? 9 : 0) +
      (/river|waterfront|harbo[u]?r|bridge|city hall|downtown|old town|landscape|mountain/i.test(
        title,
      )
        ? 4
        : 0) +
      (title.toLowerCase().includes(city.toLowerCase()) ? 2 : 0) +
      Math.min(info.width / info.height, 3);
    result.push({
      score,
      src: info.thumburl,
      title,
      author,
      license,
      terms,
      source: info.descriptionurl,
    });
  }
  return result.sort((a, b) => b.score - a.score);
}
async function loadCityPhoto(place) {
  const key = locationKey(place);
  if (photoKey === key) return;
  photoKey = key;
  photoController?.abort();
  const controller = new AbortController();
  photoController = controller;
  const display = document.getElementById("city-photo");
  display.hidden = true;
  display.removeAttribute("src");
  setCredit(false);
  creditInfo.hidden = true;
  const savedKey = "weather-atlas/photo-v1/" + key;
  async function show(photo) {
    if (!photo?.src || controller.signal.aborted) return false;
    const img = new Image();
    img.src = photo.src;
    try {
      await img.decode();
    } catch {
      return false;
    }
    if (controller.signal.aborted) return false;
    display.src = img.src;
    display.hidden = false;
    photoCredit(photo);
    return true;
  }
  if (key === locationKey(NYC)) {
    await show(nycPhoto);
    return;
  }
  try {
    const saved = JSON.parse(localStorage.getItem(savedKey));
    if (
      saved &&
      Date.now() - saved.at < 30 * 86400000 &&
      (await show(saved.photo))
    )
      return;
  } catch {}
  const timer = setTimeout(() => controller.abort(), 18000);
  try {
    for (const radius of [2500, 10000]) {
      if (controller.signal.aborted) return;
      const q = new URLSearchParams({
        action: "query",
        format: "json",
        origin: "*",
        generator: "geosearch",
        ggscoord: place.lat + "|" + place.lon,
        ggsradius: radius,
        ggsnamespace: 6,
        ggslimit: 35,
        prop: "imageinfo",
        iiprop: "url|mime|size|extmetadata",
        iiextmetadatafilter:
          "Artist|Attribution|LicenseShortName|LicenseUrl|Restrictions",
        iiurlwidth: 960,
      });
      const response = await fetch(
        "https://commons.wikimedia.org/w/api.php?" + q,
        { signal: controller.signal },
      );
      if (!response.ok) return;
      const body = await response.json();
      for (const photo of photoCandidates(
        body.query?.pages,
        place.name.split(",")[0],
      ).slice(0, 3)) {
        if (await show(photo)) {
          try {
            localStorage.setItem(
              savedKey,
              JSON.stringify({ at: Date.now(), photo }),
            );
          } catch {}
          return;
        }
      }
    }
  } catch {
  } finally {
    clearTimeout(timer);
  }
}
