"use client";

import type React from "react";
import { useState, useRef, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Shield,
  Bell,
  Lock,
  Camera,
  Save,
  Edit,
  Upload,
} from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { userApi } from "../api/api";

const Profile: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    firstName: "",
    lastName: "",
    email: user?.email || "",
    phone: "+91 9876543210",
    address: "123 Restaurant Street, Food City, FC 12345",
    bio: "Experienced restaurant manager with 5+ years in the hospitality industry.",
    joinDate: "January 15, 2023",
    role: "",
    roles: [] as string[],
    gender: "",
    dateOfBirth: "",
  });
  const [originalProfileData, setOriginalProfileData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    bio: "",
    gender: "",
    dateOfBirth: "",
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Fetch profile data including photo from API
  useEffect(() => {
    const fetchProfileData = async () => {
      if (!user?.id) return;
      
      try {
        setIsLoadingProfile(true);
        const response = await userApi.get(`/User/GetUser/${user.id}`);
        
        if (response.data) {
          const profileResponse = response.data.data || response.data;
          
          // Set profile photo if available
          if (profileResponse.avatarUrl || profileResponse.AvatarUrl) {
            const photoUrl = profileResponse.avatarUrl || profileResponse.AvatarUrl;
            setProfilePhoto(photoUrl);
          }
          
          // Update profile data with API response
          if (profileResponse.firstName || profileResponse.lastName || profileResponse.email) {
            const firstName = profileResponse.firstName || '';
            const lastName = profileResponse.lastName || '';
            const email = profileResponse.email || '';
            const phone = profileResponse.phone || '';
            const address = profileResponse.address || '';
            const bio = profileResponse.bio || '';
            const gender = profileResponse.gender || '';
            const dateOfBirth = profileResponse.dateOfBirth || '';
            
            setProfileData(prev => ({
              ...prev,
              firstName: firstName,
              lastName: lastName,
              name: `${firstName} ${lastName}`.trim() || profileResponse.username || prev.name,
              email: email,
              phone: phone,
              address: address,
              bio: bio,
              gender: gender,
              dateOfBirth: dateOfBirth,
              role: profileResponse.roles?.[0] || '',
              roles: profileResponse.roles || [],
            }));
            
            // Store original data for comparison
            setOriginalProfileData({
              firstName: firstName,
              lastName: lastName,
              email: email,
              phone: phone,
              address: address,
              bio: bio,
              gender: gender,
              dateOfBirth: dateOfBirth,
            });
          }
        }
      } catch (error) {
        console.error("[v0] Failed to fetch profile:", error);
        // Silently fail - use defaults from state
      } finally {
        setIsLoadingProfile(false);
      }
    };
    
    fetchProfileData();
  }, [user?.id]);

  const [securitySettings, setSecuritySettings] = useState({
    twoFactorAuth: false,
    emailNotifications: true,
    smsNotifications: false,
    orderAlerts: true,
    inventoryAlerts: true,
    staffAlerts: false,
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleProfileSave = async () => {
    if (!user?.id) {
      toast({
        title: "Error",
        description: "User ID not found.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingProfile(true);
    
    try {
      // Only include fields that have changed
      const updateData: any = {};
      
      if (profileData.firstName !== originalProfileData.firstName) {
        updateData.firstName = profileData.firstName;
      }
      if (profileData.lastName !== originalProfileData.lastName) {
        updateData.lastName = profileData.lastName;
      }
      if (profileData.email !== originalProfileData.email) {
        updateData.email = profileData.email;
      }
      if (profileData.phone !== originalProfileData.phone) {
        updateData.phone = profileData.phone;
      }
      if (profileData.address !== originalProfileData.address) {
        updateData.address = profileData.address;
      }
      if (profileData.bio !== originalProfileData.bio) {
        updateData.bio = profileData.bio;
      }
      if (profileData.gender !== originalProfileData.gender) {
        updateData.gender = profileData.gender;
      }
      if (profileData.dateOfBirth !== originalProfileData.dateOfBirth) {
        updateData.dateOfBirth = profileData.dateOfBirth;
      }

      // If no changes, just close edit mode
      if (Object.keys(updateData).length === 0) {
        console.log("[v0] No changes detected, closing edit mode");
        setIsEditing(false);
        return;
      }

      console.log("[v0] Updating profile with changed fields only:", updateData);

      // Use FormData format (required by backend API - matches User Management implementation)
      const formData = new FormData();
      formData.append("Id", user.id.toString());

      // Add only changed fields using proper field names
      if (updateData.firstName) formData.append("FirstName", updateData.firstName);
      if (updateData.lastName) formData.append("LastName", updateData.lastName);
      if (updateData.email) formData.append("Email", updateData.email);
      if (updateData.phone) formData.append("Phone", updateData.phone);
      if (updateData.address) formData.append("Address", updateData.address);
      if (updateData.bio) formData.append("Bio", updateData.bio);
      if (updateData.gender) formData.append("Gender", updateData.gender);
      if (updateData.dateOfBirth) formData.append("DateOfBirth", updateData.dateOfBirth);
      
      formData.append("UpdatedAt", new Date().toISOString());

      console.log("[v0] Sending FormData with fields:", Object.keys(updateData));

      const response = await userApi.put(`/User/UpdateUser/${user.id}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      
      console.log("[v0] Profile update response:", response.data);

      // Refetch the updated profile data from the API
      try {
        console.log("[v0] Fetching updated profile data...");
        const updatedResponse = await userApi.get(`/User/GetUser/${user.id}`);
        
        console.log("[v0] GET response received:", updatedResponse.data);
        
        if (updatedResponse.data) {
          const profileResponse = updatedResponse.data.data || updatedResponse.data;
          console.log("[v0] Profile response after parsing:", profileResponse);
          
          // Set profile photo if available
          if (profileResponse.avatarUrl || profileResponse.AvatarUrl) {
            const photoUrl = profileResponse.avatarUrl || profileResponse.AvatarUrl;
            setProfilePhoto(photoUrl);
          }
          
          // Update profile data with refreshed API response
          const firstName = profileResponse.firstName || '';
          const lastName = profileResponse.lastName || '';
          const email = profileResponse.email || '';
          const phone = profileResponse.phone || '';
          const address = profileResponse.address || '';
          const bio = profileResponse.bio || '';
          const gender = profileResponse.gender || '';
          const dateOfBirth = profileResponse.dateOfBirth || '';
          
          setProfileData(prev => ({
            ...prev,
            firstName: firstName,
            lastName: lastName,
            name: `${firstName} ${lastName}`.trim() || profileResponse.username || prev.name,
            email: email,
            phone: phone,
            address: address,
            bio: bio,
            gender: gender,
            dateOfBirth: dateOfBirth,
            role: profileResponse.roles?.[0] || '',
            roles: profileResponse.roles || [],
          }));
          
          // Update original data so next edits work correctly
          setOriginalProfileData({
            firstName: firstName,
            lastName: lastName,
            email: email,
            phone: phone,
            address: address,
            bio: bio,
            gender: gender,
            dateOfBirth: dateOfBirth,
          });
          
          console.log("[v0] Profile refreshed with updated data:", profileResponse);
        }
      } catch (refreshError) {
        console.error("[v0] Failed to refresh profile:", refreshError);
      }

      toast({
        title: "Profile updated",
        description: "Your profile information has been saved successfully.",
      });
      setIsEditing(false);
    } catch (error: any) {
      console.error("[v0] Failed to update profile:", error);
      toast({
        title: "Error updating profile",
        description: error?.response?.data?.message || "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handlePasswordChange = () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({
        title: "Password mismatch",
        description: "New password and confirm password do not match.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Password updated",
      description: "Your password has been changed successfully.",
    });

    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
  };

  const handleSecuritySave = () => {
    toast({
      title: "Security settings updated",
      description: "Your security preferences have been saved.",
    });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800 border-red-200";
      case "manager":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handlePhotoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setIsUploadingPhoto(true);

    try {
      const formData = new FormData();
      formData.append("userId", user?.id?.toString() || "260");
      formData.append("photo", file);

      console.log("[v0] Uploading photo for user:", user?.id || "260");

      const response = await userApi.post(
        "/User/UpdateUserProfilePhoto",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      console.log("[v0] Photo upload response:", response.data);

      const photoUrl = URL.createObjectURL(file);
      setProfilePhoto(photoUrl);

      toast({
        title: "Photo updated successfully",
        description: "Your profile photo has been updated.",
      });
    } catch (error: any) {
      console.error("[v0] Photo upload error:", error);
      toast({
        title: "Upload failed",
        description:
          error?.userMessage ||
          "Failed to update profile photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white-50 via-yellow-50 to-white">
      <div className="p-4 bg-white border-b">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Profile</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Profile Settings
            </h1>
            <p className="text-gray-600">
              Manage your account information and preferences
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1 border-2 border-red-100">
            <CardHeader className="bg-gradient-to-r from-red-500 to-yellow-500 text-white">
              <div className="flex flex-col items-center space-y-4">
                <div className="relative">
                  <Avatar
                    className="w-24 h-24 border-4 border-white cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={handleCameraClick}
                  >
                    <AvatarImage
                      src={
                        profilePhoto || "/placeholder.svg?height=96&width=96"
                      }
                      alt={user?.name}
                    />
                    <AvatarFallback className="bg-white text-red-500 text-2xl font-bold">
                      {user?.name?.charAt(0) || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <Button
                    size="sm"
                    className="absolute -bottom-2 -right-2 rounded-full w-8 h-8 p-0 bg-white text-red-500 hover:bg-gray-100 disabled:opacity-50"
                    onClick={handleCameraClick}
                    disabled={isUploadingPhoto}
                  >
                    {isUploadingPhoto ? (
                      <Upload className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </div>
                <div className="text-center">
                  <h2 className="text-xl font-bold">{user?.name}</h2>
                  <p className="text-red-100">{user?.email}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Role</span>
                  <div className="flex flex-wrap gap-2 justify-end">
                    {profileData.roles && profileData.roles.length > 0 ? (
                      profileData.roles.map((role) => (
                        <Badge
                          key={role}
                          className={`${getRoleBadgeColor(role.toLowerCase())} border`}
                        >
                          {role}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-gray-500">No role assigned</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Status</span>
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    Active
                  </Badge>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>Joined {profileData.joinDate}</span>
                </div>
              </div>
            </CardContent>
          </Card>

         <div className="lg:col-span-2">
  <Tabs defaultValue="personal" className="w-full space-y-6">
  <TabsList className="inline-flex items-center bg-gray-100 p-0.5 rounded-lg">
  <TabsTrigger
    value="personal"
    className="px-3 py-3 text-xs font-medium rounded-md transition-all
               data-[state=active]:bg-red-600
               data-[state=active]:text-white
               data-[state=inactive]:text-gray-600
               hover:bg-blue-50
               focus:outline-none focus:ring-2 focus:ring-blue-200
               whitespace-nowrap"
  >
    Personal Info
  </TabsTrigger>


                {/* <TabsTrigger
                  value="security"
                  className="data-[state=active]:bg-red-500 data-[state=active]:text-white"
                >
                  Security
                </TabsTrigger>
                <TabsTrigger
                  value="notifications"
                  className="data-[state=active]:bg-red-500 data-[state=active]:text-white"
                >
                  Notifications
                </TabsTrigger> */}
              </TabsList>

              <TabsContent value="personal" className="space-y-6">
                <Card className="border-2 border-red-100">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center">
                          <User className="mr-2 h-5 w-5 text-red-500" />
                          Personal Information
                        </CardTitle>
                        <CardDescription>
                          Update your personal details and contact information
                        </CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => setIsEditing(!isEditing)}
                        className="border-red-200 hover:bg-red-50"
                      >
                        <Edit className="mr-2 h-4 w-6" />
                        {isEditing ? "Cancel" : "Edit"}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="firstName">First Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 z-10 pointer-events-none" />
                          <Input
                            id="firstName"
                            value={profileData.firstName}
                            onChange={(e) =>
                              setProfileData((prev) => ({
                                ...prev,
                                firstName: e.target.value,
                              }))
                            }
                            disabled={!isEditing}
                            className="pl-10 border-red-200 focus:border-red-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 z-10 pointer-events-none" />
                          <Input
                            id="lastName"
                            value={profileData.lastName}
                            onChange={(e) =>
                              setProfileData((prev) => ({
                                ...prev,
                                lastName: e.target.value,
                              }))
                            }
                            disabled={!isEditing}
                            className="pl-10 border-red-200 focus:border-red-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Email Address</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 z-10 pointer-events-none" />
                          <Input
                            id="email"
                            type="email"
                            value={profileData.email}
                            onChange={(e) =>
                              setProfileData((prev) => ({
                                ...prev,
                                email: e.target.value,
                              }))
                            }
                            disabled={!isEditing}
                            className="pl-10 border-red-200 focus:border-red-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 z-10 pointer-events-none" />
                          <Input
                            id="phone"
                            value={profileData.phone}
                            onChange={(e) =>
                              setProfileData((prev) => ({
                                ...prev,
                                phone: e.target.value,
                              }))
                            }
                            disabled={!isEditing}
                            className="pl-10 border-red-200 focus:border-red-500"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="joinDate">Join Date</Label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4 z-10 pointer-events-none" />
                          <Input
                            id="joinDate"
                            value={profileData.joinDate}
                            disabled
                            className="pl-10 bg-gray-50 border-gray-200"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-3 text-gray-400 h-4 w-4" />
                        <Textarea
                          id="address"
                          value={profileData.address}
                          onChange={(e) =>
                            setProfileData((prev) => ({
                              ...prev,
                              address: e.target.value,
                            }))
                          }
                          disabled={!isEditing}
                          className="pl-10 border-red-200 focus:border-red-500"
                          rows={2}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bio">Bio</Label>
                      <Textarea
                        id="bio"
                        value={profileData.bio}
                        onChange={(e) =>
                          setProfileData((prev) => ({
                            ...prev,
                            bio: e.target.value,
                          }))
                        }
                        disabled={!isEditing}
                        className="border-red-200 focus:border-red-500"
                        rows={3}
                        placeholder="Tell us about yourself..."
                      />
                    </div>
                    {isEditing && (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setIsEditing(false)}
                          className="border-red-200 hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                        <Button
                          onClick={handleProfileSave}
                          disabled={isSavingProfile}
                          className="bg-red-500 hover:bg-red-600 disabled:opacity-50"
                        >
                          {isSavingProfile ? (
                            <>
                              <Upload className="mr-2 h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="mr-2 h-4 w-4" />
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="security" className="space-y-6">
                <Card className="border-2 border-red-100">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Lock className="mr-2 h-5 w-5 text-red-500" />
                      Change Password
                    </CardTitle>
                    <CardDescription>
                      Update your password to keep your account secure
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current Password</Label>
                      <Input
                        id="currentPassword"
                        type="password"
                        value={passwordData.currentPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({
                            ...prev,
                            currentPassword: e.target.value,
                          }))
                        }
                        className="border-red-200 focus:border-red-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New Password</Label>
                      <Input
                        id="newPassword"
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({
                            ...prev,
                            newPassword: e.target.value,
                          }))
                        }
                        className="border-red-200 focus:border-red-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword">
                        Confirm New Password
                      </Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                          }))
                        }
                        className="border-red-200 focus:border-red-500"
                      />
                    </div>
                    <Button
                      onClick={handlePasswordChange}
                      className="bg-red-500 hover:bg-red-600"
                    >
                      Update Password
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-2 border-yellow-100">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Shield className="mr-2 h-5 w-5 text-yellow-500" />
                      Security Settings
                    </CardTitle>
                    <CardDescription>
                      Configure additional security options
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label>Two-Factor Authentication</Label>
                        <p className="text-sm text-gray-600">
                          Add an extra layer of security to your account
                        </p>
                      </div>
                      <Switch
                        checked={securitySettings.twoFactorAuth}
                        onCheckedChange={(checked) =>
                          setSecuritySettings((prev) => ({
                            ...prev,
                            twoFactorAuth: checked,
                          }))
                        }
                      />
                    </div>
                    <Separator />
                    <Button
                      onClick={handleSecuritySave}
                      className="bg-yellow-500 hover:bg-yellow-600"
                    >
                      Save Security Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="notifications" className="space-y-6">
                <Card className="border-2 border-blue-100">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Bell className="mr-2 h-5 w-5 text-blue-500" />
                      Notification Preferences
                    </CardTitle>
                    <CardDescription>
                      Choose how you want to receive notifications
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Email Notifications</Label>
                          <p className="text-sm text-gray-600">
                            Receive notifications via email
                          </p>
                        </div>
                        <Switch
                          checked={securitySettings.emailNotifications}
                          onCheckedChange={(checked) =>
                            setSecuritySettings((prev) => ({
                              ...prev,
                              emailNotifications: checked,
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>SMS Notifications</Label>
                          <p className="text-sm text-gray-600">
                            Receive notifications via SMS
                          </p>
                        </div>
                        <Switch
                          checked={securitySettings.smsNotifications}
                          onCheckedChange={(checked) =>
                            setSecuritySettings((prev) => ({
                              ...prev,
                              smsNotifications: checked,
                            }))
                          }
                        />
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Order Alerts</Label>
                          <p className="text-sm text-gray-600">
                            Get notified about new orders
                          </p>
                        </div>
                        <Switch
                          checked={securitySettings.orderAlerts}
                          onCheckedChange={(checked) =>
                            setSecuritySettings((prev) => ({
                              ...prev,
                              orderAlerts: checked,
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Inventory Alerts</Label>
                          <p className="text-sm text-gray-600">
                            Get notified about low stock items
                          </p>
                        </div>
                        <Switch
                          checked={securitySettings.inventoryAlerts}
                          onCheckedChange={(checked) =>
                            setSecuritySettings((prev) => ({
                              ...prev,
                              inventoryAlerts: checked,
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label>Staff Alerts</Label>
                          <p className="text-sm text-gray-600">
                            Get notified about staff activities
                          </p>
                        </div>
                        <Switch
                          checked={securitySettings.staffAlerts}
                          onCheckedChange={(checked) =>
                            setSecuritySettings((prev) => ({
                              ...prev,
                              staffAlerts: checked,
                            }))
                          }
                        />
                      </div>
                    </div>
                    <Button
                      onClick={handleSecuritySave}
                      className="bg-blue-500 hover:bg-blue-600"
                    >
                      Save Notification Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;