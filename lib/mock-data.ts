/**
 * Mock Data for the Resource Management Platform
 * In production, this would be replaced with API calls
 */

export type RequestStatus = "open" | "in-progress" | "completed"
export type Priority = "low" | "medium" | "high" | "urgent"

export interface Request {
  id: string
  title: string
  description: string
  status: RequestStatus
  priority: Priority
  createdAt: string
  updatedAt: string
  assignedWorker?: string
  userId: string
  departmentId: string
  updates: RequestUpdate[]
}

export interface RequestUpdate {
  id: string
  message: string
  timestamp: string
  author: string
}

export interface Worker {
  id: string
  name: string
  email: string
  department: string
  assignedRequests: number
  status: "available" | "busy" | "offline"
}

export interface KPI {
  label: string
  value: string | number
  change?: string
  trend?: "up" | "down" | "neutral"
}

// Mock requests data
export const mockRequests: Request[] = [
  {
    id: "REQ-001",
    title: "Laptop Replacement Request",
    description:
      "Current laptop is running slow and needs replacement for development work. The system frequently freezes and impacts productivity.",
    status: "in-progress",
    priority: "high",
    createdAt: "2025-01-15T10:00:00Z",
    updatedAt: "2025-01-16T14:30:00Z",
    assignedWorker: "John Smith",
    userId: "user@example.com",
    departmentId: "IT",
    updates: [
      {
        id: "UPD-001",
        message: "Request submitted and awaiting approval",
        timestamp: "2025-01-15T10:00:00Z",
        author: "System",
      },
      {
        id: "UPD-002",
        message: "Request approved by department admin",
        timestamp: "2025-01-15T14:00:00Z",
        author: "Admin",
      },
      {
        id: "UPD-003",
        message: "Assigned to John Smith for processing",
        timestamp: "2025-01-16T09:00:00Z",
        author: "System",
      },
      {
        id: "UPD-004",
        message: "Laptop ordered from vendor, expected delivery in 3 days",
        timestamp: "2025-01-16T14:30:00Z",
        author: "John Smith",
      },
    ],
  },
  {
    id: "REQ-002",
    title: "Office Chair Ergonomic Upgrade",
    description:
      "Need an ergonomic chair for better posture and comfort during long work hours. Current chair causes back pain.",
    status: "open",
    priority: "medium",
    createdAt: "2025-01-18T09:00:00Z",
    updatedAt: "2025-01-18T09:00:00Z",
    userId: "user@example.com",
    departmentId: "Facilities",
    updates: [
      {
        id: "UPD-005",
        message: "Request submitted and awaiting review",
        timestamp: "2025-01-18T09:00:00Z",
        author: "System",
      },
    ],
  },
  {
    id: "REQ-003",
    title: "Software License Renewal",
    description: "Adobe Creative Cloud license expires next week. Need immediate renewal to continue design work.",
    status: "completed",
    priority: "urgent",
    createdAt: "2025-01-10T11:00:00Z",
    updatedAt: "2025-01-12T16:00:00Z",
    assignedWorker: "Sarah Johnson",
    userId: "user@example.com",
    departmentId: "IT",
    updates: [
      {
        id: "UPD-006",
        message: "Request submitted",
        timestamp: "2025-01-10T11:00:00Z",
        author: "System",
      },
      {
        id: "UPD-007",
        message: "Assigned to Sarah Johnson",
        timestamp: "2025-01-10T15:00:00Z",
        author: "System",
      },
      {
        id: "UPD-008",
        message: "License renewed successfully. New expiration date: 2026-01-12",
        timestamp: "2025-01-12T16:00:00Z",
        author: "Sarah Johnson",
      },
    ],
  },
  {
    id: "REQ-004",
    title: "Conference Room AV Equipment Setup",
    description:
      "Need projector and video conferencing equipment installed in Conference Room B for client presentations.",
    status: "in-progress",
    priority: "high",
    createdAt: "2025-01-17T08:30:00Z",
    updatedAt: "2025-01-18T11:00:00Z",
    assignedWorker: "John Smith",
    userId: "admin@example.com",
    departmentId: "IT",
    updates: [
      {
        id: "UPD-009",
        message: "Request submitted",
        timestamp: "2025-01-17T08:30:00Z",
        author: "System",
      },
      {
        id: "UPD-010",
        message: "Equipment ordered and scheduled for installation",
        timestamp: "2025-01-18T11:00:00Z",
        author: "John Smith",
      },
    ],
  },
  {
    id: "REQ-005",
    title: "Parking Pass Request",
    description: "Request for monthly parking pass for underground garage. Starting next month.",
    status: "open",
    priority: "low",
    createdAt: "2025-01-19T14:00:00Z",
    updatedAt: "2025-01-19T14:00:00Z",
    userId: "worker@example.com",
    departmentId: "Facilities",
    updates: [
      {
        id: "UPD-011",
        message: "Request submitted and in queue",
        timestamp: "2025-01-19T14:00:00Z",
        author: "System",
      },
    ],
  },
  {
    id: "REQ-006",
    title: "Network Access for New Employee",
    description: "Set up network credentials and access permissions for new team member starting Monday.",
    status: "in-progress",
    priority: "urgent",
    createdAt: "2025-01-18T16:00:00Z",
    updatedAt: "2025-01-19T09:30:00Z",
    assignedWorker: "Sarah Johnson",
    userId: "admin@example.com",
    departmentId: "IT",
    updates: [
      {
        id: "UPD-012",
        message: "Request submitted",
        timestamp: "2025-01-18T16:00:00Z",
        author: "System",
      },
      {
        id: "UPD-013",
        message: "Creating user account and setting up permissions",
        timestamp: "2025-01-19T09:30:00Z",
        author: "Sarah Johnson",
      },
    ],
  },
]

// Mock workers data
export const mockWorkers: Worker[] = [
  {
    id: "WRK-001",
    name: "John Smith",
    email: "john.smith@company.com",
    department: "IT",
    assignedRequests: 3,
    status: "busy",
  },
  {
    id: "WRK-002",
    name: "Sarah Johnson",
    email: "sarah.johnson@company.com",
    department: "IT",
    assignedRequests: 2,
    status: "available",
  },
  {
    id: "WRK-003",
    name: "Mike Davis",
    email: "mike.davis@company.com",
    department: "Facilities",
    assignedRequests: 1,
    status: "available",
  },
  {
    id: "WRK-004",
    name: "Emily Chen",
    email: "emily.chen@company.com",
    department: "IT",
    assignedRequests: 0,
    status: "offline",
  },
  {
    id: "WRK-005",
    name: "David Rodriguez",
    email: "david.rodriguez@company.com",
    department: "Facilities",
    assignedRequests: 2,
    status: "busy",
  },
]

// Mock KPIs
export const mockKPIs: KPI[] = [
  {
    label: "Avg Resolution Time",
    value: "2.5 days",
    change: "-12%",
    trend: "down",
  },
  {
    label: "Open Requests",
    value: 24,
    change: "+5",
    trend: "up",
  },
  {
    label: "Completed This Week",
    value: 18,
    change: "+3",
    trend: "up",
  },
  {
    label: "Workers Available",
    value: 8,
    change: "0",
    trend: "neutral",
  },
]

export type ReportStatus =
  | "submitted"
  | "in-progress"
  | "resolved"
  | "new"
  | "open"
  | "in_progress"
  | "closed"
  | string
export type ReportCategory = "Animal Control" | "Abandoned Vehicle" | "General"

export interface StatusChange {
  status: string
  notes?: string | null
  changedAt?: string
  updatedBy?: {
    id?: string
    name?: string
    email?: string
  } | null
}

export interface Report {
  id: string
  title: string
  summary: string
  details: string
  category?: ReportCategory | string
  status: ReportStatus
  createdAt: string
  location: {
    latitude: number
    longitude: number
    label?: string
  }
  attachments?: string[]
  requestNumber?: string
  subCategory?: string
  urgency?: string
  priorityScore?: number | null
  assignedTo?: {
    id?: string
    name?: string
    email?: string
  } | null
  statusChangeHistory?: StatusChange[]
  updatedAt?: string
  metadata?: Record<string, unknown>
}

export const reportCategories: ReportCategory[] = [
  "Animal Control",
  "Abandoned Vehicle",
  "General",
]
