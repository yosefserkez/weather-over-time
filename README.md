# Weather Atlas

Explore the weather on the same calendar day across decades. Pick a place and date to see how often it froze or snowed, find the hottest and wettest years, and compare individual days in the historical record back to 1940.

[Open Weather Atlas](https://yosefserkez.github.io/weather-over-time/)

[![Weather Atlas with the New York City skyline and a chart of December 8 highs and lows from 1940 to 2025](assets/weather-atlas-social.jpg)](https://yosefserkez.github.io/weather-over-time/)

## Explore the dashboard

- Start with today’s date in New York City, search for a city or ZIP code, or allow the browser to use your location. The header shows current conditions independently of the historical date.
- Pick a month and day or step through dates with the arrows. February 29 compares leap years only.
- Click a record card to jump to that year in the sortable history table. Switch between temperature, precipitation and snowfall, and sunshine charts.
- Choose °F or °C to change temperature, precipitation, and wind units together. Export the table as CSV, or share a link to the location, date, units, chart, and selected year. Shared links include the location coordinates.

## Run locally

Weather Atlas uses HTML, CSS, and vanilla JavaScript. From a terminal with Git and Python 3 installed, run:

```sh
git clone https://github.com/yosefserkez/weather-over-time.git
cd weather-over-time
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). The static files run directly in the browser without a build step or API key.

## Where the numbers come from

**Historical weather.** The browser requests daily weather in short windows around the selected date, grouped across several years per request. Recent years appear first, and loading continues automatically back to 1940. New York City has a bundled archive. Other locations reuse windows saved in the visitor’s browser, so nearby date selections can often use data already downloaded. [Open-Meteo historical weather API](https://open-meteo.com/en/docs/historical-weather-api)

**Station fallback.** If the archive is rate-limited or unreachable, the app checks up to two NOAA stations within 50 km for missing years. NOAA rows are marked in the table, and CSV exports identify the source. A dash means the measurement is unavailable. Record cards show how many years contributed to that metric. [NOAA GHCN-Daily dataset](https://doi.org/10.7289/V5D21VHZ)

**Photography.** Location photos come from Wikimedia Commons. Open the photo’s info button for its credit and license. The bundled NYC skyline and social preview use a cropped photograph by King of Hearts. [Original photograph](https://commons.wikimedia.org/wiki/File:Lower_Manhattan_from_Jersey_City_November_2014_panorama_1.jpg) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)

## Deployment

GitHub Pages publishes the repository root from the `main` branch. Push changes to `main` to update the live site. The shared-link preview is a static image at [assets/weather-atlas-social.jpg](assets/weather-atlas-social.jpg), referenced by the Open Graph tags in [index.html](index.html).
