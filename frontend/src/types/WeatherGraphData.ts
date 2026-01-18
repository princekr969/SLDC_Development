export type WeatherGraphData = {
  time: Date;
  actual: Weather | null;
  dayAhead: Weather | null;
  hourAhead: Weather | null;
  yesterday: Weather | null;
  dayAhead2: Weather | null;
};

export type Weather = {
  temperature: number | null;
  humidity: number | null;
  apparentTemperature: number | null;
  precipation: number | null;
  rain: number | null;
  sealevelPressure: number | null;
  cloudCover: number | null;
  windSpeed: number | null;
  windDirection: number | null;
  windGust: number | null;
}
