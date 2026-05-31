export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface AppRequest extends Express.Request {
  requestId: string;
  actorId?: string;
}

export type ResourceStatus = 'active' | 'inactive' | 'archived';

export interface Resource {
  id: string;
  name: string;
  description: string | null;
  status: ResourceStatus;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookSubscription {
  id: string;
  endpoint: string;
  events: string[];
  signingSecret: string;
  isActive: boolean;
  createdAt: Date;
}

export interface WebhookDeliveryLog {
  id: string;
  webhookId: string;
  eventType: string;
  attemptNumber: number;
  responseStatus: number | null;
  outcome: 'success' | 'failed';
  attemptedAt: Date;
}
