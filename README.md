# Resource Management & Request Tracking Platform

A modern React application built with Next.js, TypeScript, and Tailwind CSS for managing resources and tracking requests across three user roles.

## Features

### User Role
- View all submitted requests with status tracking
- Detailed request view with animated timeline
- Track request progression from submission to completion
- View updates and comments on requests

### Department Admin Role
- Comprehensive dashboard with KPIs
- Worker/resource management table
- Filterable request table by status
- Performance metrics and trends
- Team availability overview

### Worker Role
- Prioritized work order list (urgent → high → medium → low)
- Quick actions to mark tasks complete
- Visual priority indicators with colored borders
- Active task statistics
- Time tracking for requests

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui
- **Icons**: Lucide React

## Getting Started

### Demo Accounts

Login with any of these email addresses (password: any 6+ characters):

- **User**: user@example.com
- **Admin**: admin@example.com
- **Worker**: worker@example.com

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
├── app/
│   ├── page.tsx                    # Login page
│   ├── user/dashboard/             # User dashboard
│   ├── user/requests/[id]/         # Request detail page
│   ├── admin/dashboard/            # Admin dashboard
│   └── worker/dashboard/           # Worker dashboard
├── components/
│   ├── login-page.tsx              # Login component
│   ├── navbar.tsx                  # Navigation bar
│   ├── user-dashboard.tsx          # User dashboard component
│   ├── request-detail.tsx          # Request detail component
│   ├── request-timeline.tsx        # Animated timeline
│   ├── admin-dashboard.tsx         # Admin dashboard component
│   ├── worker-dashboard.tsx        # Worker dashboard component
│   ├── status-badge.tsx            # Reusable status badge
│   ├── priority-badge.tsx          # Reusable priority badge
│   ├── loading-spinner.tsx         # Loading indicator
│   ├── empty-state.tsx             # Empty state component
│   └── ui/                         # shadcn/ui components
└── lib/
    ├── mock-data.ts                # Mock data and types
    └── utils.ts                    # Utility functions
```

## Key Components

### Request Timeline
Animated visual representation showing request progression through stages:
- Submitted → In Department → Assigned → Completed
- Color-coded status indicators
- Smooth animations and transitions

### KPI Widgets
Real-time metrics for department admins:
- Average resolution time
- Open/completed request counts
- Worker availability
- Trend indicators (up/down/neutral)

### Priority System
Four-level priority system with visual indicators:
- **Urgent**: Red border, immediate attention
- **High**: Orange border, same-day completion
- **Medium**: Blue border, this week
- **Low**: Gray border, when available

## Mock Data

The application uses mock data stored in `lib/mock-data.ts`. In production, replace with actual API calls to your backend.

### Data Models

- **Request**: ID, title, description, status, priority, dates, assigned worker, updates
- **Worker**: ID, name, email, department, assigned requests, status
- **KPI**: Label, value, change percentage, trend

## Authentication

Currently uses localStorage for demo purposes. In production:
- Implement proper JWT/session-based authentication
- Add password hashing and validation
- Integrate with your authentication provider
- Add role-based access control (RBAC)

## Responsive Design

- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px)
- Collapsible mobile navigation
- Responsive tables and cards
- Touch-friendly buttons and interactions

## Future Enhancements

- Real-time updates with WebSockets
- File attachments for requests
- Email notifications
- Advanced filtering and search
- Export reports to PDF/Excel
- Calendar view for scheduled tasks
- Analytics dashboard
- Multi-language support

## Backend Integration

Set the API base URL so the frontend can talk to the Seattle City Customer Service backend.

```env
# filepath: d:\gitgit\cityofseattle-hackathon\.env.local
NEXT_PUBLIC_API_BASE_URL=https://your-backend-host.example.com
```

Key endpoints the UI calls:

- `POST /api/requests/` — create a new report/request
- `GET /api/requests/{id}/` — fetch report status
- `GET /api/requests/search/?email=...` — list the current user’s reports
- `POST /api/prioritization/classify/` (optional future enhancement) — classification service

Update `NEXT_PUBLIC_API_BASE_URL` to match your deployment.

## License

This project is licensed under the GNU General Public License v3.0 - see the [LICENSE](LICENSE) file for details.