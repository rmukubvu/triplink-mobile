/**
 * Optimized list components for improved rendering performance
 * Provides virtualized lists with performance tracking
 */

import React, { useCallback, memo, useState, useEffect, useMemo } from 'react';
import {
  FlatList,
  FlatListProps,
  View,
  StyleSheet,
  ViewStyle,
  ListRenderItem,
  Platform,
} from 'react-native';
import { performanceMonitor } from './performanceMonitor';

// Generic type for list items
type Item = any;

// Props for OptimizedFlatList
interface OptimizedFlatListProps<T> extends Omit<FlatListProps<T>, 'renderItem'> {
  renderItem: ListRenderItem<T>;
  itemHeight?: number | ((item: T, index: number) => number);
  name?: string;
  overscanCount?: number;
  onItemsRendered?: (info: { visibleStartIndex: number; visibleEndIndex: number }) => void;
  containerStyle?: ViewStyle;
  initialNumToRender?: number;
}

/**
 * Optimized FlatList with performance tracking and virtualization optimizations
 */
export function OptimizedFlatList<T extends Item>({
  renderItem,
  data,
  itemHeight,
  name = 'OptimizedFlatList',
  overscanCount = 5,
  onItemsRendered,
  containerStyle,
  initialNumToRender = 10,
  ...rest
}: OptimizedFlatListProps<T>) {
  const [renderCount, setRenderCount] = useState(0);
  
  // Track initial render
  useEffect(() => {
    performanceMonitor.startMeasure(`${name}-initialRender`);
    
    return () => {
      const duration = performanceMonitor.endMeasure(`${name}-initialRender`);
      if (duration) {
        console.log(`${name} initial render: ${duration.toFixed(2)}ms`);
      }
    };
  }, [name]);
  
  // Track data changes
  useEffect(() => {
    if (data) {
      performanceMonitor.startMeasure(`${name}-dataUpdate`);
      const duration = performanceMonitor.endMeasure(`${name}-dataUpdate`);
      if (duration) {
        console.log(`${name} data update (${data.length} items): ${duration.toFixed(2)}ms`);
      }
    }
  }, [data, name]);

  // Memoized render item function with better performance tracking
  const optimizedRenderItem = useCallback((info: { item: T; index: number }) => {
    const startTime = performance.now();
    const result = renderItem(info);
    const endTime = performance.now();
    
    // Only track renders that take more than 1ms to avoid noise
    if (endTime - startTime > 1) {
      performanceMonitor.trackComponentRender(`${name}-item-${info.index}`, endTime - startTime);
    }
    
    return result;
  }, [renderItem, name]);

  // Track when items are rendered in the viewport
  const handleViewableItemsChanged = useCallback(({ viewableItems, changed }) => {
    setRenderCount(prev => prev + 1);
    
    if (renderCount > 0) {
      performanceMonitor.trackComponentRender(
        `${name}-viewableItemsChanged`,
        performance.now()
      );
    }
  }, [name, renderCount]);

  // Calculate optimal window size based on item height
  const getItemLayout = useCallback(
    (data: T[] | null | undefined, index: number) => {
      if (!itemHeight) return { length: 0, offset: 0, index };
      
      const length = typeof itemHeight === 'function' 
        ? itemHeight(data?.[index] as T, index) 
        : itemHeight;
      
      // Calculate offset based on all previous items
      let offset = 0;
      if (typeof itemHeight === 'function') {
        for (let i = 0; i < index; i++) {
          offset += itemHeight(data?.[i] as T, i);
        }
      } else {
        offset = length * index;
      }
        
      return {
        length,
        offset,
        index,
      };
    },
    [itemHeight]
  );

  // Optimize batch rendering parameters based on platform and list size
  const batchParams = useMemo(() => {
    const dataLength = data?.length || 0;
    
    // Adjust batch size based on data length
    let maxToRender = 10;
    let updatePeriod = 50;
    
    if (dataLength > 100) {
      maxToRender = 5;
      updatePeriod = 75;
    } else if (dataLength > 50) {
      maxToRender = 8;
      updatePeriod = 60;
    }
    
    // iOS can handle larger batches better
    if (Platform.OS === 'ios') {
      maxToRender += 2;
    }
    
    return {
      maxToRenderPerBatch: maxToRender,
      updateCellsBatchingPeriod: updatePeriod,
      initialNumToRender: Math.min(initialNumToRender, dataLength),
      windowSize: overscanCount * 2 + 1,
    };
  }, [data, overscanCount, initialNumToRender]);

  // Memoize keyExtractor to prevent unnecessary re-renders
  const keyExtractor = useCallback((item: T, index: number) => {
    if (rest.keyExtractor) {
      return rest.keyExtractor(item, index);
    }
    return item.id?.toString() || index.toString();
  }, [rest.keyExtractor]);

  return (
    <View style={[styles.container, containerStyle]}>
      <FlatList
        {...rest}
        data={data}
        renderItem={optimizedRenderItem}
        getItemLayout={itemHeight ? getItemLayout : undefined}
        removeClippedSubviews={true}
        maxToRenderPerBatch={batchParams.maxToRenderPerBatch}
        updateCellsBatchingPeriod={batchParams.updateCellsBatchingPeriod}
        initialNumToRender={batchParams.initialNumToRender}
        windowSize={batchParams.windowSize}
        onViewableItemsChanged={handleViewableItemsChanged}
        keyExtractor={keyExtractor}
        // Prevent unnecessary re-renders by using stable callbacks
        onEndReachedThreshold={0.5}
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
          autoscrollToTopThreshold: 10,
        }}
      />
    </View>
  );
}

// Create a memoized version of the component
export const MemoizedOptimizedFlatList = memo(OptimizedFlatList) as typeof OptimizedFlatList;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

/**
 * Create a memoized component with performance tracking
 * @param Component The component to memoize
 * @param name Optional name for the component (for tracking)
 * @param propsAreEqual Optional custom comparison function
 * @returns Memoized component with performance tracking
 */
export function createMemoizedComponent<P>(
  Component: React.ComponentType<P>,
  name?: string,
  propsAreEqual?: (prevProps: Readonly<P>, nextProps: Readonly<P>) => boolean
): React.MemoExoticComponent<React.ComponentType<P>> {
  const componentName = name || Component.displayName || Component.name || 'UnnamedComponent';
  
  const WrappedComponent = (props: P) => {
    const startTime = performance.now();
    const result = <Component {...props} />;
    const endTime = performance.now();
    
    // Only track renders that take more than 1ms to avoid noise
    if (endTime - startTime > 1) {
      performanceMonitor.trackComponentRender(componentName, endTime - startTime);
    }
    
    return result;
  };
  
  WrappedComponent.displayName = `Optimized(${componentName})`;
  
  return memo(WrappedComponent, propsAreEqual);
}

/**
 * Create a memoized list item component optimized for FlatList rendering
 * @param Component The list item component to memoize
 * @param name Optional name for the component (for tracking)
 * @param keyProp The prop name to use for determining equality (usually 'id')
 * @returns Memoized list item component
 */
export function createMemoizedListItem<P extends { item: any }>(
  Component: React.ComponentType<P>,
  name?: string,
  keyProp: string = 'id'
): React.MemoExoticComponent<React.ComponentType<P>> {
  // Custom props equality function that only checks the item ID
  const propsAreEqual = (prevProps: P, nextProps: P) => {
    // If the items have the same ID, consider them equal
    return prevProps.item[keyProp] === nextProps.item[keyProp];
  };
  
  return createMemoizedComponent(Component, name, propsAreEqual);
}