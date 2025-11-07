Postman examples for Seattle City Customer Service API

Base URL (local dev):

`http://localhost:8000`

Notes:
- This document lists Postman-ready requests for all API endpoints implemented in the `api` app.
- Auth uses JWT (access token) obtained from `/api/auth/token/`.
- Where POST/PUT bodies include model IDs, use the appropriate UUID or integer returned from the create response.
- Replace placeholder values like `<ACCESS_TOKEN>`, `<REQUEST_ID>`, `<EMPLOYEE_ID>`, `<DEPARTMENT_ID>`, `<CITIZEN_ID>`, and coordinates before sending.

---

## Authentication

1) Obtain Access + Refresh Tokens

- Request

  Method: POST
  URL: `{{baseUrl}}/api/auth/token/`
  Headers:
  - Content-Type: application/json

  Body (raw JSON):

  {
    "username": "admin",
    "password": "supersecret"
  }

- Success response (200):

  {
    "refresh": "<REFRESH_TOKEN>",
    "access": "<ACCESS_TOKEN>"
  }

- Comments / edge cases:
  - 401 if credentials invalid.
  - Use the `access` token in Authorization header for protected endpoints: `Authorization: Bearer <ACCESS_TOKEN>`.

2) Refresh access token

- Request

  Method: POST
  URL: `{{baseUrl}}/api/auth/token/refresh/`
  Headers:
  - Content-Type: application/json

  Body:

  {
    "refresh": "<REFRESH_TOKEN>"
  }

- Response: { "access": "<NEW_ACCESS_TOKEN>" }

---

## Departments (CRUD)

Base endpoint: `/api/departments/`

1) Create Department

Method: POST
URL: `{{baseUrl}}/api/departments/`
Auth: Bearer `<ACCESS_TOKEN>` (admin or manager user)
Body:

{
  "name": "Transportation",
  "parent": null,
  "service_categories": ["abandoned_vehicle", "road_repairs"],
  "avg_resolution_time_targets": {"abandoned_vehicle": 7}
}

Expected success: 201 Created; response contains new department including its `id`.

Edge cases:
- 400 if `name` missing or invalid JSON.

2) List Departments

Method: GET
URL: `{{baseUrl}}/api/departments/`
Auth: optional (read-only allowed)

3) Retrieve a Department

Method: GET
URL: `{{baseUrl}}/api/departments/<DEPARTMENT_ID>/`

4) Update Department (partial)

Method: PATCH
URL: `{{baseUrl}}/api/departments/<DEPARTMENT_ID>/`
Body (example):

{ "name": "Transportation & Parking" }

5) Delete Department

Method: DELETE
URL: `{{baseUrl}}/api/departments/<DEPARTMENT_ID>/`

---

## Employees (CRUD)

Base endpoint: `/api/employees/`

1) Create Employee

Method: POST
URL: `{{baseUrl}}/api/employees/`
Auth: Bearer `<ACCESS_TOKEN>` (admin)
Body example:

{
  "name": "Alex Rivera",
  "email": "alex.rivera@example.com",
  "phone": "+1-206-555-0123",
  "department": <DEPARTMENT_ID>,
  "role": "worker",
  "geographic_area": "District 7",
  "service_categories": ["abandoned_vehicle"],
  "active": true
}

Notes:
- `department` expects the integer PK of the Department model (or null).

2) List Employees: GET `/api/employees/`
3) Retrieve Employee: GET `/api/employees/<EMPLOYEE_ID>/`
4) Update Employee: PUT or PATCH `/api/employees/<EMPLOYEE_ID>/`
5) Delete Employee: DELETE `/api/employees/<EMPLOYEE_ID>/`

Edge cases:
- 400 for invalid email format.
- 404 if updating/deleting a non-existent employee.

---

## Citizens (CRUD)

Base endpoint: `/api/citizens/`

1) Create Citizen (registered user) - use when user has account

Method: POST
URL: `{{baseUrl}}/api/citizens/`
Body example:

{
  "name": "Jamie Park",
  "email": "jamie.park@example.com",
  "phone": "+1-206-555-9876",
  "address": "123 Main St, Seattle, WA",
  "account_status": "registered",
  "notification_preferences": {"email": true, "sms": false}
}

2) Guest submission: you can create a citizen with `account_status` = `guest` and minimal fields; or you can omit citizen altogether when creating a Request (guest flow).

3) CRUD: GET `/api/citizens/`, GET `/api/citizens/<CITIZEN_ID>/`, PATCH/PUT, DELETE similar to other resources.

Edge cases:
- 400 when required fields (e.g., email for registered accounts) are invalid.

---

## Geographic Areas (CRUD)

Base: `/api/areas/`

Create example (GeoJSON):

POST `{{baseUrl}}/api/areas/`
Body:

{
  "name": "District 7",
  "area_geojson": {"type": "Polygon", "coordinates": [[[ -122.33, 47.60 ], [ -122.32, 47.61 ], [ -122.31, 47.60 ], [ -122.33, 47.60 ]]]},
  "demographic_overlays": {"population_density": 10000, "income_level": "low"}
}

Retrieve, update, delete via `/api/areas/<ID>/`.

---

## Requests (CRUD + custom actions)

Base: `/api/requests/`

1) Create Request (guest or registered) — typical citizen flow

Method: POST
URL: `{{baseUrl}}/api/requests/`
Body example (guest):

{
  "description_original": "There is an abandoned vehicle blocking the alley behind my house.",
  "description_processed": "abandoned vehicle in alley",
  "location_lat": 47.6097,
  "location_lng": -122.3331,
  "location_address": "Alley behind 123 Main St",
  "photos": ["https://example.com/photos/1.jpg"],
  "citizen": <CITIZEN_ID_OR_NULL>,
  "category": "",
  "sub_category": "",
  "department": <DEPARTMENT_ID_OR_NULL>
}

Notes:
- If the client submits free text only, the front-end should call the `prioritization/classify` endpoint to pre-fill category/urgency before POSTing.
- Response: 201 with the created object containing `id` (UUID) and timestamps.

2) Retrieve Request

GET `{{baseUrl}}/api/requests/<REQUEST_ID>/`

3) Update Request

PUT/PATCH `{{baseUrl}}/api/requests/<REQUEST_ID>/`

4) Delete Request

DELETE `{{baseUrl}}/api/requests/<REQUEST_ID>/`

5) Update Status (custom action)

Method: PUT
URL: `{{baseUrl}}/api/requests/<REQUEST_ID>/status/`
Auth: Bearer `<ACCESS_TOKEN>` (employee)
Body example:

{
  "new_status": "in_progress",
  "notes": "Heading to site",
  "photos": ["https://example.com/proof.jpg"]
}

Success: 200 OK with updated Request object.

Edge cases:
- 400 if `new_status` missing.
- 403 if user is not authorized to change status (implement permission checks later).
- 404 if request id invalid.

6) Search Requests (custom list action)

Method: GET
URL: `{{baseUrl}}/api/requests/search?q=pothole&phone=2065550123`

Parameters supported:
- q (text), user_id, phone, email, request_number

7) Nearby requests

Method: GET
URL: `{{baseUrl}}/api/requests/nearby?lat=47.61&lng=-122.33&radius=0.01`

Note: Uses a simple bounding-box filter. For production use PostGIS.

---

## Prioritization APIs (custom)

1) Classify (NLP helper)

POST `{{baseUrl}}/api/prioritization/classify/`
Body example:

{
  "description": "A large pothole on 5th Ave is getting worse",
  "location": {"lat": 47.61, "lng": -122.33}
}

Response example:

{
  "category": "Infrastructure",
  "sub_category": "Pothole",
  "urgency": "medium",
  "extracted_data": {}
}

Comments:
- Currently a heuristic; replace with ML/NLP model for production.

2) Assign

POST `{{baseUrl}}/api/prioritization/assign/`
Body: { "request_id": "<REQUEST_ID>" }

Response example:

{
  "assigned_employee_id": 12,
  "priority_score": 25
}

Edge cases:
- 404 if no employees available.
- 400 if request_id missing.

3) Recalculate

POST `{{baseUrl}}/api/prioritization/recalculate/`
Body: { "request_id": "<REQUEST_ID>" }

Response: { "request_id": "<REQUEST_ID>", "priority_score": <score> }

---

## Notifications (CRUD)

Base: `/api/notifications/`

Create notification (internal/testing):

POST `{{baseUrl}}/api/notifications/`
Auth: Bearer `<ACCESS_TOKEN>`
Body example:

{
  "request": "<REQUEST_ID>",
  "type": "assignment",
  "recipients": ["+12065550123"],
  "channels": ["sms"],
  "payload": {"message": "Assigned to Alex Rivera"}
}

Notes:
- The API stores notifications; integration with Twilio/SendGrid/SES should be added where notifications are created.

---

## Error cases and testing checklist (for frontend)

1) Auth
- Invalid credentials: 401.
- Expired token: 401 when using an expired access token; test refresh flow.

2) Create operations
- Missing required fields: 400 with details.
- Invalid FK values (e.g., department id that doesn't exist): 400 or 404 depending on serializer validation.

3) Update/Delete
- 404 for non-existent IDs.
- 403 for unauthorized attempts (e.g., non-admin attempts to create employees) — implement permission tests once role permissions added.

4) Request-specific tests
- Submit request as guest (no auth) — ensure a request can be created with minimal fields.
- Submit request as registered citizen — ensure citizen FK links.
- Update status as employee — status change recorded in `status_change_history`.

5) Prioritization and assignment
- Submit a request, then call classify -> assign -> verify assigned_employee populated.

---

## Postman collection tips

- Create environment variables in Postman:
  - baseUrl = http://localhost:8000
  - accessToken, refreshToken
  - departmentId, employeeId, citizenId, requestId

- For authenticated requests, add an Authorization header preset: `Bearer {{accessToken}}`.
- Use Postman scripts or manual steps to set `{{accessToken}}` from the token obtain response.

---

If you want, I can also export a JSON Postman collection file and add it to the repo (`postman_collection.json`) so your frontend engineer can import it directly. Tell me if you prefer that and I will generate it next (I can create a minimal collection with all endpoints and example bodies).

---

## Tableau Connector — Postman example

This is a compact Postman sequence to exercise the Tableau connector endpoints.

1) (Optional) Obtain JWT access token as shown above and set `{{accessToken}}` in your environment.

2) Get schema metadata

- Request
  - Method: GET
  - URL: `{{baseUrl}}/api/tableau/connector/`
  - Headers: `Authorization: Bearer {{accessToken}}` (if your environment requires auth)

- Expected response: JSON with `tables` array; each entry contains `name`, `fields`, and `data_url`.

Example response snippet:

```json
{
  "tables": [
    {
      "name": "Request",
      "model": "requests",
      "fields": [ { "name": "id", "type": "UUIDField" }, { "name": "status", "type": "CharField" } ],
      "data_url": "http://localhost:8000/api/tableau/connector/data/?table=Request"
    }
  ]
}
```

3) Fetch table data (Request table example)

- Request
  - Method: GET
  - URL: `{{baseUrl}}/api/tableau/connector/data/?table=Request&limit=500`
  - Headers: `Authorization: Bearer {{accessToken}}` (if required)

- Expected response: `{ "Request": [ { <row1> }, { <row2> }, ... ] }`

Notes / edge cases:
- If Tableau expects CSV, you can export the returned JSON to CSV as part of a WDC script, or ask me to add a CSV `?format=csv` option to this endpoint.
- For large datasets, use `limit` and filter parameters (we can add filtering/pagination later).


---

## New: Signup / Login (frontend friendly)

These endpoints return JWT tokens plus profile objects to make frontend onboarding simpler.

1) Citizen Signup

- Method: POST
- URL: `{{baseUrl}}/api/auth/signup/citizen/`
- Body (JSON):

```
{
  "email": "jamie.park@example.com",
  "password": "supersecret",
  "name": "Jamie Park",
  "phone": "+1-206-555-9876"
}
```

Response includes `access`, `refresh`, `user` and `citizen` objects.

2) Employee Signup

- Method: POST
- URL: `{{baseUrl}}/api/auth/signup/employee/`
- Body (JSON):

```
{
  "email": "alex.rivera@example.com",
  "password": "supersecret",
  "name": "Alex Rivera",
  "role": "worker",
  "department_id": 1
}
```

3) Login

- Method: POST
- URL: `{{baseUrl}}/api/auth/login/`
- Body (JSON):

```
{
  "email": "jamie.park@example.com",
  "password": "supersecret"
}
```

Response: `access`, `refresh`, `user`, and optionally `citizen` or `employee` payloads if a profile exists.

---

## File Uploads

Use the `/api/files/` endpoint to upload images or documents. The endpoint accepts multipart/form-data and returns a FileUpload record including the `file` URL (depending on MEDIA settings).

1) Upload (multipart)

- Method: POST
- URL: `{{baseUrl}}/api/files/`
- Headers: `Authorization: Bearer {{accessToken}}`
- Body: form-data with key `file` (type=file)

Response: 201 with file metadata. In development the returned `file` field will be a relative URL served by Django; in production use S3 or another object store.

2) List files

- GET `{{baseUrl}}/api/files/`

---

## Work Orders

Work orders are created for requests and capture scheduling/assignment details.

1) Create WorkOrder

- Method: POST
- URL: `{{baseUrl}}/api/workorders/`
- Headers: `Authorization: Bearer {{accessToken}}`
- Body (JSON):

```
{
  "request": "{{requestId}}",
  "description": "Inspect and remove abandoned vehicle",
  "assigned_employee": {{employeeId}}
}
```

2) List / Retrieve / Update / Delete via the standard endpoints under `/api/workorders/`.

---

## Request History

Use `/api/request-history/` to record or query lifecycle events for a request.

Create example:

```
POST {{baseUrl}}/api/request-history/
Headers: Authorization: Bearer {{accessToken}}

Body:
{
  "request": "{{requestId}}",
  "change_type": "status_change",
  "from_value": {"status": "submitted"},
  "to_value": {"status": "assigned"}
}
```

---

## Dev Utilities

1) Seed Dummy Data

- POST `{{baseUrl}}/api/seed/`

This will (idempotently-ish) create a small set of records: a Department, a couple of Employees, a Citizen, a Request, and a WorkOrder. Useful for local development.

2) Health Check

- GET `{{baseUrl}}/api/health/` — returns a tiny JSON payload confirming service status and Django version.

---

If you'd like, I can also add a CSV export option to the Tableau connector endpoints (for easier ingestion), or add Postman scripting to automate the seed -> login -> set environment variables flow.