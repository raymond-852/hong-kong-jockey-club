import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { getChartPalette } from '../../utils/echartsTheme';
import { useDashboard } from '../../context/DashboardContext';

export interface EChartsHandle {
  exportPng: (filename: string) => void;
  resetZoom: () => void;
}

interface EChartsWrapperProps {
  option: EChartsOption;
  height?: number;
  className?: string;
}

export const EChartsWrapper = forwardRef<EChartsHandle, EChartsWrapperProps>(
  function EChartsWrapper({ option, height, className = '' }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const chartRef = useRef<echarts.ECharts | null>(null);
    const { theme } = useDashboard();

    useEffect(() => {
      if (!containerRef.current) return;
      const chart = echarts.init(containerRef.current, undefined, { renderer: 'canvas' });
      chartRef.current = chart;

      const observer = new ResizeObserver(() => {
        chart.resize();
      });
      observer.observe(containerRef.current);

      return () => {
        observer.disconnect();
        chart.dispose();
        chartRef.current = null;
      };
    }, []);

    useEffect(() => {
      if (!chartRef.current) return;
      chartRef.current.setOption(option, { notMerge: true });
    }, [option]);

    useImperativeHandle(ref, () => ({
      exportPng(filename: string) {
        if (!chartRef.current) return;
        const palette = getChartPalette(theme);
        const dataUrl = chartRef.current.getDataURL({
          type: 'png',
          pixelRatio: 2,
          backgroundColor: palette.canvasBg,
        });
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename.endsWith('.png') ? filename : `${filename}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      },
      resetZoom() {
        chartRef.current?.dispatchAction({
          type: 'dataZoom',
          start: 0,
          end: 100,
        });
      },
    }));

    return (
      <div
        ref={containerRef}
        style={height !== undefined ? { height: `${height}px`, width: '100%' } : { width: '100%' }}
        className={className}
      />
    );
  }
);
