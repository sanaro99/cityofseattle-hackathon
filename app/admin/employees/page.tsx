"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import {
  createEmployee,
  EmployeePayload,
  EmployeeRecord,
  listEmployees,
  updateEmployee,
} from "@/lib/admin-service"

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  department: "",
  role: "worker",
  geographicArea: "",
  serviceCategories: "",
}

export default function EmployeesPage() {
  const { toast } = useToast()
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [createForm, setCreateForm] = useState(emptyForm)
  const [editForm, setEditForm] = useState({ ...emptyForm, active: true })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const token = useMemo(() => {
    if (typeof window === "undefined") return undefined
    return window.localStorage.getItem("accessToken") ?? undefined
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await listEmployees(token)
        setEmployees(data)
        if (data.length && selectedId === null) {
          setSelectedId(data[0].id)
        }
      } catch (error) {
        console.error(error)
        toast({
          title: "Failed to load employees",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, toast, selectedId])

  const selectedEmployee = useMemo(
    () => employees.find((record) => record.id === selectedId) ?? null,
    [employees, selectedId],
  )

  useEffect(() => {
    if (!selectedEmployee) {
      setEditForm({ ...emptyForm, active: true })
      return
    }
    setEditForm({
      name: selectedEmployee.name,
      email: selectedEmployee.email,
      phone: selectedEmployee.phone ?? "",
      department:
        typeof selectedEmployee.department === "object"
          ? selectedEmployee.department?.id?.toString() ?? ""
          : selectedEmployee.department?.toString() ?? "",
      role: selectedEmployee.role,
      geographicArea: selectedEmployee.geographic_area ?? "",
      serviceCategories: selectedEmployee.service_categories.join(", "),
      active: selectedEmployee.active,
    })
  }, [selectedEmployee])

  const serialize = (form: typeof createForm & { active?: boolean }): EmployeePayload => ({
    name: form.name?.trim() || undefined,
    email: form.email?.trim() || undefined,
    phone: form.phone?.trim() || undefined,
    role: form.role?.trim() || undefined,
    geographic_area: form.geographicArea?.trim() || null,
    department: form.department ? Number(form.department) : null,
    service_categories: form.serviceCategories
      ? form.serviceCategories.split(",").map((item) => item.trim()).filter(Boolean)
      : [],
    active: typeof form.active === "boolean" ? form.active : undefined,
  })

  const refreshEmployees = async () => {
    const data = await listEmployees(token)
    setEmployees(data)
  }

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    try {
      const payload = serialize(createForm)
      if (!payload.name || !payload.email) {
        throw new Error("Name and email are required.")
      }
      await createEmployee(payload, token)
      setCreateForm(emptyForm)
      await refreshEmployees()
      toast({ title: "Employee created" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to create employee",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedEmployee) return
    setSaving(true)
    try {
      const payload = serialize(editForm)
      await updateEmployee(selectedEmployee.id, payload, token)
      await refreshEmployees()
      toast({ title: "Employee updated" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to update employee",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Employees</h1>
        <p className="text-sm text-muted-foreground">
          Maintain workforce records, availability, and service specialization.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Team directory</CardTitle>
            <span className="text-sm text-muted-foreground">
              {loading ? "Loading…" : `${employees.length} teammates`}
            </span>
          </CardHeader>
          <CardContent className="max-h-[540px] overflow-auto p-0">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Role</th>
                  <th className="px-4 py-3 text-left font-medium">Email</th>
                  <th className="px-4 py-3 text-left font-medium">Categories</th>
                  <th className="px-4 py-3 text-right font-medium">Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {employees.map((employee) => {
                  const departmentName =
                    typeof employee.department === "object"
                      ? employee.department?.name
                      : employee.department ?? "—"
                  return (
                    <tr
                      key={employee.id}
                      className={`cursor-pointer transition hover:bg-muted/40 ${
                        employee.id === selectedId ? "bg-muted/60" : ""
                      }`}
                      onClick={() => setSelectedId(employee.id)}
                    >
                      <td className="px-4 py-3 font-medium text-foreground">
                        <div>{employee.name}</div>
                        <div className="text-xs text-muted-foreground">{departmentName}</div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{employee.role}</td>
                      <td className="px-4 py-3 text-muted-foreground">{employee.email}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {employee.service_categories.length
                          ? employee.service_categories.join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs ${
                            employee.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {employee.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  )
                })}
                {!employees.length && !loading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted-foreground" colSpan={5}>
                      No employees found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>New employee</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <Input
                  placeholder="Full name"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, name: event.target.value }))
                  }
                  required
                />
                <Input
                  placeholder="Email"
                  type="email"
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, email: event.target.value }))
                  }
                  required
                />
                <Input
                  placeholder="Phone"
                  value={createForm.phone}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, phone: event.target.value }))
                  }
                />
                <Input
                  placeholder="Department ID"
                  value={createForm.department}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, department: event.target.value }))
                  }
                />
                <Input
                  placeholder="Role (admin | manager | worker)"
                  value={createForm.role}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, role: event.target.value }))
                  }
                />
                <Input
                  placeholder="Geographic area"
                  value={createForm.geographicArea}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, geographicArea: event.target.value }))
                  }
                />
                <Input
                  placeholder="Service categories (comma separated)"
                  value={createForm.serviceCategories}
                  onChange={(event) =>
                    setCreateForm((state) => ({
                      ...state,
                      serviceCategories: event.target.value,
                    }))
                  }
                />
                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? "Saving…" : "Create employee"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {selectedEmployee && (
            <Card>
              <CardHeader>
                <CardTitle>Edit “{selectedEmployee.name}”</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-4">
                  <Input
                    placeholder="Full name"
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, name: event.target.value }))
                    }
                    required
                  />
                  <Input
                    placeholder="Email"
                    type="email"
                    value={editForm.email}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, email: event.target.value }))
                    }
                    required
                  />
                  <Input
                    placeholder="Phone"
                    value={editForm.phone}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, phone: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Department ID"
                    value={editForm.department}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, department: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Role"
                    value={editForm.role}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, role: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Geographic area"
                    value={editForm.geographicArea}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, geographicArea: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Service categories (comma separated)"
                    value={editForm.serviceCategories}
                    onChange={(event) =>
                      setEditForm((state) => ({
                        ...state,
                        serviceCategories: event.target.value,
                      }))
                    }
                  />
                  <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                    <Label htmlFor="employee-active">Active</Label>
                    <Switch
                      id="employee-active"
                      checked={Boolean(editForm.active)}
                      onCheckedChange={(checked) =>
                        setEditForm((state) => ({ ...state, active: checked }))
                      }
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={saving}>
                    {saving ? "Updating…" : "Update employee"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
