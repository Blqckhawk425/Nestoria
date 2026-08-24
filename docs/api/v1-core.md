# Codenza Core API v1

All responses use `{ success, data, timestamp }`; failures use `{ success: false, error: { code, message, status, details? }, timestamp }`. Every response returns `x-correlation-id` for support and tracing.

Authentication is an HTTP-only, `SameSite=Lax` session cookie. The API never accepts organization membership, roles, or permissions from client claims. Tenant context is derived from the authenticated user and the organization resource path.

| Endpoint | Auth | Purpose |
| --- | --- | --- |
| `POST /api/v1/auth/register` | Public, rate limited | Creates a platform identity and session. |
| `POST /api/v1/auth/login` | Public, rate limited | Starts a server-validated session. |
| `POST /api/v1/auth/logout` | Optional | Revokes the current session and clears its cookie. |
| `GET /api/v1/auth/me` | Session | Returns the safe public user profile. |
| `GET /api/v1/organizations` | Session | Lists only organizations the user belongs to. |
| `POST /api/v1/organizations` | Session | Creates an organization and OWNER membership atomically. |
| `GET /api/v1/organizations/{organizationId}/members` | `members:read` | Lists members within the named tenant. |
| `PATCH /api/v1/organizations/{organizationId}/members` | `members:update` | Updates a non-owner member's role. |

Registration requires `{ email, password, firstName, lastName }`; passwords are 12–128 characters. Organization creation requires `{ name, defaultCurrency? }`, where currency is `NGN`, `USD`, `GBP`, or `EUR`. Member role updates require `{ memberId, role }` with `ADMIN`, `MANAGER`, `STAFF`, or `VIEWER`.

Product endpoints are intentionally not implemented in this core slice. Each must use `requireOrganizationAccess` before any repository query and scope every query with `organizationId`.
