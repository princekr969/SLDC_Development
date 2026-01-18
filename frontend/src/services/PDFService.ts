import jsPDF from 'jspdf';
import * as Plot from '@observablehq/plot';
import { DateRange } from 'react-day-picker';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { ForecastGraphData } from '@/types/ForecastGraphData';
import { DailyReportData } from '@/types/DailyReportData';
import { MTLFGraphData } from '@/types/MainGraphData';
import { DateTime } from 'luxon';

function DailyReportPDF(
  zone: string,
  data: DailyReportData[],
  date: DateRange,
  minY: number,
  maxY: number,
  morningError: number,
  evenigError: number,
  hourAheadError: number,
  showMorning: boolean,
  showEvening: boolean,
  showHourAhead: boolean
) {
  const doc = new jsPDF();
  const offset = (maxY - minY) / 10;
  const plot = Plot.plot({
    width: 2000,
    height: 750,
    marginLeft: 65,
    marginBottom: 50,
    x: {
      type: 'time',
    },
    y: {
      domain: [minY - offset, maxY + offset],
    },
    style: {
      fontSize: '18px',
    },
    marks: [
      Plot.axisY({ label: 'Load (MW)' }),
      Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.6 }),
      Plot.areaY(data, {
        x: 'time',
        y: 'actual',
        y1: minY - offset,
        fill: 'steelblue',
        fillOpacity: 0.3,
      }),
      Plot.lineY(data, {
        x: 'time',
        y: 'actual',
        stroke: 'steelblue',
        strokeOpacity: 1,
      }),
      showMorning
        ? Plot.lineY(data, {
            x: 'time',
            y: 'morning',
            stroke: 'orange',
          })
        : null,
      showEvening
        ? Plot.lineY(data, {
            x: 'time',
            y: 'evening',
            stroke: 'blue',
          })
        : null,
      showHourAhead
        ? Plot.lineY(data, {
            x: 'time',
            y: 'hourAhead',
            stroke: 'magenta',
          })
        : null,
    ],
  });
  const svgString = new XMLSerializer().serializeToString(plot);
  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 2000;
  const ctx = canvas.getContext('2d');
  const DOMURL = self.URL || self.webkitURL || self;
  const img = new Image();
  const svg = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = DOMURL.createObjectURL(svg);
  const pageWidth = doc.internal.pageSize.width;
  let heading = `${zone.toUpperCase()} Demand ${date.from?.toLocaleDateString()}`;

  if (date.to) {
    heading += ` - ${date.to.toLocaleDateString()}`;
  }

  doc.text(heading, pageWidth / 2 - doc.getStringUnitWidth(heading) / 2, 10, {
    align: 'center',
  });

  img.src = url;
  img.onload = () => {
    ctx!.drawImage(img, 0, 0);
    DOMURL.revokeObjectURL(url);
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 10, 15, 200, 200);

    addDailyReportLegends(doc, showMorning, showEvening, showHourAhead);

    doc.setFontSize(10);

    if (showMorning || showEvening || showHourAhead) {
      doc.text(
        `Error- ${dailyReportErrorText('Day ahead 6am', morningError, showMorning)} ${dailyReportErrorText('Day ahead 6pm', evenigError, showEvening)} ${dailyReportErrorText('Hour ahead', hourAheadError, showHourAhead)}`,
        15,
        100
      );
    }

    autoTable(doc, {
      startY: 105,
      head: [
        dailyReportTableRow(
          [
            'Time',
            'Actual (MW)',
            'Day ahead 6pm (MW)',
            'Day ahead 6am (MW)',
            'Hour ahead (MW)',
            'Day ahead 6PM error',
            'Day ahead 6AM error',
            'Hour ahead error',
          ],
          showMorning,
          showEvening,
          showHourAhead
        ),
      ],
      body: data.map((d) => {
        return dailyReportTableRow(
          [
            !date.to || date.to.getDate() === date.from!.getDate()
              ? format(new Date(d.time), 'HH:mm')
              : format(new Date(d.time), 'd MMM HH:mm'),
            d.actual ? d.actual : '-',
            d.morning ? d.morning : '-',
            d.evening ? d.evening : '-',
            d.hourAhead ? d.hourAhead : '-',
            d.actual && d.morning
              ? Math.round(
                  (Math.abs(d.actual - d.morning) / d.actual) * 100 * 100
                ) /
                  100 +
                ' %'
              : '-',
            d.actual && d.evening
              ? Math.round(
                  (Math.abs(d.actual - d.evening) / d.actual) * 100 * 100
                ) /
                  100 +
                ' %'
              : '-',
            d.actual && d.hourAhead
              ? Math.round(
                  (Math.abs(d.actual - d.hourAhead) / d.actual) * 100 * 100
                ) /
                  100 +
                ' %'
              : '-',
          ],
          showMorning,
          showEvening,
          showHourAhead
        );
      }),
    });

    doc.save(
      `${zone.toUpperCase()}_${date.from?.toLocaleDateString()}${!date.to || date.from?.getDate() == date.to.getDate() ? '' : `_to_${date.to.toLocaleDateString()}`}.pdf`
    );
  };
}

function ForecastReport(
  zone: string,
  data: ForecastGraphData[],
  morning: boolean,
  evening: boolean,
  yMin: number,
  yMax: number
) {
  const doc = new jsPDF();
  const offset = (yMax - yMin) / 10;
  const plot = Plot.plot({
    width: 2000,
    height: 750,
    marginLeft: 65,
    marginBottom: 50,
    x: {
      type: 'time',
    },
    y: {
      domain: [yMin - offset, yMax + offset],
    },
    style: {
      fontSize: '18px',
    },
    marks: [
      Plot.axisY({ label: 'Load (MW)' }),
      Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.6 }),
      morning
        ? Plot.lineY(data, {
            x: 'time',
            y: 'morning',
            stroke: 'orange',
          })
        : null,
      evening
        ? Plot.lineY(data, {
            x: 'time',
            y: 'evening',
            stroke: 'blue',
          })
        : null,
    ],
  });

  const svgString = new XMLSerializer().serializeToString(plot);
  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 2000;
  const ctx = canvas.getContext('2d');
  const DOMURL = self.URL || self.webkitURL || self;
  const img = new Image();
  const svg = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = DOMURL.createObjectURL(svg);
  const pageWidth = doc.internal.pageSize.width;
  const heading = `${zone.toUpperCase()} Forecast ${data[0].time.toLocaleDateString()}`;

  doc.text(heading, pageWidth / 2 - doc.getStringUnitWidth(heading) / 2, 10, {
    align: 'center',
  });

  img.src = url;
  img.onload = () => {
    ctx!.drawImage(img, 0, 0);
    DOMURL.revokeObjectURL(url);
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 10, 15, 200, 200);

    addForecastLegends(doc, morning, evening);

    const tableHead = ['Time'];

    if (morning) {
      tableHead.push('Morning');
    }

    if (evening) {
      tableHead.push('Evening');
    }

    autoTable(doc, {
      startY: 105,
      head: [tableHead],
      body: data.map((d) => {
        return [
          format(new Date(d.time), 'HH:mm'),
          morning ? (d.morning ? d.morning : '-') : null,
          evening ? (d.evening ? d.evening : '-') : null,
        ];
      }),
      styles: { halign: 'center' },
    });

    doc.save(
      `${zone.toUpperCase()}_Forecast_${data[0].time.toLocaleDateString()}.pdf`
    );
  };
}

function addForecastLegends(doc: jsPDF, morning: boolean, evening: boolean) {
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);

  if (morning && evening) {
    doc.setFillColor('orange');
    doc.rect(15, 92, 2, 2, 'F');
    doc.text('Morning', 18, 94);

    doc.setFillColor('blue');
    doc.rect(30, 92, 2, 2, 'F');
    doc.text('Evening', 33, 94);
  } else if (morning) {
    doc.setFillColor('orange');
    doc.rect(15, 92, 2, 2, 'F');
    doc.text('Morning', 18, 94);
  } else if (evening) {
    doc.setFillColor('blue');
    doc.rect(15, 92, 2, 2, 'F');
    doc.text('Evening', 18, 94);
  }
}

function addDailyReportLegends(
  doc: jsPDF,
  morning: boolean,
  evening: boolean,
  hourAhead: boolean
) {
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);
  let x = 15;
  const y = 92;

  doc.setFillColor('steelblue');
  doc.rect(x, y, 2, 2, 'F');
  doc.text('Actual', x + 3, y + 2);
  x += 12;

  if (morning) {
    doc.setFillColor('orange');
    doc.rect(x, y, 2, 2, 'F');
    doc.text('Morning', x + 3, y + 2);
    x += 15;
  }

  if (evening) {
    doc.setFillColor('blue');
    doc.rect(x, y, 2, 2, 'F');
    doc.text('Evening', x + 3, y + 2);
    x += 15;
  }

  if (hourAhead) {
    doc.setFillColor('magenta');
    doc.rect(x, y, 2, 2, 'F');
    doc.text('Hour Ahead', x + 3, y + 2);
  }
}

function dailyReportErrorText(text: string, error: number, show: boolean) {
  if (!show) {
    return '';
  }

  return `${text}: ${error ? error + '%' : 'NA'} |`;
}

function dailyReportTableRow(
  values: (number | string)[],
  showMorning: boolean,
  showEvening: boolean,
  showHourAhead: boolean
): (string | number)[] {
  let i = 2;
  const row = [];

  row.push(values[0], values[1]);

  for (let j = 0; j < 2; j++) {
    if (showMorning) {
      row.push(values[i]);
    }

    i++;

    if (showEvening) {
      row.push(values[i]);
    }

    i++;

    if (showHourAhead) {
      row.push(values[i]);
    }

    i++;
  }

  return row;
}

function MTLFReport(
  zone: string,
  data: MTLFGraphData[],
  yMin: number,
  yMax: number
) {

  const doc = new jsPDF();
  const offset = (yMax - yMin) / 10;
  const plot = Plot.plot({
    width: 2000,
    height: 750,
    marginLeft: 65,
    marginBottom: 50,
    x: {
      type: 'time',
    },
    y: {
      domain: [yMin - offset, yMax + offset],
    },
    style: {
      fontSize: '18px',
    },
    marks: [
      Plot.axisY({ label: 'Load (MW)' }),
      Plot.gridY({ strokeDasharray: '3', strokeOpacity: 0.6 }),
      Plot.lineY(data, {
        x: 'time',
        y: 'weekAhead',
        stroke: 'blue',
      })
    ],
  });

  const svgString = new XMLSerializer().serializeToString(plot);
  const canvas = document.createElement('canvas');
  canvas.width = 2000;
  canvas.height = 2000;
  const ctx = canvas.getContext('2d');
  const DOMURL = self.URL || self.webkitURL || self;
  const img = new Image();
  const svg = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = DOMURL.createObjectURL(svg);
  const pageWidth = doc.internal.pageSize.width;
  const heading = `${zone.toUpperCase()} Data ${data[0].time.toLocaleDateString()}`;

  doc.text(heading, pageWidth / 2 - doc.getStringUnitWidth(heading) / 2, 10, {
    align: 'center',
  });

  img.src = url;
  img.onload = () => {
    ctx!.drawImage(img, 0, 0);
    DOMURL.revokeObjectURL(url);
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 10, 15, 200, 200);

    addMTLFLegends(doc);

    const tableHead = [
      'Time',
      ...Array.from({ length: 7 }).map((_, dayIdx) =>
        DateTime.now().plus({ days: dayIdx }).day.toString()
      ),
    ];
  
    const tableBody = Array.from({ length: 24 }).map((_, hourIdx) => {
      const timeLabel = `${hourIdx.toString().padStart(2, '0')}:00`;
  
      const valuesForHour = Array.from({ length: 7 }).map((_, dayIdx) => {
        const dataPoint = data[dayIdx * 24 + hourIdx];
        return dataPoint ? dataPoint.weekAhead : '-';
      });
  
      return [timeLabel, ...valuesForHour];
    });

    autoTable(doc, {
      startY: 105,
      head: [tableHead],
      body: tableBody,
      styles: { halign: 'center' },
    });

    doc.save(
      `${zone.toUpperCase()}_Week_Ahead_${data[0].time.toLocaleDateString()}.pdf`
    );
  };
}

function addMTLFLegends(doc: jsPDF) {
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(8);

  doc.setFillColor('blue');
  doc.rect(15, 92, 2, 2, 'F');
  doc.text('Week Ahead', 18, 94);
}

export { DailyReportPDF, ForecastReport, MTLFReport };
