import { DailyReportData } from '@/types/DailyReportData';
import { ForecastGraphData } from '@/types/ForecastGraphData';
import { MTLFGraphData } from '@/types/MainGraphData';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import writeXlsxFile from 'write-excel-file';
import { DateTime } from 'luxon';

function dailyReportExcel(
  data: DailyReportData[],
  date: DateRange,
  zone: string,
  showMorning: boolean,
  showEvening: boolean,
  showHourAhead: boolean
) {
  const colCount =
    2 + (showMorning ? 2 : 0) + (showEvening ? 2 : 0) + (showHourAhead ? 2 : 0);
  const r1 = [
    {
      value: 'Odisha SLDC Day wise Demand',
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];
  const r2 = [
    {
      value:
        `zone: ${zone}, date: ${date.from!.toLocaleDateString()}` +
        (!date.to || date.from?.getDate() === date.to?.getDate()
          ? ''
          : ` to ${date.to!.toLocaleDateString()}`),
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];
  const header = headerRow(
    ['Timestamp', 'Actual'],
    [
      'Day ahead 6AM',
      'Day ahead 6PM',
      'Hour ahead',
      'Day ahead 6AM error',
      'Day ahead 6PM error',
      'Hour ahead error',
    ],
    [showMorning, showEvening, showHourAhead]
  );
  const rows = data.map((d) =>
    valuesRow(
      [format(d.time, 'dd/MM/yyyy HH:mm'), d.actual ? d.actual : null],
      [
        d.morning ? d.morning : null,
        d.evening ? d.evening : null,
        d.hourAhead ? d.hourAhead : null,
        d.actual && d.morning ? getError(d.actual, d.morning) : null,
        d.actual && d.evening ? getError(d.actual, d.evening) : null,
        d.actual && d.hourAhead ? getError(d.actual, d.hourAhead) : null,
      ],
      [showMorning, showEvening, showHourAhead]
    )
  );

  writeXlsxFile([r1, r2, header, ...rows], {
    fileName: `${zone.toUpperCase()}_${date.from?.toLocaleDateString()}${!date.to || date.from?.getDate() == date.to.getDate() ? '' : `_to_${date.to.toLocaleDateString()}`}.xlsx`,
    columns: [{ width: 15 }],
  });
}

function forecastExcel(
  data: ForecastGraphData[],
  zone: string,
  showMorning: boolean,
  showEvening: boolean
) {
  const colCount = 2 + (showMorning ? 2 : 0) + (showEvening ? 2 : 0);
  const r1 = [
    {
      value: 'Odisha SLDC Day Ahead Forecast',
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];
  const r2 = [
    {
      value: `zone: ${zone}, date: ${data[0].time.toLocaleDateString()}`,
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];
  const header = headerRow(
    ['Timestamp'],
    ['Morning', 'Evening'],
    [showMorning, showEvening]
  );
  const rows = data.map((d) =>
    forecastValuesRow(
      [format(d.time, 'dd/MM/yyyy HH:mm')],
      [d.morning, d.evening],
      [showMorning, showEvening]
    )
  );

  writeXlsxFile([r1, r2, header, ...rows], {
    fileName: `${zone.toUpperCase()}_${data[0].time.toLocaleDateString()}_Forecast.xlsx`,
    columns: [{ width: 15 }],
  });
}

function headerRow(
  fixedColumns: string[],
  values: string[],
  columns: boolean[]
) {
  let i = 0;
  const row = [];
  const style = {
    align: 'center',
    fontWeight: 'bold',
    wrap: true,
    alignVertical: 'center',
  };

  for (const h of fixedColumns) {
    row.push(cellFactory(h, style));
  }

  while (i < values.length) {
    for (let j = 0; j < columns.length; j++) {
      if (columns[j]) {
        row.push(cellFactory(values[i], style));
      }

      i++;
    }
  }

  return row;
}

function valuesRow(
  fixedColumns: (number | string | null)[],
  values: (number | null)[],
  columns: boolean[]
) {
  let i = 0;
  const row = [];

  row.push(cellFactory(fixedColumns[0]!, { align: 'right' }));

  if (fixedColumns[1]) {
    row.push(cellFactory(fixedColumns[1], { format: '0.00' }));
  } else {
    row.push(null);
  }

  while (i < values.length) {
    for (let j = 0; j < columns.length; j++) {
      if (columns[j]) {
        if (values[i]) {
          row.push(
            cellFactory(values[i]!, {
              format: i >= columns.length ? '0.00%' : '0.00',
            })
          );
        } else {
          row.push(null);
        }
      }

      i++;
    }
  }

  return row;
}

function forecastValuesRow(
  fixedColumns: (number | string | null)[],
  values: (number | null)[],
  columns: boolean[]
) {
  const row = [];

  row.push(cellFactory(fixedColumns[0]!, { align: 'right' }));

  for (let i = 0; i < values.length; i++) {
    if (columns[i]) {
      if (values[i]) {
        row.push(cellFactory(values[i]!, { format: '0.00' }));
      } else {
        row.push(null);
      }
    }
  }

  return row;
}

function cellFactory(
  value: number | string,
  style: { [key: string]: unknown }
) {
  return { value: value, ...style };
}

function getError(a: number, b: number) {
  return Math.round((Math.abs(a - b) / a) * 100 * 100) / 10000;
}

function MTLFExcel(data: MTLFGraphData[], zone: string) {
  const colCount = 8;
  
  const groupedDemand: { [hour: string]: { [day: number]: number | null } } = {};

  data.forEach((d) => {
    const hour = format(d.time, 'HH:00');
    const day = d.time.getDate();

    if (!groupedDemand[hour]) {
      groupedDemand[hour] = {};
    }

    groupedDemand[hour][day] = d.weekAhead ?? null;
  });

  const today = DateTime.now();
  const dayHeaders = Array.from({ length: 7 }).map((_, dayIdx) =>
    today.plus({ days: dayIdx }).day
  );

  const headerRow = [
    cellFactory('Time', { align: 'center', fontWeight: 'bold' }),
    ...dayHeaders.map((day) =>
      cellFactory(day.toString(), { align: 'center', fontWeight: 'bold' })
    ),
  ];

  const rows = Array.from({ length: 24 }).map((_, hourIdx) => {
    const hourStr = `${hourIdx.toString().padStart(2, '0')}:00`;
    const row: any[] = [cellFactory(hourStr, { align: 'center' })];

    dayHeaders.forEach((dayNum) => {
      const value = groupedDemand[hourStr]?.[dayNum] ?? '-';
      row.push(cellFactory(value, { align: 'center' }));
    });

    return row;
  });

  const r1 = [
    {
      value: 'Odisha SLDC Week Ahead Forecast',
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];

  const r2 = [
    {
      value: `Zone: ${zone.toUpperCase()}, Start Date: ${data[0]?.time.toLocaleDateString()}`,
      span: colCount,
      align: 'center',
      fontSize: 12,
      fontWeight: 'bold',
      borderStyle: 'none',
    },
  ];

  writeXlsxFile([r1, r2, headerRow, ...rows], {
    fileName: `${zone.toUpperCase()}_${data[0].time.toLocaleDateString()}_WeekAhead_Forecast.xlsx`,
    columns: [{ width: 15 }],
  });
}


export { dailyReportExcel, forecastExcel, MTLFExcel };
