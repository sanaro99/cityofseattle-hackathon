"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/components/ui/use-toast"
import {
  createDepartment,
  DepartmentPayload,
  DepartmentRecord,
  listDepartments,
  updateDepartment,
} from "@/lib/admin-service"

type DepartmentFormState = {
  name: string
  parent: string
  manager: string
  serviceCategories: string
  targetsJson: string
}

const emptyForm: DepartmentFormState = {
  name: "",
  parent: "",
  manager: "",
  serviceCategories: "",
  targetsJson: "",
}

export default function DepartmentsPage() {
  const { toast } = useToast()
  const [departments, setDepartments] = useState<DepartmentRecord[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [createForm, setCreateForm] = useState<DepartmentFormState>(emptyForm)
  const [editForm, setEditForm] = useState<DepartmentFormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const token = useMemo(() => {
    if (typeof window === "undefined") return undefined
    return window.localStorage.getItem("accessToken") ?? undefined
  }, [])

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const data = await listDepartments(token)
        setDepartments(data)
        if (data.length && selectedId === null) {
          setSelectedId(data[0].id)
        }
      } catch (error) {
        console.error(error)
        toast({
          title: "Failed to load departments",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [token, toast, selectedId])

  const selectedDepartment = useMemo(
    () => departments.find((entry) => entry.id === selectedId) ?? null,
    [departments, selectedId],
  )

  useEffect(() => {
    if (!selectedDepartment) {
      setEditForm(emptyForm)
      return
    }

    setEditForm({
      name: selectedDepartment.name,
      parent: selectedDepartment.parent?.toString() ?? "",
      manager:
        typeof selectedDepartment.manager === "object"
          ? selectedDepartment.manager?.id?.toString() ?? ""
          : selectedDepartment.manager?.toString() ?? "",
      serviceCategories: selectedDepartment.service_categories.join(", "),
      targetsJson: JSON.stringify(selectedDepartment.avg_resolution_time_targets ?? {}, null, 2),
    })
  }, [selectedDepartment])

  const parsePayload = (form: DepartmentFormState): DepartmentPayload => {
    const payload: DepartmentPayload = {
      name: form.name.trim() || undefined,
      parent: form.parent ? Number(form.parent) : null,
      manager: form.manager ? Number(form.manager) : null,
      service_categories: form.serviceCategories
        ? form.serviceCategories.split(",").map((item) => item.trim()).filter(Boolean)
        : [],
    }

    if (form.targetsJson.trim()) {
      try {
        payload.avg_resolution_time_targets = JSON.parse(form.targetsJson)
      } catch (error) {
        throw new Error("Resolution targets must be valid JSON.")
      }
    }

    return payload
  }

  const refreshDepartments = async () => {
    const data = await listDepartments(token)
    setDepartments(data)
    if (!data.find((entry) => entry.id === selectedId) && data.length) {
      setSelectedId(data[0].id)
    }
  }

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    try {
      const payload = parsePayload(createForm)
      if (!payload.name) {
        throw new Error("Department name is required.")
      }
      await createDepartment(payload, token)
      setCreateForm(emptyForm)
      await refreshDepartments()
      toast({ title: "Department created" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to create department",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedDepartment) return
    setSubmitting(true)
    try {
      const payload = parsePayload(editForm)
      await updateDepartment(selectedDepartment.id, payload, token)
      await refreshDepartments()
      toast({ title: "Department updated" })
    } catch (error) {
      console.error(error)
      toast({
        title: "Unable to update department",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Departments</h1>
        <p className="text-sm text-muted-foreground">
          Manage department structure, service categories, and resolution targets.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>All departments</CardTitle>
            <span className="text-sm text-muted-foreground">
              {loading ? "Loading…" : `${departments.length} total`}
            </span>
          </CardHeader>
          <CardContent className="max-h-[540px] overflow-auto p-0">
            <table className="min-w-full divide-y divide-border text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Name</th>
                  <th className="px-4 py-3 text-left font-medium">Manager</th>
                  <th className="px-4 py-3 text-left font-medium">Categories</th>
                  <th className="px-4 py-3 text-right font-medium">Target count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {departments.map((department) => {
                  const manager =
                    typeof department.manager === "object"
                      ? department.manager?.name
                      : department.manager ?? "—"
                  return (
                    <tr
                      key={department.id}
                      className={`cursor-pointer transition hover:bg-muted/40 ${
                        department.id === selectedId ? "bg-muted/60" : ""
                      }`}
                      onClick={() => setSelectedId(department.id)}
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-foreground">
                        {department.name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{manager || "Unassigned"}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {department.service_categories.length
                          ? department.service_categories.join(", ")
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">
                        {Object.keys(department.avg_resolution_time_targets ?? {}).length}
                      </td>
                    </tr>
                  )
                })}
                {!departments.length && !loading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-muted-foreground" colSpan={4}>
                      No departments found.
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
              <CardTitle>New department</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-4">
                <Input
                  placeholder="Name"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, name: event.target.value }))
                  }
                  required
                />
                <Input
                  placeholder="Parent department ID (optional)"
                  value={createForm.parent}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, parent: event.target.value }))
                  }
                />
                <Input
                  placeholder="Manager employee ID (optional)"
                  value={createForm.manager}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, manager: event.target.value }))
                  }
                />
                <Input
                  placeholder="Service categories (comma separated)"
                  value={createForm.serviceCategories}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, serviceCategories: event.target.value }))
                  }
                />
                <textarea
                  className="h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                  placeholder='Avg resolution targets JSON (e.g. {"pothole": 5})'
                  value={createForm.targetsJson}
                  onChange={(event) =>
                    setCreateForm((state) => ({ ...state, targetsJson: event.target.value }))
                  }
                />
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Saving…" : "Create department"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {selectedDepartment && (
            <Card>
              <CardHeader>
                <CardTitle>Edit “{selectedDepartment.name}”</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdate} className="space-y-4">
                  <Input
                    placeholder="Name"
                    value={editForm.name}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, name: event.target.value }))
                    }
                    required
                  />
                  <Input
                    placeholder="Parent department ID"
                    value={editForm.parent}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, parent: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Manager employee ID"
                    value={editForm.manager}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, manager: event.target.value }))
                    }
                  />
                  <Input
                    placeholder="Service categories (comma separated)"
                    value={editForm.serviceCategories}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, serviceCategories: event.target.value }))
                    }
                  />
                  <textarea
                    className="h-28 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-ring/50 focus-visible:ring-[3px]"
                    value={editForm.targetsJson}
                    onChange={(event) =>
                      setEditForm((state) => ({ ...state, targetsJson: event.target.value }))
                    }
                  />
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Updating…" : "Update department"}
                  </Button>
                </form>
                <Separator className="my-4" />
                <div className="space-y-2 text-sm">
                  <p className="text-muted-foreground">Resolution targets</p>
                  <pre className="max-h-40 overflow-auto rounded-md bg-muted/60 p-3 text-xs">
                    {JSON.stringify(selectedDepartment.avg_resolution_time_targets ?? {}, null, 2)}
                  </pre>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
