import React, { useState, useEffect, useCallback } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  BuildingIcon,
  Briefcase,
  Calendar,
  CheckCircle,
  XCircle,
  Edit,
  X,
  Key,
  AlertCircle,
  Clock,
  Users,
  Lock,
  ShieldCheck,
  Star,
  Settings,
  Eye,
} from "lucide-react";
import { Button } from "../../components/common";
import Input from "../../components/common/Input";
import {  IUser, UserRole } from "../../core/types";
import { Roles } from "../../core/enums/roles";
import UserService from "../../core/services/user";
import { toast } from "sonner";
import { useStore } from "../../core/contexts/StoreProvider";

const UserProfile = () => {
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [formData, setFormData] = useState<Partial<IUser>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showChangePassword, setShowChangePassword] = useState(false);
  const { user: userData } = useStore();
  const userId = userData?.id || "";
  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});

  // Fetch user data
  const fetchUser = useCallback(async () => {
    try {
      setLoading(true);
      const response = await UserService.getById(userId);
      
      if (response) {
        setUser(response.results);
        setFormData(response.results);
      }
    } catch (error) {
      console.error("Failed to fetch user:", error);
      toast.error("Failed to load user profile", {
        description: "An error occurred while loading the user profile.",
      });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const handleInputChange = (field: keyof IUser) => (value: any) => {
    const actualValue = value?.target?.value !== undefined ? value.target.value : value;
    setFormData((prev) => ({ ...prev, [field]: actualValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const handlePasswordChange = (field: string) => (value: any) => {
    const actualValue = value?.target?.value !== undefined ? value.target.value : value;
    setPasswordData((prev) => ({ ...prev, [field]: actualValue }));
    if (passwordErrors[field]) {
      setPasswordErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateProfile = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.first_name?.trim()) {
      newErrors.first_name = "First name is required";
    }
    if (!formData.last_name?.trim()) {
      newErrors.last_name = "Last name is required";
    }
    if (!formData.email?.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format";
    }
    if (!formData.phone?.trim()) {
      newErrors.phone = "Phone number is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!passwordData.current_password) {
      newErrors.current_password = "Current password is required";
    }
    if (!passwordData.new_password) {
      newErrors.new_password = "New password is required";
    } else if (passwordData.new_password.length < 8) {
      newErrors.new_password = "Password must be at least 8 characters";
    }
    if (!passwordData.confirm_password) {
      newErrors.confirm_password = "Please confirm your password";
    } else if (passwordData.new_password !== passwordData.confirm_password) {
      newErrors.confirm_password = "Passwords do not match";
    }

    setPasswordErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveChanges = async () => {
    if (!validateProfile()) return;

    try {
      setSaving(true);
      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
      };

      const result = await UserService.update(userId, updateData);
      if (result) {
        setUser(result.results);
        setFormData(result.results);
        setEditing(false);
        toast.success("Profile updated successfully", {
          description: "Your profile information has been updated.",
        });
      }
    } catch (error: any) {
      console.error("Failed to update profile:", error);
      toast.error("Failed to update profile", {
        description: error?.message || "An error occurred while updating the profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!validatePassword()) return;

    try {
      setSaving(true);
      await UserService.updatePassword(
        userId,
        passwordData.current_password,
        passwordData.new_password
      );

      setShowChangePassword(false);
      setPasswordData({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      toast.success("Password changed successfully", {
        description: "Your password has been updated.",
      });
    } catch (error: any) {
      console.error("Failed to change password:", error);
      toast.error("Failed to change password", {
        description: error?.message || "An error occurred while changing the password.",
      });
    } finally {
      setSaving(false);
    }
  };


  const getRoleDetails = (role: string) => {
    const roles = {
      [Roles.SUPER_ADMIN]: {
        icon: ShieldCheck,
        color: "from-purple-500 to-indigo-600",
        bg: "bg-purple-50",
        text: "text-purple-700",
        border: "border-purple-200",
        label: "Super Admin",
      },
      [Roles.ADMIN]: {
        icon: Shield,
        color: "from-blue-500 to-blue-600",
        bg: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        label: "Administrator",
      },
      [Roles.SALES]: {
        icon: Users,
        color: "from-emerald-500 to-teal-600",
        bg: "bg-emerald-50",
        text: "text-emerald-700",
        border: "border-emerald-200",
        label: "Sales Representative",
      },
      [Roles.TECHNICIAN]: {
        icon: Settings,
        color: "from-orange-500 to-amber-600",
        bg: "bg-orange-50",
        text: "text-orange-700",
        border: "border-orange-200",
        label: "Technician",
      },
      [Roles.VIEWER]: {
        icon: Eye,
        color: "from-gray-500 to-gray-600",
        bg: "bg-gray-50",
        text: "text-gray-700",
        border: "border-gray-200",
        label: "Viewer",
      },
      default: {
        icon: Roles.SALES,
        color: "from-gray-400 to-gray-500",
        bg: "bg-gray-50",
        text: "text-gray-700",
        border: "border-gray-200",
        label: "User",
      },
    };
    return roles[role as UserRole];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 border-t-primary"></div>
          <div className="mt-4 text-sm text-gray-500">Loading profile...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mb-4">
          <AlertCircle className="w-10 h-10 text-red-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">User Not Found</h3>
        <p className="text-sm text-gray-500">The requested user profile could not be loaded.</p>
      </div>
    );
  }

  const roleDetails = getRoleDetails(user.role as UserRole);

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-gray-50 to-white">
      {/* Header Section */}
   

      {/* Content Section */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white  shadow-sm border border-gray-100 p-4 flex items-center gap-4">
              <div className="w-12 h-12  bg-blue-50 flex items-center justify-center">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">Joined</p>
                <p className="text-sm font-semibold text-gray-900">
                  {user.created_at
                    ? new Date(user.created_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "-"}
                </p>
              </div>
            </div>
            <div className="bg-white  shadow-sm border border-gray-100 p-4 flex items-center gap-4">
              <div className="w-12 h-12  bg-purple-50 flex items-center justify-center">
                <BuildingIcon className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">Organizations</p>
                <p className="text-sm font-semibold text-gray-900">
                  {user.entities?.length || 0}
                </p>
              </div>
            </div>
            <div className="bg-white  shadow-sm border border-gray-100 p-4 flex items-center gap-4">
              <div className="w-12 h-12  bg-emerald-50 flex items-center justify-center">
                <Users className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">Permissions</p>
                <p className="text-sm font-semibold text-gray-900">
                  {user.permissions ? Object.values(user.permissions).filter(Boolean).length : 0}
                </p>
              </div>
            </div>
            <div className="bg-white  shadow-sm border border-gray-100 p-4 flex items-center gap-4">
              <div className="w-12 h-12  bg-amber-50 flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500">Last Updated</p>
                <p className="text-sm font-semibold text-gray-900">
                  {user.updated_at
                    ? new Date(user.updated_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })
                    : "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 bg-card lg:grid-cols-3 gap-6">
            {/* Personal Information */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white  shadow-sm border border-gray-100 p-6">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-6">
                  <User className="w-5 h-5 text-primary-600" />
                  Personal Information
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      First Name
                    </label>
                    {editing ? (
                      <Input
                        type="text"
                        value={formData.first_name || ""}
                        onChange={handleInputChange("first_name")}
                        error={errors.first_name}
                        placeholder="First name"
                      />
                    ) : (
                      <p className="text-sm text-gray-900 font-medium">
                        {user.first_name || "-"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      Last Name
                    </label>
                    {editing ? (
                      <Input
                        type="text"
                        value={formData.last_name || ""}
                        onChange={handleInputChange("last_name")}
                        error={errors.last_name}
                        placeholder="Last name"
                      />
                    ) : (
                      <p className="text-sm text-gray-900 font-medium">
                        {user.last_name || "-"}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      Email Address
                    </label>
                    {editing ? (
                      <Input
                        type="email"
                        value={formData.email || ""}
                        onChange={handleInputChange("email")}
                        error={errors.email}
                        placeholder="Email address"
                        prefixIcon={<Mail className="w-4 h-4 text-gray-400" />}
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Mail className="w-4 h-4 text-gray-400" />
                        {user.email || "-"}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      Phone Number
                    </label>
                    {editing ? (
                      <Input
                        type="text"
                        value={formData.phone || ""}
                        onChange={handleInputChange("phone")}
                        error={errors.phone}
                        placeholder="Phone number"
                        prefixIcon={<Phone className="w-4 h-4 text-gray-400" />}
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Phone className="w-4 h-4 text-gray-400" />
                        {user.phone || "-"}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">
                      Address
                    </label>
                    {editing ? (
                      <Input
                        type="text"
                        value={formData.address || ""}
                        onChange={handleInputChange("address")}
                        placeholder="Enter your address"
                        prefixIcon={<MapPin className="w-4 h-4 text-gray-400" />}
                      />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {user.address || "No address provided"}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex justify-end items-center gap-3 mt-4">
                    {editing ? (
                        <>

                            <Button
                                onClick={()=>handleSaveChanges()}
                                type="submit"
                                className="bg-primary-600 hover:bg-primary-700 text-white py-2 px-4 rounded-md text-sm font-medium"
                            >
                                Save Changes
                            </Button>
                        </>
                    ) : null}
                </div>
              </div>

              {/* Organizations */}
             
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Account Stats */}
              <div className="bg-white  shadow-sm border border-gray-100 p-6">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                  <Briefcase className="w-5 h-5 text-primary-600" />
                  Account Stats
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-xs text-gray-500">Status</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                      user.is_active ? "text-emerald-600" : "text-red-600"
                    }`}>
                      {user.is_active ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          Active
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" />
                          Inactive
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-xs text-gray-500">Verification</span>
                    <span className={`inline-flex items-center gap-1 text-xs font-medium ${
                      user.verified ? "text-emerald-600" : "text-amber-600"
                    }`}>
                      {user.verified ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          Verified
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" />
                          Pending
                        </>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-xs text-gray-500">Total Permissions</span>
                    <span className="text-xs font-medium text-gray-900">
                      {user.permissions ? Object.values(user.permissions).filter(Boolean).length : 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-xs text-gray-500">Role Level</span>
                    <span className={`text-xs font-medium ${roleDetails.text}`}>
                      {roleDetails.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-gradient-to-br from-primary-50 to-indigo-50  shadow-sm border border-primary-100 p-6">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
                  <Star className="w-5 h-5 text-primary-600" />
                  Quick Actions
                </h3>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start bg-white border-gray-200 hover:border-primary-300 hover:bg-primary-50"
                    onClick={() => setShowChangePassword(true)}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    Change Password
                  </Button>
                  {!editing && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => setEditing(true)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Profile
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Modal */}
      {showChangePassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-card  shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col animate-in slide-in-from-bottom-4 duration-300">
            <div className="flex-shrink-0 px-6 py-5 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center">
                  <Key className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>
                  <p className="text-sm text-gray-500">Update your account password</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowChangePassword(false);
                  setPasswordData({
                    current_password: "",
                    new_password: "",
                    confirm_password: "",
                  });
                  setPasswordErrors({});
                }}
                className="p-2 hover:bg-gray-100  transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Current Password
                </label>
                <Input
                  type="password"
                  value={passwordData.current_password}
                  onChange={handlePasswordChange("current_password")}
                  error={passwordErrors.current_password}
                  placeholder="Enter current password"
                  prefixIcon={<Lock className="w-4 h-4 text-gray-400" />}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  New Password
                </label>
                <Input
                  type="password"
                  value={passwordData.new_password}
                  onChange={handlePasswordChange("new_password")}
                  error={passwordErrors.new_password}
                  placeholder="Enter new password (min 8 characters)"
                  prefixIcon={<Key className="w-4 h-4 text-gray-400" />}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirm New Password
                </label>
                <Input
                  type="password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordChange("confirm_password")}
                  error={passwordErrors.confirm_password}
                  placeholder="Confirm new password"
                  prefixIcon={<Key className="w-4 h-4 text-gray-400" />}
                />
              </div>

              <div className="bg-blue-50  p-3 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-700">
                  Password must be at least 8 characters long and include a mix of letters, numbers, and symbols.
                </p>
              </div>
            </div>

            <div className="flex-shrink-0 bg-card px-6 py-4 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 rounded-b-2xl">
              <Button
                variant="outline"
                onClick={() => {
                  setShowChangePassword(false);
                  setPasswordData({
                    current_password: "",
                    new_password: "",
                    confirm_password: "",
                  });
                  setPasswordErrors({});
                }}
                disabled={saving}
                className="border-gray-200 hover:bg-gray-50"
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleChangePassword}
                disabled={saving}
                className="flex items-center gap-2"
              >
                <Key className="w-4 h-4" />
                {saving ? "Changing..." : "Change Password"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;