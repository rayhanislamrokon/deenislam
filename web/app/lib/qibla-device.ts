export function compassHeading(event: {alpha: number | null; absolute?: boolean; webkitCompassHeading?: number}) {
  if (Number.isFinite(event.webkitCompassHeading)) return ((event.webkitCompassHeading! % 360) + 360) % 360;
  // Relative orientation has no reference to north and cannot locate Qibla.
  if (event.absolute && typeof event.alpha === 'number' && Number.isFinite(event.alpha)) return (360 - event.alpha % 360) % 360;
  return null;
}
export function coordinateLabel(lat: number, lng: number) {
  return `${Math.abs(lat).toFixed(4)}° ${lat < 0 ? 'S' : 'N'}, ${Math.abs(lng).toFixed(4)}° ${lng < 0 ? 'W' : 'E'}`;
}
export function validCoordinates(lat: string, lng: string) {
  const latitude=Number(lat),longitude=Number(lng);
  return lat.trim()!=='' && lng.trim()!=='' && Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude)<=90 && Math.abs(longitude)<=180;
}
