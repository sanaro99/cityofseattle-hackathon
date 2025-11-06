"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Building2, LogOut, Menu, X } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

/**
 * Navigation Bar Component
 * Role-based navigation with logout functionality
 * Responsive mobile menu
 */
export function Navbar() {
  const router = useRouter()
  const [user, setUser] = useState<{ email: string; role: string } | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    // Get user from localStorage
    const userData = localStorage.getItem("user")
    if (userData) {
      setUser(JSON.parse(userData))
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("user")
    router.push("/")
  }

  const getRoleName = () => {
    if (!user) return ""
    switch (user.role) {
      case "admin":
        return "Department Admin"
      case "worker":
        return "Worker"
      default:
        return "User"
    }
  }

  const getDashboardLink = () => {
    if (!user) return "/"
    switch (user.role) {
      case "admin":
        return "/admin/dashboard"
      case "worker":
        return "/worker/dashboard"
      default:
        return "/user/dashboard"
    }
  }

  return (
    <nav className="bg-white border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <Link href={getDashboardLink()} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="p-2 bg-primary rounded-lg">
              <Building2 className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg hidden sm:inline">Resource Manager</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-4">
            {user && (
              <>
                <div className="text-sm">
                  <p className="font-medium">{getRoleName()}</p>
                  <p className="text-muted-foreground text-xs">{user.email}</p>
                </div>
                <Button onClick={handleLogout} variant="outline" size="sm">
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <Button variant="ghost" size="sm" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-white">
          <div className="px-4 py-4 space-y-3">
            {user && (
              <>
                <div className="text-sm pb-3 border-b border-border">
                  <p className="font-medium">{getRoleName()}</p>
                  <p className="text-muted-foreground text-xs">{user.email}</p>
                </div>
                <Button onClick={handleLogout} variant="outline" size="sm" className="w-full bg-transparent">
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
