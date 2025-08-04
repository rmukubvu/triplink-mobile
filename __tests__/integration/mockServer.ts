/**
 * Mock Server for API Integration Testing
 * 
 * This module provides a mock server implementation for testing API integration
 * without making actual network requests.
 */

// Mock data for different API endpoints
const mockData = {
  auth: {
    login: {
      user: {
        id: 1,
        email: 'carrier@example.com',
        firstName: 'John',
        lastName: 'Carrier',
        role: 'CARRIER',
        company: 'Fast Freight Co.'
      },
      token: 'mock-auth-token',
      refreshToken: 'mock-refresh-token'
    },
    refresh: {
      token: 'mock-new-token',
      refreshToken: 'mock-new-refresh-token'
    }
  },
  trips: {
    list: [
      {
        id: 101,
        status: 'IN_TRANSIT',
        originCity: 'Los Angeles',
        originState: 'CA',
        destinationCity: 'San Francisco',
        destinationState: 'CA',
        departureDate: '2025-07-20T08:00:00Z',
        estimatedArrival: '2025-07-20T16:00:00Z',
        currentLatitude: 36.1699,
        currentLongitude: -119.7461,
        lastLocationUpdate: '2025-07-20T12:30:00Z',
        trackingEnabled: true
      },
      {
        id: 102,
        status: 'SCHEDULED',
        originCity: 'San Francisco',
        originState: 'CA',
        destinationCity: 'Seattle',
        destinationState: 'WA',
        departureDate: '2025-07-22T09:00:00Z',
        estimatedArrival: '2025-07-23T17:00:00Z',
        trackingEnabled: false
      }
    ],
    detail: (id: number) => ({
      id,
      status: 'IN_TRANSIT',
      originCity: 'Los Angeles',
      originState: 'CA',
      destinationCity: 'San Francisco',
      destinationState: 'CA',
      departureDate: '2025-07-20T08:00:00Z',
      estimatedArrival: '2025-07-20T16:00:00Z',
      currentLatitude: 36.1699,
      currentLongitude: -119.7461,
      lastLocationUpdate: '2025-07-20T12:30:00Z',
      trackingEnabled: true,
      loads: [
        {
          id: 201,
          bookingReference: 'BK-12345',
          status: 'IN_TRANSIT',
          shipperId: 2,
          pickupAddress: '123 Main St, Los Angeles, CA',
          deliveryAddress: '456 Market St, San Francisco, CA',
          description: 'Electronics'
        }
      ]
    })
  },
  loads: {
    list: [
      {
        id: 201,
        bookingReference: 'BK-12345',
        status: 'IN_TRANSIT',
        shipperId: 2,
        pickupAddress: '123 Main St, Los Angeles, CA',
        deliveryAddress: '456 Market St, San Francisco, CA',
        description: 'Electronics',
        tripId: 101
      },
      {
        id: 202,
        bookingReference: 'BK-67890',
        status: 'SCHEDULED',
        shipperId: 2,
        pickupAddress: '789 Market St, San Francisco, CA',
        deliveryAddress: '101 Pike St, Seattle, WA',
        description: 'Furniture',
        tripId: 102
      }
    ],
    detail: (id: number) => ({
      id,
      bookingReference: 'BK-12345',
      status: 'IN_TRANSIT',
      shipperId: 2,
      pickupAddress: '123 Main St, Los Angeles, CA',
      deliveryAddress: '456 Market St, San Francisco, CA',
      description: 'Electronics',
      tripId: 101,
      weight: 500,
      volume: 10,
      specialInstructions: 'Handle with care'
    })
  },
  tracking: {
    current: (tripId: number) => ({
      tripId,
      latitude: 36.1699,
      longitude: -119.7461,
      altitude: 100,
      speed: 65,
      heading: 315,
      accuracy: 5,
      timestamp: new Date().toISOString(),
      source: 'GPS',
      batteryLevel: 0.75,
      isOffline: false
    }),
    history: (tripId: number) => [
      {
        tripId,
        latitude: 34.0522,
        longitude: -118.2437,
        timestamp: '2025-07-20T08:00:00Z',
        source: 'GPS'
      },
      {
        tripId,
        latitude: 35.0522,
        longitude: -118.7437,
        timestamp: '2025-07-20T10:00:00Z',
        source: 'GPS'
      },
      {
        tripId,
        latitude: 36.1699,
        longitude: -119.7461,
        timestamp: '2025-07-20T12:30:00Z',
        source: 'GPS'
      }
    ],
    eta: (tripId: number) => ({
      tripId,
      estimatedArrival: '2025-07-20T16:00:00Z',
      remainingDistance: 250,
      remainingTime: 210, // minutes
      delayMinutes: 0
    })
  },
  notifications: {
    list: [
      {
        id: 301,
        userId: 1,
        title: 'Trip Status Update',
        message: 'Trip #101 is now IN_TRANSIT',
        type: 'TRIP_STATUS',
        relatedId: 101,
        isRead: false,
        createdAt: '2025-07-20T08:05:00Z'
      },
      {
        id: 302,
        userId: 1,
        title: 'New Message',
        message: 'You have a new message from Shipper Inc.',
        type: 'MESSAGE',
        relatedId: 401,
        isRead: true,
        createdAt: '2025-07-19T14:30:00Z'
      }
    ],
    preferences: {
      tripDeparture: true,
      tripArrival: true,
      delays: true,
      etaUpdates: true,
      loadStatus: true,
      locationUpdates: false,
      emailEnabled: true,
      pushEnabled: true
    }
  },
  messages: {
    conversations: [
      {
        id: 401,
        participants: [
          {
            id: 1,
            firstName: 'John',
            lastName: 'Carrier',
            company: 'Fast Freight Co.'
          },
          {
            id: 2,
            firstName: 'Jane',
            lastName: 'Shipper',
            company: 'Shipper Inc.'
          }
        ],
        lastMessage: {
          id: 501,
          conversationId: 401,
          senderId: 2,
          receiverId: 1,
          content: 'When will the shipment arrive?',
          timestamp: '2025-07-19T14:30:00Z',
          isRead: true
        },
        unreadCount: 0
      }
    ],
    messages: (conversationId: number) => [
      {
        id: 501,
        conversationId,
        senderId: 2,
        receiverId: 1,
        content: 'When will the shipment arrive?',
        timestamp: '2025-07-19T14:30:00Z',
        isRead: true
      },
      {
        id: 502,
        conversationId,
        senderId: 1,
        receiverId: 2,
        content: 'We are on schedule. ETA is 4:00 PM today.',
        timestamp: '2025-07-19T14:35:00Z',
        isRead: true
      }
    ]
  }
};

// Mock server implementation
class MockServer {
  private static instance: MockServer;
  private authTokens: Map<string, { userId: number; role: string }> = new Map();
  
  private constructor() {
    // Initialize with some mock tokens
    this.authTokens.set('mock-auth-token', { userId: 1, role: 'CARRIER' });
    this.authTokens.set('mock-new-token', { userId: 1, role: 'CARRIER' });
  }
  
  public static getInstance(): MockServer {
    if (!MockServer.instance) {
      MockServer.instance = new MockServer();
    }
    return MockServer.instance;
  }
  
  // Validate token
  public validateToken(token: string): boolean {
    return this.authTokens.has(token);
  }
  
  // Handle API requests
  public handleRequest(endpoint: string, method: string, data?: any, token?: string): Promise<any> {
    // Simulate network delay
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        try {
          // Check authentication for protected endpoints
          if (endpoint !== '/api/auth/login' && endpoint !== '/api/auth/refresh') {
            if (!token || !this.validateToken(token)) {
              return reject({ status: 401, message: 'Unauthorized' });
            }
          }
          
          // Route the request to the appropriate handler
          const response = this.routeRequest(endpoint, method, data);
          resolve(response);
        } catch (error) {
          reject({ status: 500, message: 'Server error', error });
        }
      }, 100); // Simulate 100ms network delay
    });
  }
  
  // Route request to appropriate handler
  private routeRequest(endpoint: string, method: string, data?: any): any {
    // Auth endpoints
    if (endpoint === '/api/auth/login' && method === 'POST') {
      if (data?.email === 'carrier@example.com' && data?.password === 'password123') {
        return mockData.auth.login;
      } else {
        throw { status: 401, message: 'Invalid credentials' };
      }
    }
    
    if (endpoint === '/api/auth/refresh' && method === 'POST') {
      if (data?.refreshToken === 'mock-refresh-token') {
        return mockData.auth.refresh;
      } else {
        throw { status: 401, message: 'Invalid refresh token' };
      }
    }
    
    // Trip endpoints
    if (endpoint.match(/^\/api\/users\/\d+\/trips$/) && method === 'GET') {
      return mockData.trips.list;
    }
    
    if (endpoint.match(/^\/api\/trips\/\d+$/) && method === 'GET') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return mockData.trips.detail(tripId);
    }
    
    if (endpoint.match(/^\/api\/trips\/\d+\/status$/) && method === 'PUT') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return { id: tripId, status: data.status, updated: true };
    }
    
    // Load endpoints
    if (endpoint.match(/^\/api\/users\/\d+\/loads$/) && method === 'GET') {
      return mockData.loads.list;
    }
    
    if (endpoint.match(/^\/api\/loads\/\d+$/) && method === 'GET') {
      const loadId = parseInt(endpoint.split('/')[3]);
      return mockData.loads.detail(loadId);
    }
    
    // Tracking endpoints
    if (endpoint.match(/^\/api\/trips\/\d+\/tracking\/location$/) && method === 'POST') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return { success: true, tripId, location: data };
    }
    
    if (endpoint.match(/^\/api\/trips\/\d+\/tracking\/current$/) && method === 'GET') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return mockData.tracking.current(tripId);
    }
    
    if (endpoint.match(/^\/api\/trips\/\d+\/tracking\/history$/) && method === 'GET') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return mockData.tracking.history(tripId);
    }
    
    if (endpoint.match(/^\/api\/trips\/\d+\/tracking\/eta$/) && method === 'GET') {
      const tripId = parseInt(endpoint.split('/')[3]);
      return mockData.tracking.eta(tripId);
    }
    
    // Notification endpoints
    if (endpoint.match(/^\/api\/users\/\d+\/notifications$/) && method === 'GET') {
      return mockData.notifications.list;
    }
    
    if (endpoint.match(/^\/api\/notifications\/\d+\/read$/) && method === 'PUT') {
      const notificationId = parseInt(endpoint.split('/')[3]);
      return { id: notificationId, isRead: true };
    }
    
    if (endpoint.match(/^\/api\/users\/\d+\/notifications\/read-all$/) && method === 'PUT') {
      return { success: true, count: mockData.notifications.list.length };
    }
    
    if (endpoint.match(/^\/api\/users\/\d+\/notification-preferences$/) && method === 'GET') {
      return mockData.notifications.preferences;
    }
    
    if (endpoint.match(/^\/api\/users\/\d+\/notification-preferences$/) && method === 'PUT') {
      return { ...mockData.notifications.preferences, ...data };
    }
    
    // Messaging endpoints
    if (endpoint.match(/^\/api\/users\/\d+\/conversations$/) && method === 'GET') {
      return mockData.messages.conversations;
    }
    
    if (endpoint.match(/^\/api\/conversations\/\d+\/messages$/) && method === 'GET') {
      const conversationId = parseInt(endpoint.split('/')[3]);
      return mockData.messages.messages(conversationId);
    }
    
    if (endpoint.match(/^\/api\/conversations\/\d+\/messages$/) && method === 'POST') {
      const conversationId = parseInt(endpoint.split('/')[3]);
      return {
        id: 503,
        conversationId,
        senderId: 1,
        receiverId: 2,
        content: data.content,
        timestamp: new Date().toISOString(),
        isRead: false
      };
    }
    
    // Default: endpoint not found
    throw { status: 404, message: 'Endpoint not found' };
  }
}

// Export the mock server
export default MockServer.getInstance();