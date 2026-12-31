
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  ShoppingBag,
  Heart,
  LogOut,
  Menu,
  Shield,
  Plus,
  KeyRound,
  Trash2,
  Pencil,
  ClipboardCheck,
  RefreshCw,
  Building2,
  UserCog,
  Mail,
} from "lucide-react";
import "./AdminDashboard.css";
import { toast } from "react-toastify";
const API = "https://sharemart.onrender.com/api/admin";
const DONATION_API = "https://sharemart.onrender.com/api/donations";

function AdminDashboard() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Show all success messages at the top
  useEffect(() => {
    if (message) {
      toast.success(message, {
        position: "top-center",
        autoClose: 3000,
        theme: "colored",
      });
    }
  }, [message]);

  // Show all error messages at the top
  useEffect(() => {
    if (error) {
      toast.error(error, {
        position: "top-center",
        autoClose: 4000,
        theme: "colored",
      });
    }
  }, [error]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState("dashboard");

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);

  const [pendingProducts, setPendingProducts] = useState([]);
  const [pendingDonations, setPendingDonations] = useState([]);

  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingDonations, setLoadingDonations] = useState(false);

  const [processingProduct, setProcessingProduct] = useState("");
  const [processingDonation, setProcessingDonation] = useState("");

  const [showRoleForm, setShowRoleForm] = useState(false);
  const [showPermissionForm, setShowPermissionForm] = useState(false);

  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [permissionName, setPermissionName] = useState("");
  const [permissionDescription, setPermissionDescription] = useState("");

  const [selectedRoles, setSelectedRoles] = useState({});
  const [selectedPermissions, setSelectedPermissions] = useState({});
  const [expandedRole, setExpandedRole] = useState(null);

  const [editingRole, setEditingRole] = useState(null);
  const [editingPermission, setEditingPermission] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [totalMessages, setTotalMessages] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const token = localStorage.getItem("token");

  const [emailCategory, setEmailCategory] = useState("all");
  const [emailSubject, setEmailSubject] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailResult, setEmailResult] = useState(null);
  const sendBulkEmail = async (e) => {
    e.preventDefault();

    if (!emailSubject.trim() || !emailMessage.trim()) {
      toast.error("Subject and message are required.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to send this email to ${emailCategory === "all" ? "ALL USERS" : emailCategory.toUpperCase() + "S"}?`
    );

    if (!confirmed) return;

    try {
      setSendingEmail(true);
      setEmailResult(null);

      const data = await request(
        "/api/send-bulk-email",
        {
          method: "POST",
          body: JSON.stringify({
            recipientType: emailCategory,
            subject: emailSubject,
            message: emailMessage
          })
        }
      );

      setEmailResult(data);

      toast.success(data.message);

      setEmailSubject("");
      setEmailMessage("");

    } catch (error) {
      toast.error(error.message || "Email sending failed.");
    } finally {
      setSendingEmail(false);
    }
  };
  const request = async (url, options = {}) => {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  };


  const getRoleName = (role) => {
    if (typeof role === "string") return role.toLowerCase();
    return role?.name?.toLowerCase() || "";
  };

  const hasRole = (user, roleName) =>
    user.roles?.some(
      (role) => getRoleName(role) === roleName.toLowerCase()
    );
  const normalUsers = users.filter((user) =>
    hasRole(user, "user")
  );

  const sellers = users.filter((user) => hasRole(user, "seller"));
  const donors = users.filter((user) => hasRole(user, "donor"));
  const ngos = users.filter((user) => hasRole(user, "ngo"));




  useEffect(() => {
    getAdminDashboard();
    getUsers();
    getRoles();
    getPermissions();
    getPendingProducts();
    getPendingDonations();
  }, []);

  const getAdminDashboard = async () => {
    try {
      const data = await request(`${API}/dashboard`);
      setMessage(data.message || "");
    } catch (err) {
      setError(err.message);
    }
  };

  const getUsers = async () => {
    try {
      const data = await request(`${API}/users`);
      setUsers(data.users || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const getRoles = async () => {
    try {
      const data = await request(`${API}/roles`);
      setRoles(data.roles || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const getPermissions = async () => {
    try {
      const data = await request(`${API}/permissions`);
      setPermissions(data.permissions || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const getPendingProducts = async () => {
    try {
      setLoadingProducts(true);

      const data = await request(`${API}/pending-products`);
      setPendingProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingProducts(false);
    }
  };

  const getPendingDonations = async () => {
    try {
      setLoadingDonations(true);

      const data = await request(`${DONATION_API}/admin/pending`);

      setPendingDonations(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDonations(false);
    }
  };
  const getContacts = async () => {
    try {
      setLoadingContacts(true);

      const data = await request(`${API}/contacts`);

      setContacts(data.contacts || []);
      setTotalMessages(data.totalMessages || 0);
      setUnreadMessages(data.unreadMessages || 0);
    } catch (err) {
      toast.error(err.message || "Failed to load contact messages.");
    } finally {
      setLoadingContacts(false);
    }
  };

  const updateContactStatus = async (contactId, status) => {
    try {
      const data = await request(`${API}/contacts/${contactId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });

      toast.success(data.message || "Message status updated.");

      setSelectedContact((prev) =>
        prev?._id === contactId ? data.contact : prev
      );

      await getContacts();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteContact = async (contactId) => {
    if (!window.confirm("Are you sure you want to delete this message?")) {
      return;
    }

    try {
      const data = await request(`${API}/contacts/${contactId}`, {
        method: "DELETE",
      });

      toast.success(data.message || "Message deleted successfully.");

      setSelectedContact((prev) =>
        prev?._id === contactId ? null : prev
      );

      await getContacts();
    } catch (err) {
      toast.error(err.message);
    }
  };


  const updateProductStatus = async (productId, action) => {
    const actionText = action === "approve" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${actionText} this product?`)) {
      return;
    }

    try {
      setError("");
      setMessage("");
      setProcessingProduct(productId);

      const data = await request(
        `${API}/products/${productId}/${action}`,
        { method: "PATCH" }
      );

      setMessage(
        data.message ||
        (action === "approve"
          ? "Product approved successfully."
          : "Product rejected successfully.")
      );

      await getPendingProducts();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingProduct("");
    }
  };


  const updateDonationStatus = async (donationId, action) => {
    const actionText = action === "Approved" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${actionText} this donation?`
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");
      setProcessingDonation(donationId);

      const data = await request(
        `${DONATION_API}/admin/${donationId}/review`,
        {
          method: "PATCH",
          body: JSON.stringify({ action }),
        }
      );

      setMessage(
        data.message ||
        `Donation ${action.toLowerCase()} successfully.`
      );

      await getPendingDonations();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessingDonation("");
    }
  };



  const createRole = async (e) => {
    e.preventDefault();

    if (!roleName.trim()) {
      toast.error("Role name is required.", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }

    try {
      const data = await request(`${API}/roles`, {
        method: "POST",
        body: JSON.stringify({
          name: roleName.trim(),
          description: roleDescription,
          permissions: [],
        }),
      });

      setRoleName("");
      setRoleDescription("");
      setShowRoleForm(false);

      await getRoles();
      toast.success(data.message || "Role created successfully!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updateRole = async (e) => {
    e.preventDefault();

    if (!roleName.trim()) {
      toast.error("Role name is required.", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }

    try {
      await request(`${API}/roles/${editingRole._id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: roleName.trim(),
          description: roleDescription,
        }),
      });

      setEditingRole(null);
      setRoleName("");
      setRoleDescription("");
      setShowRoleForm(false);

      await getRoles();

      toast.success("Role updated successfully!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteRole = async (roleId, name) => {
    if (name.toLowerCase() === "admin") {
      toast.error("Admin role cannot be deleted.");
      return;
    }

    if (!window.confirm(`Are you sure you want to delete ${name} role?`)) {
      return;
    }

    try {
      await request(`${API}/roles/${roleId}`, {
        method: "DELETE",
      });

      await getRoles();
      await getUsers();

      toast.success("Role deleted successfully!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openEditRole = (role) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDescription(role.description || "");
    setShowRoleForm(true);
  };



  const createPermission = async (e) => {
    e.preventDefault();

    if (!permissionName.trim()) {
      toast.error("Permission name is required.", {
        position: "top-center",
        autoClose: 3000,
      });
      return;
    }

    try {
      const data = await request(`${API}/permissions`, {
        method: "POST",
        body: JSON.stringify({
          name: permissionName.trim(),
          description: permissionDescription,
        }),
      });

      setPermissionName("");
      setPermissionDescription("");
      setShowPermissionForm(false);

      await getPermissions();
      await getRoles();

      setSelectedPermissions({});

      toast.success(
        data.message || "Permission created and assigned to Admin!"
      );
    } catch (err) {
      toast.error(err.message);
    }
  };

  const updatePermission = async (e) => {
    e.preventDefault();

    if (!permissionName.trim()) {
      alert("Permission name is required.");
      return;
    }

    try {
      await request(`${API}/permissions/${editingPermission._id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: permissionName.trim(),
          description: permissionDescription,
        }),
      });

      setEditingPermission(null);
      setPermissionName("");
      setPermissionDescription("");
      setShowPermissionForm(false);

      await getPermissions();

      toast.success("Permission updated successfully.");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deletePermission = async (permissionId, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) {
      return;
    }

    try {
      await request(`${API}/permissions/${permissionId}`, {
        method: "DELETE",
      });

      await getPermissions();
      await getRoles();

      setSelectedPermissions({});

      toast.success("Permission deleted successfully.");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openEditPermission = (permission) => {
    setEditingPermission(permission);
    setPermissionName(permission.name);
    setPermissionDescription(permission.description || "");
    setShowPermissionForm(true);
  };


  const handleRoleChange = (userId, roleId) => {
    setSelectedRoles((prev) => {
      const user = users.find((item) => item._id === userId);

      const current =
        prev[userId] ||
        user?.roles?.map((role) =>
          typeof role === "string" ? role : role._id
        ) ||
        [];

      return {
        ...prev,
        [userId]: current.includes(roleId)
          ? current.filter((id) => id !== roleId)
          : [...current, roleId],
      };
    });
  };

  const updateRoles = async (userId, roleIds) => {
    if (!roleIds || roleIds.length === 0) {
      setError("Please select at least one role.");
      return;
    }

    try {
      setError("");
      setMessage("");

      await request(`${API}/users/${userId}/roles`, {
        method: "PUT",
        body: JSON.stringify({ roles: roleIds }),
      });

      setMessage("Roles updated successfully.");

      await getUsers();

      setSelectedRoles((prev) => {
        const updated = { ...prev };
        delete updated[userId];
        return updated;
      });
    } catch (err) {
      setError(err.message);
    }
  };


  const handlePermissionChange = (roleId, permissionId) => {
    const role = roles.find((item) => item._id === roleId);

    setSelectedPermissions((prev) => {
      const current =
        prev[roleId] ??
        role?.permissions?.map((permission) =>
          typeof permission === "string" ? permission : permission._id
        ) ??
        [];

      return {
        ...prev,
        [roleId]: current.includes(permissionId)
          ? current.filter((id) => id !== permissionId)
          : [...current, permissionId],
      };
    });
  };

  const updateRolePermissions = async (roleId, permissionIds) => {
    try {
      setError("");
      setMessage("");

      await request(`${API}/roles/${roleId}`, {
        method: "PUT",
        body: JSON.stringify({
          permissions: permissionIds,
        }),
      });

      setMessage("Permissions updated successfully.");

      await getRoles();

      setSelectedPermissions((prev) => ({
        ...prev,
        [roleId]: permissionIds,
      }));
    } catch (err) {
      setError(err.message);
    }
  };


  const deleteUser = async (userId, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) {
      return;
    }

    try {
      await request(`${API}/users/${userId}`, {
        method: "DELETE",
      });

      await getUsers();

      toast.success("User deleted successfully.");
    } catch (err) {
      toast.error(err.message);
    }
  };


  const showSection = (section) => {
    setActiveSection(section);
    setMessage("");
    setError("");

    if (section === "pending-products") getPendingProducts();
    if (section === "pending-donations") getPendingDonations();
    if (section === "users" ||
      section === "sellers" ||
      section === "donors" ||
      section === "ngos") {
      getUsers();
    }
    if (section === "contacts") getContacts();
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.reload();
  };



  const renderUserRow = (user) => {
    const currentRoles =
      selectedRoles[user._id] ??
      user.roles?.map((role) =>
        typeof role === "string" ? role : role._id
      ) ??
      [];

    return (
      <div key={user._id} className="user-row">
        <div className="user-info">
          <strong>{user.name}</strong>
          <p className="user-email">{user.email}</p>

          <div className="user-role-list">
            {user.roles?.length > 0 ? (
              user.roles.map((role, index) => (
                <span
                  key={typeof role === "string" ? role : role._id || index}
                  className="role-badge"
                >
                  {getRoleName(role)}
                </span>
              ))
            ) : (
              <span className="role-badge">No Role</span>
            )}
          </div>
        </div>

        <div className="user-actions">
          <div className="role-selector">
            {roles
              .filter((role) => role.name.toLowerCase() !== "admin")
              .map((role) => (
                <label key={role._id} className="role-checkbox">
                  <input
                    type="checkbox"
                    checked={currentRoles.includes(role._id)}
                    onChange={() => handleRoleChange(user._id, role._id)}
                  />
                  <span>{role.name}</span>
                </label>
              ))}

            <button
              className="save-role-btn"
              onClick={() => updateRoles(user._id, currentRoles)}
            >
              Save Roles
            </button>
          </div>

          <button
            className="delete-user-btn"
            onClick={() => deleteUser(user._id, user.name)}
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      </div>
    );
  };


  const renderUserSection = (title, description, userList, emptyText) => (
    <div className="dashboard-section">
      <div className="section-header">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        <button onClick={getUsers}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {userList.length === 0 ? (
        <div className="empty-dashboard">
          <Users size={40} />
          <h3>{emptyText}</h3>
        </div>
      ) : (
        userList.map(renderUserRow)
      )}
    </div>
  );

  return (
    <div className="dashboard-container">
      {/* Sidebar */}
      <aside
        className={`dashboard-sidebar ${sidebarOpen ? "open" : "closed"
          }`}
      >
        <div className="dashboard-logo">
          <div className="logo-icon">♻</div>

          {sidebarOpen && (
            <span>
              Share<span>Mart</span>
            </span>
          )}
        </div>

        <div className="sidebar-menu">
          <button
            className={`sidebar-item ${activeSection === "dashboard" ? "active" : ""
              }`}
            onClick={() => showSection("dashboard")}
          >
            <LayoutDashboard size={20} />
            {sidebarOpen && <span>Dashboard</span>}
          </button>

          <button
            className={`sidebar-item ${activeSection === "users" ? "active" : ""
              }`}
            onClick={() => showSection("users")}
          >
            <Users size={20} />
            {sidebarOpen && <span>Users ({normalUsers.length})</span>}
          </button>

          <button
            className={`sidebar-item ${activeSection === "sellers" ? "active" : ""
              }`}
            onClick={() => showSection("sellers")}
          >
            <ShoppingBag size={20} />
            {sidebarOpen && <span>Sellers ({sellers.length})</span>}
          </button>

          <button
            className={`sidebar-item ${activeSection === "donors" ? "active" : ""
              }`}
            onClick={() => showSection("donors")}
          >
            <Heart size={20} />
            {sidebarOpen && <span>Donors ({donors.length})</span>}
          </button>

          <button
            className={`sidebar-item ${activeSection === "ngos" ? "active" : ""
              }`}
            onClick={() => showSection("ngos")}
          >
            <Building2 size={20} />
            {sidebarOpen && <span>NGOs ({ngos.length})</span>}
          </button>



          <button
            className={`sidebar-item ${activeSection === "pending-products" ? "active" : ""
              }`}
            onClick={() => showSection("pending-products")}
          >
            <ClipboardCheck size={20} />
            {sidebarOpen && (
              <span>Pending Products ({pendingProducts.length})</span>
            )}
          </button>

          <button
            className={`sidebar-item ${activeSection === "pending-donations" ? "active" : ""
              }`}
            onClick={() => showSection("pending-donations")}
          >
            <Heart size={20} />
            {sidebarOpen && (
              <span>Pending Donations ({pendingDonations.length})</span>
            )}
          </button>
          <button
            className={`sidebar-item ${activeSection === "contacts" ? "active" : ""
              }`}
            onClick={() => showSection("contacts")}
          >
            <Mail size={20} />
            {sidebarOpen && (
              <span>Contact Messages ({unreadMessages})</span>
            )}
          </button>
          <button
            className={`sidebar-item ${activeSection === "bulk-email" ? "active" : ""
              }`}
            onClick={() => showSection("bulk-email")}
          >
            <Mail size={20} />
            {sidebarOpen && <span>Bulk Email</span>}
          </button>
          <button
            className={`sidebar-item ${activeSection === "roles" ? "active" : ""
              }`}
            onClick={() => showSection("roles")}
          >
            <Shield size={20} />
            {sidebarOpen && <span>Roles</span>}
          </button>

          <button
            className={`sidebar-item ${activeSection === "permissions" ? "active" : ""
              }`}
            onClick={() => showSection("permissions")}
          >
            <KeyRound size={20} />
            {sidebarOpen && <span>Permissions</span>}
          </button>
        </div>

        <button className="sidebar-item logout" onClick={logout}>
          <LogOut size={20} />
          {sidebarOpen && <span>Logout</span>}
        </button>
      </aside>

      {/* Main Content */}
      <div className="dashboard-main">
        {/* Topbar */}
        <div className="dashboard-topbar">
          <button
            className="menu-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={22} />
          </button>

          <div>
            <h1>Admin Dashboard</h1>
            <p>Manage your ShareMart platform</p>
          </div>

          <div className="dashboard-profile">
            <div className="profile-avatar">A</div>
            <div>
              <strong>Admin</strong>
              <small>Administrator</small>
            </div>
          </div>
        </div>

        {/* Dashboard Overview */}
        {activeSection === "dashboard" && (
          <>
            <div className="dashboard-welcome">
              <div>
                <h2>Welcome back, Admin! 👋</h2>
                <p>
                  Here's what's happening with your ShareMart platform today.
                </p>
              </div>
            </div>

            <div className="dashboard-cards">
              <div className="dashboard-card">
                <div className="card-icon">
                  <Users size={24} />
                </div>
                <div>
                  <p>Users</p>
                  <h3>{normalUsers.length}</h3>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <p>Sellers</p>
                  <h3>{sellers.length}</h3>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">
                  <Heart size={24} />
                </div>
                <div>
                  <p>Donors</p>
                  <h3>{donors.length}</h3>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">
                  <Building2 size={24} />
                </div>
                <div>
                  <p>NGOs</p>
                  <h3>{ngos.length}</h3>
                </div>
              </div>



              <div className="dashboard-card">
                <div className="card-icon">
                  <Shield size={24} />
                </div>
                <div>
                  <p>Total Roles</p>
                  <h3>{roles.length}</h3>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">
                  <KeyRound size={24} />
                </div>
                <div>
                  <p>Permissions</p>
                  <h3>{permissions.length}</h3>
                </div>
              </div>

              <div className="dashboard-card">
                <div className="card-icon">
                  <ClipboardCheck size={24} />
                </div>
                <div>
                  <p>Pending Products</p>
                  <h3>{pendingProducts.length}</h3>
                </div>
              </div>
            </div>

            <div className="dashboard-section">
              <div className="section-header">
                <h2>Quick Overview</h2>
              </div>

              <div className="overview-grid">
                <button onClick={() => showSection("users")}>
                  <Users size={25} />
                  <strong>Manage Users</strong>
                  <span>Users with only the user role</span>
                </button>

                <button onClick={() => showSection("sellers")}>
                  <ShoppingBag size={25} />
                  <strong>Manage Sellers</strong>
                  <span>View seller accounts</span>
                </button>

                <button onClick={() => showSection("donors")}>
                  <Heart size={25} />
                  <strong>Manage Donors</strong>
                  <span>View donor accounts</span>
                </button>

                <button onClick={() => showSection("ngos")}>
                  <Building2 size={25} />
                  <strong>Manage NGOs</strong>
                  <span>View NGO accounts</span>
                </button>


                <button onClick={() => showSection("pending-products")}>
                  <ClipboardCheck size={25} />
                  <strong>Pending Products</strong>
                  <span>Review seller product requests</span>
                </button>

                <button onClick={() => showSection("pending-donations")}>
                  <Heart size={25} />
                  <strong>Pending Donations</strong>
                  <span>Review donation requests</span>
                </button>

                <button onClick={() => showSection("roles")}>
                  <Shield size={25} />
                  <strong>Manage Roles</strong>
                  <span>Create and manage roles</span>
                </button>

                <button onClick={() => showSection("permissions")}>
                  <KeyRound size={25} />
                  <strong>Manage Permissions</strong>
                  <span>Control role permissions</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* User Sections */}
        {activeSection === "users" &&
          renderUserSection(
            "Users",
            "Users who have only the user role assigned.",
            normalUsers,
            "No normal users found"
          )}

        {activeSection === "sellers" &&
          renderUserSection(
            "Sellers",
            "Users who have the seller role.",
            sellers,
            "No sellers found"
          )}

        {activeSection === "donors" &&
          renderUserSection(
            "Donors",
            "Users who have the donor role.",
            donors,
            "No donors found"
          )}

        {activeSection === "ngos" &&
          renderUserSection(
            "NGOs",
            "Users who have the NGO role.",
            ngos,
            "No NGOs found"
          )}


        {/* Pending Products */}
        {activeSection === "pending-products" && (
          <div className="dashboard-section">
            <div className="section-header">
              <div>
                <h2>Pending Product Requests</h2>
                <p>Review seller products before publishing them.</p>
              </div>

              <button onClick={getPendingProducts}>
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {loadingProducts ? (
              <div className="empty-dashboard">
                <p>Loading pending products...</p>
              </div>
            ) : pendingProducts.length === 0 ? (
              <div className="empty-dashboard">
                <ClipboardCheck size={40} />
                <h3>No pending products</h3>
                <p>New seller requests will appear here.</p>
              </div>
            ) : (
              <div className="pending-products-list">
                {pendingProducts.map((product) => (
                  <div className="pending-product-card" key={product._id}>
                    {product.image ? (
                      <img
                        className="pending-product-image"
                        src={product.image}
                        alt={product.name}
                      />
                    ) : (
                      <div className="pending-product-no-image">
                        No Image
                      </div>
                    )}

                    <div className="pending-product-info">
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      <p><strong>Price:</strong> ৳{product.price}</p>
                      <p><strong>Category:</strong> {product.category}</p>
                      <p><strong>Condition:</strong> {product.condition}</p>
                      <p><strong>Location:</strong> {product.location}</p>
                      <p>
                        <strong>Seller:</strong>{" "}
                        {product.seller?.name || "Unknown"}
                      </p>
                      <p>
                        <strong>Email:</strong>{" "}
                        {product.seller?.email || "Not available"}
                      </p>

                      <span className="pending-product-status">
                        Pending Approval
                      </span>

                      <div className="pending-product-actions">
                        <button
                          className="approve-product-btn"
                          disabled={processingProduct === product._id}
                          onClick={() =>
                            updateProductStatus(product._id, "approve")
                          }
                        >
                          {processingProduct === product._id
                            ? "Please wait..."
                            : "Approve"}
                        </button>

                        <button
                          className="reject-product-btn"
                          disabled={processingProduct === product._id}
                          onClick={() =>
                            updateProductStatus(product._id, "reject")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Pending Donations */}
        {activeSection === "pending-donations" && (
          <div className="dashboard-section">
            <div className="section-header">
              <div>
                <h2>Pending Donation Requests</h2>
                <p>Review donations submitted by donors before publishing.</p>
              </div>

              <button onClick={getPendingDonations}>
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            {loadingDonations ? (
              <div className="empty-dashboard">
                <p>Loading pending donations...</p>
              </div>
            ) : pendingDonations.length === 0 ? (
              <div className="empty-dashboard">
                <Heart size={40} />
                <h3>No pending donations</h3>
                <p>New donor submissions will appear here.</p>
              </div>
            ) : (
              <div className="pending-products-list">
                {pendingDonations.map((donation) => (
                  <div className="pending-product-card" key={donation._id}>
                    {donation.image ? (
                      <img
                        className="pending-product-image"
                        src={donation.image}
                        alt={donation.title}
                      />
                    ) : (
                      <div className="pending-product-no-image">
                        No Image
                      </div>
                    )}

                    <div className="pending-product-info">
                      <h3>{donation.title}</h3>
                      <p>{donation.description}</p>
                      <p><strong>Category:</strong> {donation.category}</p>
                      <p><strong>Quantity:</strong> {donation.quantity}</p>
                      <p><strong>Location:</strong> {donation.location}</p>

                      {donation.category === "Food" &&
                        donation.expiryDate && (
                          <p>
                            <strong>Expiry Date:</strong>{" "}
                            {new Date(
                              donation.expiryDate
                            ).toLocaleDateString()}
                          </p>
                        )}

                      <p>
                        <strong>Donor:</strong>{" "}
                        {donation.donor?.name || "Unknown"}
                      </p>
                      <p>
                        <strong>Email:</strong>{" "}
                        {donation.donor?.email || "Not available"}
                      </p>

                      <span className="pending-product-status">
                        Pending Approval
                      </span>

                      <div className="pending-product-actions">
                        <button
                          className="approve-product-btn"
                          disabled={processingDonation === donation._id}
                          onClick={() =>
                            updateDonationStatus(donation._id, "Approved")
                          }
                        >
                          {processingDonation === donation._id
                            ? "Please wait..."
                            : "Approve"}
                        </button>

                        <button
                          className="reject-product-btn"
                          disabled={processingDonation === donation._id}
                          onClick={() =>
                            updateDonationStatus(donation._id, "Rejected")
                          }
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contact Messages */}
        {activeSection === "contacts" && (
          <div className="dashboard-section contact-admin-section">
            <div className="section-header">
              <div>
                <h2>Contact Messages</h2>
                <p>View and manage messages received from ShareMart users.</p>
              </div>

              <button onClick={getContacts}>
                <RefreshCw size={15} />
                Refresh
              </button>
            </div>

            <div className="contact-admin-stats">
              <div>
                <Mail size={22} />
                <div>
                  <p>Total Messages</p>
                  <h3>{totalMessages}</h3>
                </div>
              </div>

              <div>
                <Mail size={22} />
                <div>
                  <p>Unread Messages</p>
                  <h3>{unreadMessages}</h3>
                </div>
              </div>
            </div>

            {loadingContacts ? (
              <div className="empty-dashboard">
                <p>Loading contact messages...</p>
              </div>
            ) : contacts.length === 0 ? (
              <div className="empty-dashboard">
                <Mail size={40} />
                <h3>No contact messages found</h3>
                <p>Messages submitted through Contact Us will appear here.</p>
              </div>
            ) : (
              <div className="contact-admin-list">
                {contacts.map((contact) => (
                  <div className="contact-admin-card" key={contact._id}>
                    <div className="contact-admin-card-header">
                      <div>
                        <h3>{contact.name}</h3>
                        <p>{contact.email}</p>
                      </div>

                      <span
                        className={`contact-status ${contact.status === "Unread" ? "unread" : "read"
                          }`}
                      >
                        {contact.status}
                      </span>
                    </div>

                    <div className="contact-admin-details">
                      <p>
                        <strong>Subject:</strong>{" "}
                        {contact.subject || "No Subject"}
                      </p>

                      <p>
                        <strong>Received:</strong>{" "}
                        {contact.createdAt
                          ? new Date(contact.createdAt).toLocaleString()
                          : "Not available"}
                      </p>

                      <p className="contact-admin-message">
                        {contact.message}
                      </p>
                    </div>

                    <div className="contact-admin-actions">
                      <button
                        className="contact-view-btn"
                        onClick={() => {
                          setSelectedContact(contact);

                          if (contact.status === "Unread") {
                            updateContactStatus(contact._id, "Read");
                          }
                        }}
                      >
                        View Message
                      </button>
                      <button
                        className="contact-reply-btn"
                        onClick={() => {
                          const subject = encodeURIComponent(
                            `Re: ${contact.subject || "Your message to ShareMart"}`
                          );

                          const body = encodeURIComponent(
                            `Hello ${contact.name},\n\nThank you for contacting ShareMart.\n\n`
                          );

                          const gmailUrl =
                            `https://mail.google.com/mail/?view=cm&fs=1` +
                            `&to=${encodeURIComponent(contact.email)}` +
                            `&su=${subject}` +
                            `&body=${body}`;

                          window.open(gmailUrl, "_blank");
                        }}
                      >
                        <Mail size={15} />
                        Reply via Gmail
                      </button>
                      <button
                        className="contact-status-btn"
                        onClick={() => {
                          const subject = encodeURIComponent(
                            `Re: ${contact.subject || "Your message to ShareMart"}`
                          );

                          const body = encodeURIComponent(
                            `Hello ${contact.name},\n\nThank you for contacting ShareMart.\n\n`
                          );

                          const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                            contact.email
                          )}&su=${subject}&body=${body}`;

                          window.open(gmailUrl, "_blank", "noopener,noreferrer");
                        }}
                      >
                        Mark as {contact.status === "Read" ? "Unread" : "Read"}
                      </button>

                      <button
                        className="contact-delete-btn"
                        onClick={() => deleteContact(contact._id)}
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedContact && (
              <div className="contact-modal-overlay">
                <div className="contact-message-modal">
                  <button
                    className="contact-modal-close"
                    onClick={() => setSelectedContact(null)}
                  >
                    ×
                  </button>

                  <h2>Message Details</h2>

                  <p><strong>Name:</strong> {selectedContact.name}</p>
                  <p><strong>Email:</strong> {selectedContact.email}</p>
                  <p><strong>Subject:</strong> {selectedContact.subject || "No Subject"}</p>
                  <p>
                    <strong>Date:</strong>{" "}
                    {selectedContact.createdAt
                      ? new Date(selectedContact.createdAt).toLocaleString()
                      : "Not available"}
                  </p>

                  <div className="contact-modal-message">
                    {selectedContact.message}
                  </div>

                  <button
                    className="contact-view-btn"
                    onClick={() => setSelectedContact(null)}
                  >
                    Close
                  </button>

                </div>
              </div>
            )}
          </div>
        )}


        {/* Bulk Email Section */}

        {activeSection === "bulk-email" && (
          <div className="dashboard-section bulk-email-section">

            <div className="section-header">
              <div>
                <h2>Bulk Email</h2>
                <p>
                  Send announcements and updates to ShareMart members.
                </p>
              </div>
            </div>

            <form onSubmit={sendBulkEmail}>

              <div className="bulk-email-form">

                <label>
                  Recipient Category
                </label>

                <select
                  value={emailCategory}
                  onChange={(e) => setEmailCategory(e.target.value)}
                >
                  <option value="all">All Users</option>
                  <option value="user">General Users</option>
                  <option value="donor">Donors</option>
                  <option value="seller">Sellers</option>
                  <option value="ngo">NGOs</option>
                </select>

                <label>
                  Email Subject
                </label>

                <input
                  type="text"
                  placeholder="Enter email subject"
                  value={emailSubject}
                  maxLength={150}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  required
                />

                <label>
                  Email Message
                </label>

                <textarea
                  rows={10}
                  placeholder="Write your email message here..."
                  value={emailMessage}
                  maxLength={10000}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  required
                />

                <button
                  type="submit"
                  disabled={sendingEmail}
                >
                  {sendingEmail
                    ? "Sending Emails..."
                    : "Send Bulk Email"}
                </button>

              </div>

            </form>

            {emailResult && (
              <div className="bulk-email-result">

                <h3>Email Sending Results</h3>

                <p>Total Recipients: {emailResult.total}</p>

                <p>Successfully Sent: {emailResult.sent}</p>

                <p>Failed: {emailResult.failed}</p>

              </div>
            )}

          </div>
        )}

        {/* Roles */}
        {activeSection === "roles" && (
          <div className="dashboard-section">
            <div className="section-header">
              <div>
                <h2>Roles & Permissions</h2>
                <p>Create roles and manage their permissions.</p>
              </div>

              <button
                className="add-role-btn"
                onClick={() => {
                  setEditingRole(null);
                  setRoleName("");
                  setRoleDescription("");
                  setShowRoleForm(!showRoleForm);
                }}
              >
                <Plus size={17} /> Add Role
              </button>
            </div>

            {showRoleForm && (
              <form
                className="role-form role-edit-form"
                onSubmit={editingRole ? updateRole : createRole}
              >
                <h3>
                  {editingRole ? "Update Role" : "Create New Role"}
                </h3>

                <label>
                  Role Name
                  <input
                    type="text"
                    placeholder="e.g. seller"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                  />
                </label>

                <label>
                  Role Description
                  <textarea
                    placeholder="Describe this role..."
                    value={roleDescription}
                    onChange={(e) => setRoleDescription(e.target.value)}
                    rows={4}
                  />
                </label>

                <div className="role-edit-actions">
                  <button
                    type="button"
                    className="cancel-permission-btn"
                    onClick={() => {
                      setShowRoleForm(false);
                      setEditingRole(null);
                      setRoleName("");
                      setRoleDescription("");
                    }}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="create-permission-btn">
                    {editingRole ? "Update Role" : "Create Role"}
                  </button>
                </div>
              </form>
            )}

            <div className="roles-list">
              {roles.map((role) => {
                const currentPermissions =
                  selectedPermissions[role._id] ??
                  role.permissions?.map((permission) =>
                    typeof permission === "string"
                      ? permission
                      : permission._id
                  ) ??
                  [];

                const isExpanded = expandedRole === role._id;

                return (
                  <div className="role-management-card" key={role._id}>
                    <div className="role-card-header">
                      <div className="role-card-info">
                        <strong>{role.name}</strong>
                        <p>{role.description || "No description"}</p>

                        <span className="role-permission-count">
                          {currentPermissions.length} permissions assigned
                        </span>
                      </div>

                      <div className="role-card-actions">
                        <button
                          type="button"
                          className="edit-btn"
                          onClick={() => openEditRole(role)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        {role.name.toLowerCase() !== "admin" && (
                          <button
                            className="delete-role-btn"
                            onClick={() =>
                              deleteRole(role._id, role.name)
                            }
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        )}

                        <button
                          className="permission-dropdown-btn"
                          onClick={() =>
                            setExpandedRole(
                              isExpanded ? null : role._id
                            )
                          }
                        >
                          {isExpanded
                            ? "Hide Permissions"
                            : "View Permissions"}
                          <span>{isExpanded ? "▲" : "▼"}</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="role-permissions-content">
                        <h4>
                          <KeyRound size={16} />
                          Permissions for {role.name}
                        </h4>

                        {permissions.length === 0 ? (
                          <p>No permissions available.</p>
                        ) : (
                          <div className="permission-checkbox-grid">
                            {permissions.map((permission) => (
                              <label
                                key={permission._id}
                                className="permission-checkbox"
                              >
                                <input
                                  type="checkbox"
                                  checked={currentPermissions.includes(
                                    permission._id
                                  )}
                                  onChange={() =>
                                    handlePermissionChange(
                                      role._id,
                                      permission._id
                                    )
                                  }
                                />

                                <div>
                                  <strong>{permission.name}</strong>
                                  <small>
                                    {permission.description ||
                                      "No description"}
                                  </small>
                                </div>
                              </label>
                            ))}
                          </div>
                        )}

                        <div className="role-permission-footer">
                          <span>
                            {currentPermissions.length} permissions selected
                          </span>

                          <button
                            className="save-permission-btn"
                            onClick={() =>
                              updateRolePermissions(
                                role._id,
                                currentPermissions
                              )
                            }
                          >
                            Save Permissions
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* Permissions */}
        {activeSection === "permissions" && (
          <div className="dashboard-section">
            <div className="section-header">
              <div>
                <h2>Permissions</h2>
                <p>Create and manage platform permissions.</p>
              </div>

              <button
                className="add-role-btn"
                onClick={() => {
                  if (showPermissionForm) {
                    setShowPermissionForm(false);
                    setEditingPermission(null);
                    setPermissionName("");
                    setPermissionDescription("");
                  } else {
                    setEditingPermission(null);
                    setPermissionName("");
                    setPermissionDescription("");
                    setShowPermissionForm(true);
                  }
                }}
              >
                <Plus size={17} />
                Add Permission
              </button>
            </div>

            {showPermissionForm && (
              <form
                className="permission-form"
                onSubmit={
                  editingPermission
                    ? updatePermission
                    : createPermission
                }
              >
                <div className="permission-form-heading">
                  <div className="permission-form-icon">
                    <KeyRound size={23} />
                  </div>

                  <div>
                    <h3>
                      {editingPermission
                        ? "Update Permission"
                        : "Create New Permission"}
                    </h3>
                    <p>
                      Define a permission and describe what it allows users to do.
                    </p>
                  </div>
                </div>

                <div className="permission-form-fields">
                  <label>
                    Permission Name
                    <input
                      type="text"
                      placeholder="e.g. product.view"
                      value={permissionName}
                      onChange={(e) => setPermissionName(e.target.value)}
                    />
                    <small>Use a clear name such as product.view or user.create.</small>
                  </label>

                  <label>
                    Permission Description
                    <textarea
                      placeholder="Describe what this permission allows..."
                      value={permissionDescription}
                      onChange={(e) =>
                        setPermissionDescription(e.target.value)
                      }
                      rows={4}
                    />
                  </label>
                </div>

                <div className="permission-form-actions">
                  <button
                    type="button"
                    className="cancel-permission-btn"
                    onClick={() => {
                      setShowPermissionForm(false);
                      setEditingPermission(null);
                      setPermissionName("");
                      setPermissionDescription("");
                    }}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="create-permission-btn">
                    <Plus size={17} />
                    {editingPermission
                      ? "Update Permission"
                      : "Create Permission"}
                  </button>
                </div>
              </form>
            )}

            <div className="permissions-list">
              {permissions.map((permission) => (
                <div className="permission-row" key={permission._id}>
                  <div>
                    <strong>{permission.name}</strong>
                    <p>
                      {permission.description || "No description"}
                    </p>
                  </div>

                  <div className="permission-actions">
                    <button
                      className="edit-btn"
                      onClick={() => openEditPermission(permission)}
                    >
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      className="delete-role-btn"
                      onClick={() =>
                        deletePermission(permission._id, permission.name)
                      }
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}


      </div>
    </div>
  );
}

export default AdminDashboard;
