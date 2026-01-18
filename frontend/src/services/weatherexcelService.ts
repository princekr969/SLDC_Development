import { WeatherGraphData } from '@/types/WeatherGraphData';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import * as XLSX from 'xlsx';

// You MUST install this library for the code to work.
// Run this command in your terminal:
// npm install xlsx

/**
 * Generates and downloads an Excel file for weather report data using the xlsx library.
 * @param data The array of WeatherGraphData to be exported.
 * @param date The date range for the report.
 * @param zone The zone name.
 * @param district The district name.
 * @param metric The weather metric (e.g., 'temp', 'humidity').
 */
function weatherReportExcel(
    data: WeatherGraphData[],
    date: DateRange,
    zone: string,
    district: string,
    metric: string
) {
    const metricName = capitalize(metric.replace('_', ' '));

    // Prepare the data as a simple array of arrays, which is what xlsx expects.
    const excelData = [];

    // Add title rows
    const fromDateStr = date.from?.toLocaleDateString() ?? '';
    const toDateStr = date.to?.toLocaleDateString() ?? '';
    const dateRangeStr = toDateStr && fromDateStr !== toDateStr ? ` to ${toDateStr}` : '';

    excelData.push([`Weather Report for ${zone.toUpperCase()} - ${district}`]);
    excelData.push([`Metric: ${metricName}, Date: ${fromDateStr}${dateRangeStr}`]);

    // Add header row
    excelData.push(['Timestamp', `Actual ${metricName}`, `Predicted ${metricName}`]);

    // Add data rows
    data.forEach((d) => {
        excelData.push([
            format(d.time, 'dd/MM/yyyy HH:mm'),
            d.actual?.[metric as keyof typeof d.actual] ?? '-',
            d.dayAhead2?.[metric as keyof typeof d.dayAhead2] ?? '-',
        ]);
    });

    // Create a new workbook and a worksheet
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(excelData);

    // Apply merges to the title rows
    // This is the correct way to handle merged cells with the xlsx library.
    worksheet['!merges'] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 2 } }, // Merge first row, columns 0 to 2
        { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } }, // Merge second row, columns 0 to 2
    ];

    // Add the worksheet to the workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Weather Report');

    // Create the filename
    const filenameFromDate = date.from ? format(date.from, 'ddMMyyyy') : '';
    const filenameToDate = date.to && date.from?.getDate() !== date.to?.getDate() ? `_to_${format(date.to, 'ddMMyyyy')}` : '';
    const filename = `Weather_Report_${zone.toUpperCase()}_${district}_${filenameFromDate}${filenameToDate}.xlsx`;

    // Write the workbook to a file and save it
    XLSX.writeFile(workbook, filename);
}

// Simple capitalize function, defined locally to avoid import errors.
function capitalize(s: string) {
    return s.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export { weatherReportExcel };
