"use client"

import type React from "react"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Users, Clock, UserCheck, Edit, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Home } from "lucide-react"

interface StaffMember {
  id: string
  name: string
  email: string
  phone: string
  role: "admin" | "manager" | "cashier" | "waiter" | "kitchen"
  status: "active" | "inactive"
  joinDate: Date
  salary: number
  permissions: string[]
  shifts: Shift[]
}

interface Shift {
  id: string
  date: Date
  startTime: string
  endTime: string
  status: "scheduled" | "completed" | "missed"
}

const Staff: React.FC = () => {
  const { toast } = useToast()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    salary: "",
    permissions: [] as string[],
  })

  // Sample staff data
  const [staffMembers] = useState<StaffMember[]>([
    {
      id: "1",
      name: "Alice Johnson",
      email: "alice@restaurant.com",
      phone: "+91 9876543210",
      role: "manager",
      status: "active",
      joinDate: new Date("2023-06-15"),
      salary: 45000,
      permissions: ["manage_orders", "manage_staff", "view_reports"],
      shifts: [
        {
          id: "s1",
          date: new Date("2024-01-15"),
          startTime: "09:00",
          endTime: "17:00",
          status: "completed",
        },
      ],
    },
    {
      id: "2",
      name: "Bob Smith",
      email: "bob@restaurant.com",
      phone: "+91 9876543211",
      role: "cashier",
      status: "active",
      joinDate: new Date("2023-08-20"),
      salary: 25000,
      permissions: ["manage_orders", "process_payments"],
      shifts: [
        {
          id: "s2",
          date: new Date("2024-01-15"),
          startTime: "10:00",
          endTime: "18:00",
          status: "completed",
        },
      ],
    },
    {
      id: "3",
      name: "Carol Davis",
      email: "carol@restaurant.com",
      phone: "+91 9876543212",
      role: "waiter",
      status: "active",
      joinDate: new Date("2023-09-10"),
      salary: 20000,
      permissions: ["take_orders", "serve_customers"],
      shifts: [
        {
          id: "s3",
          date: new Date("2024-01-15"),
          startTime: "11:00",
          endTime: "19:00",
          status: "scheduled",
        },
      ],
    },
    {
      id: "4",
      name: "David Wilson",
      email: "david@restaurant.com",
      phone: "+91 9876543213",
      role: "kitchen",
      status: "active",
      joinDate: new Date("2023-07-05"),
      salary: 30000,
      permissions: ["manage_kitchen", "view_orders"],
      shifts: [
        {
          id: "s4",
          date: new Date("2024-01-15"),
          startTime: "08:00",
          endTime: "16:00",
          status: "completed",
        },
      ],
    },
  ])

  const roles = ["admin", "manager", "cashier", "waiter", "kitchen"]
  // const allPermissions = [
  //   "manage_orders",
  //   "process_payments",
  //   "manage_staff",
  //   "view_reports",
  //   "manage_inventory",
  //   "take_orders",
  //   "serve_customers",
  //   "manage_kitchen",
  // ]

  const getRoleColor = (role: StaffMember["role"]) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800"
      case "manager":
        return "bg-blue-100 text-blue-800"
      case "cashier":
        return "bg-green-100 text-green-800"
      case "waiter":
        return "bg-yellow-100 text-yellow-800"
      case "kitchen":
        return "bg-purple-100 text-purple-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (editingStaff) {
      toast({
        title: "Staff updated",
        description: `${formData.name} has been updated successfully`,
      })
    } else {
      toast({
        title: "Staff added",
        description: `${formData.name} has been added to your team`,
      })
    }

    // Reset form
    setFormData({
      name: "",
      email: "",
      phone: "",
      role: "",
      salary: "",
      permissions: [],
    })
    setIsAddDialogOpen(false)
    setEditingStaff(null)
  }

  const handleEdit = (staff: StaffMember) => {
    setEditingStaff(staff)
    setFormData({
      name: staff.name,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      salary: staff.salary.toString(),
      permissions: staff.permissions,
    })
    setIsAddDialogOpen(true)
  }

  const handleDelete = (staff: StaffMember) => {
    toast({
      title: "Staff removed",
      description: `${staff.name} has been removed from your team`,
    })
  }

  const activeStaff = staffMembers.filter((staff) => staff.status === "active").length
  const totalSalary = staffMembers.reduce((sum, staff) => sum + staff.salary, 0)

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/" className="flex items-center">
                <Home className="h-4 w-4 mr-1" />
                Home
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Staff Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Staff Management</h1>
            <p className="text-gray-600">Manage your restaurant staff and schedules</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Staff Member
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{editingStaff ? "Edit Staff Member" : "Add New Staff Member"}</DialogTitle>
                <DialogDescription>
                  {editingStaff ? "Update staff member details" : "Add a new member to your team"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                      className="col-span-3"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                      className="col-span-3"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="phone" className="text-right">
                      Phone
                    </Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
                      className="col-span-3"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="role" className="text-right">
                      Role
                    </Label>
                    <Select
                      value={formData.role}
                      onValueChange={(value) => setFormData((prev) => ({ ...prev, role: value }))}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((role) => (
                          <SelectItem key={role} value={role}>
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="salary" className="text-right">
                      Salary
                    </Label>
                    <Input
                      id="salary"
                      type="number"
                      value={formData.salary}
                      onChange={(e) => setFormData((prev) => ({ ...prev, salary: e.target.value }))}
                      className="col-span-3"
                      required
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit">{editingStaff ? "Update Staff" : "Add Staff"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Staff Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeStaff}</div>
            <p className="text-xs text-muted-foreground">Total team members</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Payroll</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalSalary.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Total monthly salaries</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">On Duty Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Currently working</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="staff" className="w-full">
        <TabsList>
          <TabsTrigger value="staff">Staff Members</TabsTrigger>
          <TabsTrigger value="schedules">Schedules</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
        </TabsList>

        <TabsContent value="staff" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {staffMembers.map((staff) => (
              <Card key={staff.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{staff.name}</CardTitle>
                    <Badge className={getRoleColor(staff.role)}>
                      {staff.role.charAt(0).toUpperCase() + staff.role.slice(1)}
                    </Badge>
                  </div>
                  <CardDescription>Joined {staff.joinDate.toLocaleDateString()}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <div className="font-medium">{staff.email}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Phone:</span>
                      <div className="font-medium">{staff.phone}</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Salary:</span>
                      <div className="font-medium">₹{staff.salary.toLocaleString()}/month</div>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-gray-600">Permissions:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {staff.permissions.map((permission, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {permission.replace("_", " ")}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(staff)} className="flex-1">
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(staff)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="schedules" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Weekly Schedule</CardTitle>
              <CardDescription>Manage staff schedules and shifts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {staffMembers.map((staff) => (
                  <div key={staff.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <h4 className="font-medium">{staff.name}</h4>
                        <p className="text-sm text-gray-600">{staff.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {staff.shifts.map((shift) => (
                        <Badge key={shift.id} variant="outline">
                          {shift.startTime} - {shift.endTime}
                        </Badge>
                      ))}
                      <Button size="sm" variant="outline">
                        Edit Schedule
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Attendance Tracking</CardTitle>
              <CardDescription>Monitor staff attendance and working hours</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {staffMembers.map((staff) => (
                  <div key={staff.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div>
                        <h4 className="font-medium">{staff.name}</h4>
                        <p className="text-sm text-gray-600">{staff.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="font-medium">8 hours</div>
                        <div className="text-sm text-gray-600">Today</div>
                      </div>
                      <Badge variant={staff.status === "active" ? "default" : "secondary"}>
                        {staff.status === "active" ? "Present" : "Absent"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default Staff
