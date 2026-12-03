const CONSTRUCTOR_COLORS: Record<string, string> = {
  mercedes: "#00d2be",
  ferrari: "#e8002d",
  red_bull: "#3671c6",
  mclaren: "#ff8000",
  alpine: "#0090ff",
  aston_martin: "#229971",
  williams: "#64c4ff",
  rb: "#6692ff",
  alphatauri: "#5e8faa",
  haas: "#b6babd",
  sauber: "#52e252",
  audi: "#bb0a30",
  cadillac: "#c9a227",
  alfa: "#c92d4b",
  racing_point: "#f596c8",
  renault: "#fff500",
  force_india: "#f596c8",
  lotus_f1: "#ffb800",
  brawn: "#b8ff31",
  toyota: "#cc0000",
  bmw_sauber: "#293c6b",
  toro_rosso: "#4e7c9b",
  honda: "#00a19c",
  jaguar: "#0f5d3b",
  benetton: "#00b06b",
  tyrrell: "#0033a0",
  brabham: "#0b5c3b",
  matra: "#0033a0",
  ligier: "#0055a4",
  team_lotus: "#0033a0",
  cooper: "#0b5c3b",
  maserati: "#a6002f",
  vanwall: "#0b5c3b",
  brm: "#0b5c3b",
};

const FALLBACK_COLOR = "#8b8b8b";

export function constructorColor(constructorId: string): string {
  return CONSTRUCTOR_COLORS[constructorId] ?? FALLBACK_COLOR;
}

export function onColorText(hex: string): string {
  const value = hex.replace("#", "");
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#111111" : "#ffffff";
}
