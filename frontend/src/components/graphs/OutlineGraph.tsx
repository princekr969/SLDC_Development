import AreaChart from 'react-apexcharts';
import { Load } from '@/types/Load.ts';
import {LoadDataPoint} from '@/services/api/dataService';

interface OutlineGraphProps {
  data: LoadDataPoint[];
  color?: string | '';
  gradientColor?: string | '';
}

export default function OutlineGraph({
  data,
  color,
  gradientColor,
}: OutlineGraphProps) {
  const options = {
    chart: {
      toolbar: {
        show: false,
      },
      labels: {
        show: false,
      },
      sparkline: {
        enabled: true,
      },
    },
    dataLabels: {
      enabled: false,
    },
    fill: {
      colors: [gradientColor],
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.7,
        opacityTo: 0.9,
        stops: [0, 80],
      },
    },
    stroke: {
      colors: [color],
      curve: 'straight',
      width: 1.5,
    },
    tooltip: {
      enabled: false,
    },
    xaxis: {
      labels: {
        show: false,
      },
    },
    yaxis: {
      labels: {
        show: false,
      },
    },
  };

  const series = [
    {
      name: 'series1',
      data: data.map((d) => d.load),
    },
  ];

  return <AreaChart type={'area'} series={series} options={options} />;
}
