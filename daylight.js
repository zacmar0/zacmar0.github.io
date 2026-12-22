// NOAA fractional-year approximation. Use UTC throughout, including near the date line.
function sunAboveHorizon(date, [latitude, longitude]) {
  const rad = Math.PI / 180;
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0);
  const f = (2 * Math.PI * (date.getTime() - start - 43200000)) / (Date.UTC(year + 1, 0) - start);
  const { sin, cos } = Math;
  const equation =
    229.18 *
    (0.000075 + 0.001868 * cos(f) - 0.032077 * sin(f) - 0.014615 * cos(2 * f) - 0.040849 * sin(2 * f));
  const declination =
    0.006918 -
    0.399912 * cos(f) +
    0.070257 * sin(f) -
    0.006758 * cos(2 * f) +
    0.000907 * sin(2 * f) -
    0.002697 * cos(3 * f) +
    0.00148 * sin(3 * f);
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const angle = rad * ((minutes + equation) / 4 + longitude - 180);
  return (
    sin(latitude * rad) * sin(declination) + cos(latitude * rad) * cos(declination) * cos(angle) >
    sin(-0.833 * rad)
  );
}

function followSun(apply) {
  const picker = document.querySelector('#lighting');
  const locate = document.querySelector('#locate');
  const status = document.querySelector('#status');
  let coordinates,
    last,
    failed = false;
  function update() {
    const date = new Date();
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const position = coordinates || zoneLocations[zone];
    const daylight = position
      ? sunAboveHorizon(date, position)
      : date.getHours() >= 6 && date.getHours() < 18;
    const day = picker.value === 'auto' ? daylight : picker.value === 'day';
    if (day !== last) {
      apply(day);
      last = day;
    }
    status.textContent =
      picker.value !== 'auto'
        ? 'Preview only'
        : coordinates
          ? 'Using device location'
          : failed
            ? 'Location unavailable. Using local time.'
            : position
              ? 'Estimated for ' + zone.replaceAll('_', ' ')
              : 'Local time · 6 am to 6 pm';
    locate.hidden = !!coordinates || !navigator.geolocation || picker.value !== 'auto';
  }
  picker.onchange = update;
  locate.onclick = () => {
    locate.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        coordinates = [p.coords.latitude, p.coords.longitude];
        update();
      },
      () => {
        failed = true;
        locate.disabled = false;
        update();
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  };
  update();
  setInterval(update, 30000);
  document.addEventListener('visibilitychange', update);
}
