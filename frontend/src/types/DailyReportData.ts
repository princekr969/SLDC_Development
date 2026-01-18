export type DailyReportData = {
    time: Date;
    actual: number | null;
    morning: number | null;
    evening: number | null;
    hourAhead: number | null;
}