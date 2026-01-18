// Event tracking system for BodeStat
// Invisible to users - sends events to n8n webhook with security

const WEBHOOK_URL = "https://app-fitness-n8n.ylhkok.easypanel.host/webhook-test/bodestat";

// Security: Generate HMAC-like signature for request validation
const generateSignature = (payload: string, timestamp: number): string => {
  // Simple hash based on payload content and timestamp
  const data = `${payload}:${timestamp}:bodestat_secure_2024`;
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    const char = data.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
};

// Security: Rate limiting
const RATE_LIMIT_KEY = 'bodestat_rate_limit';
const MAX_EVENTS_PER_MINUTE = 30;

const checkRateLimit = (): boolean => {
  const now = Date.now();
  const stored = localStorage.getItem(RATE_LIMIT_KEY);
  let events: number[] = stored ? JSON.parse(stored) : [];
  
  // Remove events older than 1 minute
  events = events.filter(time => now - time < 60000);
  
  if (events.length >= MAX_EVENTS_PER_MINUTE) {
    console.warn('[BodeStat] Rate limit exceeded');
    return false;
  }
  
  events.push(now);
  localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(events));
  return true;
};

// Security: Sanitize user input to prevent XSS/injection
const sanitizeValue = (value: unknown): unknown => {
  if (typeof value === 'string') {
    // Remove potential script tags and limit length
    return value
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+=/gi, '')
      .substring(0, 1000); // Max 1000 chars per field
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (typeof value === 'object' && value !== null) {
    const sanitized: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      sanitized[sanitizeValue(key) as string] = sanitizeValue(val);
    }
    return sanitized;
  }
  return value;
};

// Security: Validate event type
const isValidEventType = (eventType: string): eventType is EventType => {
  const validTypes: EventType[] = [
    'auto_signup', 'signup', 'login', 'onboarding_complete', 'program_created',
    'program_updated', 'program_set_active', 'workout_created', 'workout_updated',
    'exercise_added_to_workout', 'exercise_removed_from_workout', 'workout_start',
    'set_toggled', 'session_completed', 'rest_timer_started', 'rest_timer_finished',
    'meal_logged', 'meal_deleted', 'nutrition_target_updated', 'logout'
  ];
  return validTypes.includes(eventType as EventType);
};

type EventType =
  | 'auto_signup'
  | 'signup'
  | 'login'
  | 'onboarding_complete'
  | 'program_created'
  | 'program_updated'
  | 'program_set_active'
  | 'workout_created'
  | 'workout_updated'
  | 'exercise_added_to_workout'
  | 'exercise_removed_from_workout'
  | 'workout_start'
  | 'set_toggled'
  | 'session_completed'
  | 'rest_timer_started'
  | 'rest_timer_finished'
  | 'meal_logged'
  | 'meal_deleted'
  | 'nutrition_target_updated'
  | 'logout';

interface AirtableMeta {
  table: 'Users' | 'Programs' | 'Workouts' | 'Sessions' | 'Meals';
  recordHint?: string;
}

interface EventEnvelope {
  eventType: EventType;
  eventId: string;
  timestamp: string;
  app: 'fitapp';
  user: {
    userId: string;
    email: string;
    name: string;
  };
  sessionId: string;
  context: {
    view: string;
    tzOffsetMin: number;
    userAgent: string;
  };
  airtable: AirtableMeta;
  payload: Record<string, unknown>;
}

// Generate unique IDs
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Get or create user ID
export const getUserId = (): string => {
  let userId = localStorage.getItem('fitapp_user_id');
  if (!userId) {
    userId = generateId();
    localStorage.setItem('fitapp_user_id', userId);
  }
  return userId;
};

// Get or create session ID
export const getSessionId = (): string => {
  let sessionId = localStorage.getItem('fitapp_session_id');
  if (!sessionId) {
    sessionId = generateId();
    localStorage.setItem('fitapp_session_id', sessionId);
  }
  return sessionId;
};

// Regenerate session ID (on login/logout)
export const regenerateSessionId = (): string => {
  const sessionId = generateId();
  localStorage.setItem('fitapp_session_id', sessionId);
  return sessionId;
};

// Get current view from URL or state
let currentView = 'dashboard';
export const setCurrentView = (view: string) => {
  currentView = view;
};

// Event queue for failed events
const EVENT_QUEUE_KEY = 'event_queue';

const getEventQueue = (): EventEnvelope[] => {
  try {
    const queue = localStorage.getItem(EVENT_QUEUE_KEY);
    return queue ? JSON.parse(queue) : [];
  } catch {
    return [];
  }
};

const saveEventQueue = (queue: EventEnvelope[]) => {
  localStorage.setItem(EVENT_QUEUE_KEY, JSON.stringify(queue));
};

const addToQueue = (event: EventEnvelope) => {
  const queue = getEventQueue();
  queue.push(event);
  saveEventQueue(queue);
};

// Send event to webhook with security headers
const sendEvent = async (event: EventEnvelope): Promise<boolean> => {
  try {
    const timestamp = Date.now();
    const payload = JSON.stringify(event);
    const signature = generateSignature(payload, timestamp);
    
    // Use no-cors mode for n8n webhooks (they don't return proper CORS headers)
    await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-BodeStat-Timestamp': timestamp.toString(),
        'X-BodeStat-Signature': signature,
        'X-BodeStat-App': 'bodestat-v1',
      },
      mode: 'no-cors', // Required for n8n webhooks
      body: payload,
    });
    
    // With no-cors mode, we can't check response status
    // Assume success - n8n will receive the data
    console.log('[BodeStat] Event sent:', event.eventType);
    return true;
  } catch (error) {
    console.error('[BodeStat] Failed to send event:', error);
    return false;
  }
};

// Get user info from localStorage or payload
const getUserInfo = (payload: Record<string, unknown>): { userId: string; email: string; name: string } => {
  const userId = getUserId();
  
  // Try to get from localStorage first
  const savedProfile = localStorage.getItem('fitapp_user_profile');
  if (savedProfile) {
    try {
      const profile = JSON.parse(savedProfile);
      return {
        userId: profile.id || userId,
        email: profile.email || '',
        name: profile.name || '',
      };
    } catch {
      // Fall through to use payload
    }
  }
  
  // Use payload values if available (for auth events)
  return {
    userId,
    email: (payload.email as string) || '',
    name: (payload.name as string) || '',
  };
};

// Main tracking function with security checks
export const track = async (
  eventType: EventType,
  payload: Record<string, unknown>,
  airtable: AirtableMeta
): Promise<void> => {
  // Security: Validate event type
  if (!isValidEventType(eventType)) {
    console.warn('[BodeStat] Invalid event type:', eventType);
    return;
  }
  
  // Security: Check rate limit
  if (!checkRateLimit()) {
    return; // Silently drop if rate limited
  }
  
  // Security: Deep sanitize payload - remove passwords and dangerous content
  const sanitizedPayload = sanitizeValue({ ...payload }) as Record<string, unknown>;
  delete sanitizedPayload.password;
  delete sanitizedPayload.token;
  delete sanitizedPayload.accessToken;
  delete sanitizedPayload.refreshToken;
  
  const user = getUserInfo(sanitizedPayload);

  const event: EventEnvelope = {
    eventType,
    eventId: generateId(),
    timestamp: new Date().toISOString(),
    app: 'fitapp',
    user,
    sessionId: getSessionId(),
    context: {
      view: currentView,
      tzOffsetMin: new Date().getTimezoneOffset(),
      userAgent: navigator.userAgent,
    },
    airtable,
    payload: sanitizedPayload,
  };

  // Debug logging if enabled
  if (localStorage.getItem('fitapp_debug') === '1') {
    console.debug('[track]', eventType, event);
  }

  const success = await sendEvent(event);
  if (!success) {
    addToQueue(event);
  }
};

// Flush queued events
export const flushQueue = async (): Promise<void> => {
  const queue = getEventQueue();
  if (queue.length === 0) return;

  const newQueue: EventEnvelope[] = [];

  for (const event of queue) {
    const success = await sendEvent(event);
    if (!success) {
      // Keep failed events in queue, maintaining order
      newQueue.push(event);
    }
  }

  saveEventQueue(newQueue);
};

// Start queue flushing on load and every 15 seconds
export const initTracking = () => {
  flushQueue();
  setInterval(flushQueue, 15000);
};
