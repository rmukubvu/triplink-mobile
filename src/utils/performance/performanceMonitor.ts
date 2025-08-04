/**
 * Performance monitoring utility for the TripLink Mobile App
 * Provides tools to measure and track rendering performance
 */

import { InteractionManager } from 'react-native';

type PerformanceMetric = {
  name: string;
  startTime: number;
  endTime?: number;
  duration?: number;
};

type ComponentRenderMetric = {
  componentName: string;
  renderCount: number;
  totalRenderTime: number;
  averageRenderTime: number;
  lastRenderTime: number;
};

class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, PerformanceMetric> = new Map();
  private componentMetrics: Map<string, ComponentRenderMetric> = new Map();
  private isEnabled: boolean = __DEV__; // Only enabled in development by default

  private constructor() {}

  /**
   * Get the singleton instance of PerformanceMonitor
   */
  public static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  /**
   * Enable or disable performance monitoring
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Start measuring a performance metric
   * @param name Unique identifier for the metric
   * @returns The name of the metric for reference
   */
  public startMeasure(name: string): string {
    if (!this.isEnabled) return name;
    
    this.metrics.set(name, {
      name,
      startTime: performance.now(),
    });
    
    return name;
  }

  /**
   * End measuring a performance metric and calculate duration
   * @param name The name of the metric to end
   * @returns The duration in milliseconds, or undefined if the metric wasn't found
   */
  public endMeasure(name: string): number | undefined {
    if (!this.isEnabled) return undefined;
    
    const metric = this.metrics.get(name);
    if (!metric) return undefined;
    
    metric.endTime = performance.now();
    metric.duration = metric.endTime - metric.startTime;
    
    return metric.duration;
  }

  /**
   * Measure the execution time of a function
   * @param name Name of the metric
   * @param fn Function to measure
   * @returns The result of the function
   */
  public measure<T>(name: string, fn: () => T): T {
    if (!this.isEnabled) return fn();
    
    this.startMeasure(name);
    const result = fn();
    this.endMeasure(name);
    
    return result;
  }

  /**
   * Measure the execution time of an async function
   * @param name Name of the metric
   * @param fn Async function to measure
   * @returns Promise resolving to the result of the function
   */
  public async measureAsync<T>(name: string, fn: () => Promise<T>): Promise<T> {
    if (!this.isEnabled) return fn();
    
    this.startMeasure(name);
    const result = await fn();
    this.endMeasure(name);
    
    return result;
  }

  /**
   * Track a component render
   * @param componentName Name of the component
   * @param renderTime Time taken to render in milliseconds
   */
  public trackComponentRender(componentName: string, renderTime: number): void {
    if (!this.isEnabled) return;
    
    const existing = this.componentMetrics.get(componentName);
    
    if (existing) {
      existing.renderCount += 1;
      existing.totalRenderTime += renderTime;
      existing.lastRenderTime = renderTime;
      existing.averageRenderTime = existing.totalRenderTime / existing.renderCount;
    } else {
      this.componentMetrics.set(componentName, {
        componentName,
        renderCount: 1,
        totalRenderTime: renderTime,
        averageRenderTime: renderTime,
        lastRenderTime: renderTime,
      });
    }
  }

  /**
   * Get all performance metrics
   */
  public getMetrics(): PerformanceMetric[] {
    return Array.from(this.metrics.values());
  }

  /**
   * Get all component render metrics
   */
  public getComponentMetrics(): ComponentRenderMetric[] {
    return Array.from(this.componentMetrics.values());
  }

  /**
   * Clear all metrics
   */
  public clearMetrics(): void {
    this.metrics.clear();
    this.componentMetrics.clear();
  }

  /**
   * Log all metrics to the console
   */
  public logMetrics(): void {
    if (!this.isEnabled) return;
    
    console.group('Performance Metrics');
    
    console.log('Operation Metrics:');
    this.getMetrics().forEach(metric => {
      if (metric.duration) {
        console.log(`${metric.name}: ${metric.duration.toFixed(2)}ms`);
      }
    });
    
    console.log('\nComponent Render Metrics:');
    this.getComponentMetrics()
      .sort((a, b) => b.averageRenderTime - a.averageRenderTime)
      .forEach(metric => {
        console.log(
          `${metric.componentName}: ${metric.averageRenderTime.toFixed(2)}ms avg, ` +
          `${metric.renderCount} renders, ${metric.lastRenderTime.toFixed(2)}ms last`
        );
      });
    
    console.groupEnd();
  }

  /**
   * Schedule a task to run after interactions and animations
   * @param task Function to run
   * @param name Optional name for the task
   */
  public scheduleTask(task: () => void, name?: string): void {
    InteractionManager.runAfterInteractions(() => {
      if (name && this.isEnabled) {
        this.measure(name, task);
      } else {
        task();
      }
    });
  }
}

export const performanceMonitor = PerformanceMonitor.getInstance();

/**
 * Hook to measure component render time
 * @param componentName Name of the component
 */
export function useComponentPerformance(componentName: string) {
  return {
    measureRender: (renderFn: () => React.ReactNode) => {
      const startTime = performance.now();
      const result = renderFn();
      const endTime = performance.now();
      performanceMonitor.trackComponentRender(componentName, endTime - startTime);
      return result;
    }
  };
}