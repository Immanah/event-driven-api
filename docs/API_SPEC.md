# API Specification

Base URL: `http://localhost:4000/api/v1`

---

## Resources

### List Resources
`GET /resources?page=1&limit=20&status=active`

### Create Resource
`POST /resources`
```json
{ "name": "string", "description": "string?", "status": "active|inactive", "metadata": {} }
```
Returns `201` with `{ data: Resource }`.

### Get Resource
`GET /resources/:id` → `200 { data: Resource }` or `404`

### Update Resource
`PATCH /resources/:id` → `200 { data: Resource }`

### Delete Resource
`DELETE /resources/:id` → `204`

---

## Webhooks

### Register
`POST /webhooks`
```json
{ "endpoint": "https://...", "events": ["resource.created"] }
```
Returns `201` with `{ data: { signingSecret: "..." } }` — secret shown once.

### List
`GET /webhooks` → `200 { data: WebhookSubscription[] }`

### Remove
`DELETE /webhooks/:id` → `204`

---

## Webhook Payload & Signature Verification

```typescript
// Verify incoming webhook
const timestamp = req.headers['x-api-timestamp'];
const signature = req.headers['x-api-signature'];
const expected = `v1=${hmacSha256(signingSecret, `${timestamp}.${rawBody}`)}`;
const valid = timingSafeEqual(signature, expected);
```

---

## Event Types

| Event | Fired when |
|---|---|
| `resource.created` | Resource inserted |
| `resource.updated` | Resource updated |
| `resource.deleted` | Resource removed |
