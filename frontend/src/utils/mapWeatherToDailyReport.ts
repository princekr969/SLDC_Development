import { WeatherGraphData } from "@/types/WeatherGraphData";
import { DailyReportData } from "@/types/DailyReportData";

export function mapWeatherToDailyReport(
    weatherData: WeatherGraphData[],
    metric: keyof NonNullable<WeatherGraphData["actual"]>
): DailyReportData[] {
    return weatherData.map((d) => ({
        time: d.time,
        actual: d.actual?.[metric] ?? null,
        morning: d.dayAhead2?.[metric] ?? null, // 6AM day-ahead
        evening: d.dayAhead?.[metric] ?? null,  // 6PM day-ahead
        hourAhead: d.hourAhead?.[metric] ?? null,
    }));
}
