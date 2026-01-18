import { WeatherGraphData } from '@/types/WeatherGraphData';
import { DateRange } from 'react-day-picker';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format } from 'date-fns';

// You will need to install these libraries to use this function.
// In your terminal, run:
// npm install jspdf jspdf-autotable

/**
 * Generates and downloads a PDF file for weather report data.
 * @param data The array of WeatherGraphData to be exported.
 * @param date The date range for the report.
 * @param zone The zone name.
 * @param district The district name.
 * @param metric The weather metric (e.g., 'temp', 'humidity').
 */
function weatherReportPdf(
    data: WeatherGraphData[],
    date: DateRange,
    zone: string,
    district: string,
    metric: string
) {
    const doc = new jsPDF();
    const metricName = capitalize(metric.replace('_', ' '));

    // Add title and metadata to the PDF
    doc.setFontSize(16);
    doc.text(`Weather Report for ${zone.toUpperCase()} - ${district}`, 14, 20);
    doc.setFontSize(12);
    doc.text(`Metric: ${metricName}`, 14, 28);
    doc.text(
        `Date: ${format(date.from!, 'dd/MM/yyyy')}` +
        (date.to ? ` to ${format(date.to!, 'dd/MM/yyyy')}` : ''),
        14,
        36
    );

    // Define table headers and rows for the PDF
    const tableColumn = ['Timestamp', `Actual ${metricName}`, `Predicted ${metricName}`];
    const tableRows = data.map((d) => [
        format(d.time, 'dd/MM/yyyy HH:mm'),
        d.actual?.[metric as keyof typeof d.actual] ?? '-',
        d.dayAhead2?.[metric as keyof typeof d.dayAhead2] ?? '-',
    ]);

    // Use jspdf-autotable to generate the table
    (doc as any).autoTable({
        head: [tableColumn],
        body: tableRows,
        startY: 45,
        theme: 'striped',
        headStyles: { fillColor: [22, 160, 133] }, // Example color
        styles: { fontSize: 8 },
    });

    const filename = `Weather_Report_${zone.toUpperCase()}_${district}_${format(date.from!, 'ddMMyyyy')}${date.to ? `_to_${format(date.to!, 'ddMMyyyy')}` : ''}.pdf`;
    doc.save(filename);
}

// Simple capitalize function
function capitalize(s: string) {
    return s.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

export { weatherReportPdf };
