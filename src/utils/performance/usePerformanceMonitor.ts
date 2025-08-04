import { useEffect, useRef } from 'react';
import { performanceMonitor } from './performanceMonitor';

/**
 * Hook to monitor component render performance
 * @param componentName Name of the component to track
 * @returns Object with performance monitoring utilities
 */
export function usePerformanceMonitor(componentName: string) {
  const renderCount = useRef(0);
  const renderStartTime = useRef(0);
  
  // Track component mount and render time
  useEffect(() => {
    const mountTime = performance.now() - renderStartTime.current;
    performanceMonitor.trackComponentRender(`${componentName}-mount`, mountTime);
    
    return () => {
      performanceMonitor.trackComponentRender(`${componentName}-unmount`, performance.now());
    };
  }, [componentName]);
  
  // Track render start time
  renderStartTime.current = performance.now();
  renderCount.current += 1;
  
  return {
    /**
     * Start measuring a performance metric
     * @param operationName Name of the operation to measure
     * @returns Function to end the measurement
     */
    measureOperation: (operationName: string) => {
      const metricName = `${componentName}-${operationName}`;
      performanceMonitor.startMeasure(metricName);
      
      return () => {
        performanceMonitor.endMeasure(metricName);
      };
    },
    
    /**
     * Track a render phase of the component
     * @param phaseName Name of the render phase
     * @param startTime Start time of the phase
     */
    trackRenderPhase: (phaseName: string, startTime: number) => {
      const duration = performance.now() - startTime;
      performanceMonitor.trackComponentRender(`${componentName}-${phaseName}`, duration);
    },
    
    /**
     * Get the current render count
     */
    getRenderCount: () => renderCount.current,
  };
}