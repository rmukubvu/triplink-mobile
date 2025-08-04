import { shipmentService, Shipment } from './shipment.service';
import { AppState, AppStateStatus } from 'react-native';

type StatusUpdateCallback = (shipment: Shipment) => void;

interface MonitorConfig {
  interval: number; // Polling interval in milliseconds
  shipmentId: number;
  onUpdate: StatusUpdateCallback;
  onError?: (error: any) => void;
}

interface MonitorInstance {
  id: string;
  config: MonitorConfig;
  timerId: NodeJS.Timeout | null;
  lastStatus: string | null;
  isActive: boolean;
}

class ShipmentMonitorService {
  private monitors: Map<string, MonitorInstance> = new Map();
  private appState: AppStateStatus = 'active';

  constructor() {
    // Listen for app state changes to pause/resume polling
    AppState.addEventListener('change', this.handleAppStateChange);
  }

  /**
   * Handle app state changes to optimize polling
   */
  private handleAppStateChange = (nextAppState: AppStateStatus) => {
    if (this.appState === 'active' && nextAppState.match(/inactive|background/)) {
      // App is going to background, pause all monitors
      this.pauseAllMonitors();
    } else if (
      this.appState.match(/inactive|background/) && 
      nextAppState === 'active'
    ) {
      // App is coming to foreground, resume all monitors
      this.resumeAllMonitors();
    }

    this.appState = nextAppState;
  };

  /**
   * Start monitoring a shipment for status updates
   */
  startMonitoring(config: MonitorConfig): string {
    const monitorId = `shipment-${config.shipmentId}-${Date.now()}`;
    
    const monitor: MonitorInstance = {
      id: monitorId,
      config,
      timerId: null,
      lastStatus: null,
      isActive: true,
    };

    // Start polling
    this.startPolling(monitor);
    
    // Store the monitor
    this.monitors.set(monitorId, monitor);
    
    return monitorId;
  }

  /**
   * Stop monitoring a specific shipment
   */
  stopMonitoring(monitorId: string): boolean {
    const monitor = this.monitors.get(monitorId);
    
    if (!monitor) {
      return false;
    }
    
    this.stopPolling(monitor);
    this.monitors.delete(monitorId);
    
    return true;
  }

  /**
   * Update the polling interval for a specific monitor
   */
  updateInterval(monitorId: string, interval: number): boolean {
    const monitor = this.monitors.get(monitorId);
    
    if (!monitor) {
      return false;
    }
    
    monitor.config.interval = interval;
    
    // Restart polling with new interval if active
    if (monitor.isActive) {
      this.stopPolling(monitor);
      this.startPolling(monitor);
    }
    
    return true;
  }

  /**
   * Pause all active monitors (e.g., when app goes to background)
   */
  private pauseAllMonitors() {
    this.monitors.forEach(monitor => {
      if (monitor.isActive) {
        this.stopPolling(monitor);
        monitor.isActive = false;
      }
    });
  }

  /**
   * Resume all monitors that were active before pausing
   */
  private resumeAllMonitors() {
    this.monitors.forEach(monitor => {
      if (!monitor.isActive) {
        this.startPolling(monitor);
        monitor.isActive = true;
      }
    });
  }

  /**
   * Start polling for a specific monitor
   */
  private startPolling(monitor: MonitorInstance) {
    // Clear any existing timer
    if (monitor.timerId) {
      clearInterval(monitor.timerId);
    }
    
    // Immediately fetch current status
    this.pollShipmentStatus(monitor);
    
    // Set up interval for future polling
    monitor.timerId = setInterval(() => {
      this.pollShipmentStatus(monitor);
    }, monitor.config.interval);
  }

  /**
   * Stop polling for a specific monitor
   */
  private stopPolling(monitor: MonitorInstance) {
    if (monitor.timerId) {
      clearInterval(monitor.timerId);
      monitor.timerId = null;
    }
  }

  /**
   * Poll for shipment status and trigger callback if changed
   */
  private async pollShipmentStatus(monitor: MonitorInstance) {
    try {
      const shipment = await shipmentService.getShipmentById(monitor.config.shipmentId);
      
      // Check if status has changed
      if (monitor.lastStatus === null || monitor.lastStatus !== shipment.status) {
        monitor.lastStatus = shipment.status;
        monitor.config.onUpdate(shipment);
      }
    } catch (error) {
      console.error('Error polling shipment status:', error);
      if (monitor.config.onError) {
        monitor.config.onError(error);
      }
    }
  }

  /**
   * Clean up resources when service is no longer needed
   */
  cleanup() {
    // Stop all monitors
    this.monitors.forEach(monitor => {
      this.stopPolling(monitor);
    });
    
    // Clear the monitors map
    this.monitors.clear();
    
    // Remove app state listener
    AppState.removeEventListener('change', this.handleAppStateChange);
  }
}

export default new ShipmentMonitorService();