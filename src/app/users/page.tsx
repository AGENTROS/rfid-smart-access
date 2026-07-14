'use client';

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Edit2, 
  Upload, 
  UserCheck, 
  UserMinus, 
  Check, 
  X,
  CreditCard,
  Mail,
  Phone,
  Calendar,
  Sparkles,
  Info
} from 'lucide-react';
import { useAppState, User } from '@/lib/store';

export default function UsersPage() {
  const { 
    users, 
    cards, 
    addUser, 
    updateUser, 
    deleteUser, 
    bulkUploadUsers,
    currentUser
  } = useAppState();

  // State controls
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [deptFilter, setDeptFilter] = useState('all');
  
  // Selection/Bulk state
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  
  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  // Form Fields State
  const [formId, setFormId] = useState('');
  const [formName, setFormName] = useState('');
  const [formRfidUid, setFormRfidUid] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formDept, setFormDept] = useState('Engineering');
  const [formDesig, setFormDesig] = useState('Engineer');
  const [formGender, setFormGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [formExpiry, setFormExpiry] = useState('');
  const [formRole, setFormRole] = useState<'Super Admin' | 'Admin' | 'Security Staff' | 'Viewer'>('Viewer');
  const [formAccessLevel, setFormAccessLevel] = useState(1);
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');

  // Bulk Upload state
  const [bulkCsvText, setBulkCsvText] = useState('');

  // Check RBAC Permissions
  const canModify = useMemo(() => {
    return currentUser?.role === 'Super Admin' || currentUser?.role === 'Admin';
  }, [currentUser]);

  // Extract Departments for dropdown
  const departments = useMemo(() => {
    const depts = new Set<string>();
    users.forEach(u => depts.add(u.department));
    return ['all', ...Array.from(depts)];
  }, [users]);

  // Extract Unassigned Cards (available for binding)
  const unassignedCards = useMemo(() => {
    return cards.filter(c => !c.assignedUserId || (editingUser && c.uid === editingUser.rfidUid));
  }, [cards, editingUser]);

  // Search & Filter logic
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = 
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.rfidUid.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.department.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'all' || u.status === statusFilter;
      const matchDept = deptFilter === 'all' || u.department === deptFilter;

      return matchSearch && matchStatus && matchDept;
    });
  }, [users, searchTerm, statusFilter, deptFilter]);

  // Handle Selection
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedUserIds(filteredUsers.map(u => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleSelectUser = (userId: string, checked: boolean) => {
    if (checked) {
      setSelectedUserIds(prev => [...prev, userId]);
    } else {
      setSelectedUserIds(prev => prev.filter(id => id !== userId));
    }
  };

  // Open Add Form Modal
  const openAddModal = () => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can modify users.');
      return;
    }
    setEditingUser(null);
    setFormId(`USR${Math.floor(100 + Math.random() * 900)}`);
    setFormName('');
    // Prefill with first unassigned card if available
    setFormRfidUid(unassignedCards[0]?.uid || '');
    setFormEmail('');
    setFormPhone('');
    setFormDept('Engineering');
    setFormDesig('Software Engineer');
    setFormGender('Male');
    setFormExpiry(new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0]); // 1 year expiry
    setFormRole('Viewer');
    setFormAccessLevel(1);
    setFormStatus('active');
    setShowFormModal(true);
  };

  // Open Edit Form Modal
  const openEditModal = (user: User) => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can modify users.');
      return;
    }
    setEditingUser(user);
    setFormId(user.id);
    setFormName(user.name);
    setFormRfidUid(user.rfidUid);
    setFormEmail(user.email);
    setFormPhone(user.phone);
    setFormDept(user.department);
    setFormDesig(user.designation);
    setFormGender(user.gender);
    setFormExpiry(user.expiryDate);
    setFormRole(user.role);
    setFormAccessLevel(user.accessLevel);
    setFormStatus(user.status);
    setShowFormModal(true);
  };

  // Submit Add/Edit Form
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formName.trim() || !formRfidUid.trim()) {
      alert('Please fill out Name and RFID UID');
      return;
    }

    const payload: User = {
      id: formId,
      name: formName,
      rfidUid: formRfidUid.trim().toUpperCase(),
      email: formEmail,
      phone: formPhone,
      department: formDept,
      designation: formDesig,
      gender: formGender,
      joiningDate: editingUser ? editingUser.joiningDate : new Date().toISOString().split('T')[0],
      expiryDate: formExpiry,
      status: formStatus,
      role: formRole,
      accessLevel: formAccessLevel,
      createdBy: editingUser ? editingUser.createdBy : currentUser?.name || 'Admin',
      lastUpdated: new Date().toISOString(),
      photoUrl: editingUser?.photoUrl || `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random()*900000)}?w=150&auto=format&fit=crop&q=80`
    };

    if (editingUser) {
      updateUser(payload);
      // Trigger API sync
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      addUser(payload);
      // Trigger API sync
      fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    setShowFormModal(false);
  };

  // Toggle Single User Status (Active/Inactive)
  const toggleUserStatus = (user: User) => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can modify status.');
      return;
    }
    const updatedUser = {
      ...user,
      status: user.status === 'active' ? 'inactive' as const : 'active' as const,
      lastUpdated: new Date().toISOString()
    };
    updateUser(updatedUser);
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedUser)
    });
  };

  // Delete User
  const handleDeleteUser = (id: string) => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can delete users.');
      return;
    }
    if (confirm('Are you sure you want to delete this user? This will also unbind their RFID card.')) {
      deleteUser(id);
      fetch(`/api/users?id=${id}`, { method: 'DELETE' }); // sync to api
      setSelectedUserIds(prev => prev.filter(uid => uid !== id));
    }
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can perform bulk deletion.');
      return;
    }
    if (selectedUserIds.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedUserIds.length} selected users?`)) {
      selectedUserIds.forEach(id => {
        deleteUser(id);
        fetch(`/api/users?id=${id}`, { method: 'DELETE' });
      });
      setSelectedUserIds([]);
    }
  };

  // Bulk Deactivate
  const handleBulkDeactivate = () => {
    if (!canModify) {
      alert('Unauthorized: Only Admins can modify status.');
      return;
    }
    if (selectedUserIds.length === 0) return;

    if (confirm(`Are you sure you want to deactivate ${selectedUserIds.length} selected users?`)) {
      selectedUserIds.forEach(id => {
        const u = users.find(usr => usr.id === id);
        if (u) {
          const updated = { ...u, status: 'inactive' as const, lastUpdated: new Date().toISOString() };
          updateUser(updated);
          fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updated)
          });
        }
      });
      setSelectedUserIds([]);
    }
  };

  // Parse CSV for Bulk Upload
  const handleBulkUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkCsvText.trim()) return;

    try {
      const rows = bulkCsvText.trim().split('\n');
      const parsedUsers: User[] = [];

      rows.forEach((row, i) => {
        // Skip header if it is there
        if (i === 0 && row.toLowerCase().includes('name')) return;

        const cols = row.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
        if (cols.length < 3) return; // Need at least Name, UID, Dept

        const name = cols[0];
        const rfidUid = cols[1];
        const department = cols[2];
        const email = cols[3] || `${name.toLowerCase().replace(/\s+/g, '.')}@apexcorp.com`;
        const phone = cols[4] || '+1 (555) 000-0000';
        const designation = cols[5] || 'Associate';

        const id = `USR${Math.floor(100 + Math.random() * 900)}${i}`;
        
        parsedUsers.push({
          id,
          name,
          rfidUid,
          email,
          phone,
          department,
          designation,
          gender: 'Other',
          joiningDate: new Date().toISOString().split('T')[0],
          expiryDate: new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0],
          status: 'active',
          role: 'Viewer',
          accessLevel: 1,
          photoUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
          createdBy: currentUser?.name || 'Bulk Upload',
          lastUpdated: new Date().toISOString()
        });
      });

      if (parsedUsers.length === 0) {
        alert('Could not parse any valid rows. Please check CSV format.');
        return;
      }

      bulkUploadUsers(parsedUsers);
      
      // Sync each parsed user to API
      parsedUsers.forEach(pu => {
        fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pu)
        });
      });

      alert(`Successfully uploaded ${parsedUsers.length} users!`);
      setShowBulkModal(false);
      setBulkCsvText('');
    } catch (err) {
      alert('Failed to parse CSV string.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight font-sans">User Directory</h1>
          <p className="text-xs text-slate-400">Configure corporate personnel profile logs, RFID UIDs, and access authorization.</p>
        </div>

        {/* Create / Upload actions */}
        {canModify && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBulkModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 text-xs text-slate-300 hover:text-white transition cursor-pointer font-medium"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Bulk CSV Import</span>
            </button>
            
            <button
              onClick={openAddModal}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs text-white transition cursor-pointer font-semibold shadow-md shadow-blue-500/10"
            >
              <Plus className="w-4 h-4" />
              <span>Register User</span>
            </button>
          </div>
        )}
      </div>

      {/* Searching & Filtering Panel */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 shadow-md">
        
        {/* Search */}
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by name, email, department, RFID UID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl glass-input placeholder-slate-500 font-medium"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {/* Department Filter */}
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">All Departments</option>
          {departments.filter(d => d !== 'all').map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Bulk actions banner if selected items */}
      {selectedUserIds.length > 0 && (
        <div className="p-3 rounded-xl border border-blue-500/20 bg-blue-500/10 flex items-center justify-between text-xs text-blue-300">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-400" />
            <span>You have selected <span className="font-bold text-white">{selectedUserIds.length}</span> user profiles.</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleBulkDeactivate}
              className="px-3 py-1.5 rounded-lg border border-slate-700/60 bg-slate-800/40 hover:bg-slate-800 text-slate-200 cursor-pointer font-semibold"
            >
              Deactivate Selected
            </button>
            <button
              onClick={handleBulkDelete}
              className="px-3 py-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer font-semibold"
            >
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* User Directory Table */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-[#252538]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#252538] bg-white/2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="rounded border-slate-700 bg-slate-900 text-blue-500"
                  />
                </th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">RFID UID</th>
                <th className="py-3 px-4">Role & Level</th>
                <th className="py-3 px-4">Contact Info</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Status</th>
                {canModify && <th className="py-3 px-4 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="text-xs text-slate-300 divide-y divide-[#1D1D2C]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={canModify ? 9 : 8} className="py-16 text-center text-slate-500">
                    <p className="font-semibold text-slate-400">No personnel profiles registered</p>
                    <p className="text-[10px]">Create a new profile or bulk import some mock CSV lines.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isChecked = selectedUserIds.includes(user.id);
                  const isExpired = new Date(user.expiryDate) < new Date();
                  return (
                    <tr key={user.id} className={`hover:bg-white/2 transition-all ${isChecked ? 'bg-blue-600/3' : ''}`}>
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => handleSelectUser(user.id, e.target.checked)}
                          className="rounded border-slate-700 bg-slate-900 text-blue-500"
                        />
                      </td>

                      {/* Name/Dept/Photo */}
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-800 bg-slate-900">
                          {user.photoUrl ? (
                            <img src={user.photoUrl} alt={user.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-bold text-slate-400 text-xs">
                              {user.name.substring(0, 2)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-white leading-tight">{user.name}</p>
                          <span className="text-[10px] text-slate-500 font-medium">{user.department} • {user.designation}</span>
                        </div>
                      </td>

                      {/* Employee ID */}
                      <td className="py-3.5 px-4 font-mono text-slate-400">
                        {user.id}
                      </td>

                      {/* RFID Card Hex Code */}
                      <td className="py-3.5 px-4 font-mono flex items-center gap-1.5 text-slate-300">
                        <CreditCard className="w-3.5 h-3.5 text-blue-400" />
                        <span>{user.rfidUid || <span className="text-slate-600 italic">No Card</span>}</span>
                      </td>

                      {/* Role & Access level */}
                      <td className="py-3.5 px-4">
                        <div className="leading-tight">
                          <p className="text-slate-200 font-semibold">{user.role}</p>
                          <span className="text-[10px] text-slate-500">Access Level: <span className="font-bold">{user.accessLevel}</span></span>
                        </div>
                      </td>

                      {/* Contact fields */}
                      <td className="py-3.5 px-4 space-y-0.5">
                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <Mail className="w-3 h-3 text-slate-500" />
                          <span>{user.email || 'N/A'}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-400">
                          <Phone className="w-3 h-3 text-slate-500" />
                          <span>{user.phone || 'N/A'}</span>
                        </div>
                      </td>

                      {/* Expiry Date */}
                      <td className="py-3.5 px-4 font-mono text-[10px]">
                        <span className={isExpired ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                          {user.expiryDate}
                        </span>
                      </td>

                      {/* Status switch */}
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => toggleUserStatus(user)}
                          disabled={!canModify}
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold border px-2.5 py-0.5 rounded-full transition cursor-pointer disabled:pointer-events-none ${
                            user.status === 'active' 
                              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}
                        >
                          <span className={`w-1 h-1 rounded-full ${user.status === 'active' ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                          <span>{user.status === 'active' ? 'Enabled' : 'Disabled'}</span>
                        </button>
                      </td>

                      {/* Action buttons */}
                      {canModify && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEditModal(user)}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                              title="Edit User"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user.id)}
                              className="p-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/10 transition cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CRUD Add/Edit Form Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>{editingUser ? 'Modify User Profile' : 'Register New Personnel Profile'}</span>
              </h3>
              <button 
                onClick={() => setShowFormModal(false)}
                className="p-1 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
              
              {/* Form Row 1 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Employee ID</label>
                  <input
                    type="text"
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    disabled={editingUser !== null}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono disabled:opacity-50"
                    placeholder="USR001"
                    required
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Full Name</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="Enter name"
                    required
                  />
                </div>
              </div>

              {/* Form Row 2 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Email Address</label>
                  <input
                    type="email"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="name@company.com"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Phone Number</label>
                  <input
                    type="text"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              {/* Form Row 3 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Department</label>
                  <select
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
                  >
                    <option value="Engineering">Engineering</option>
                    <option value="Human Resources">Human Resources</option>
                    <option value="Security">Security</option>
                    <option value="Executive">Executive</option>
                    <option value="Research">Research</option>
                    <option value="Operations">Operations</option>
                    <option value="Visitor">Visitor / Guest</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Designation</label>
                  <input
                    type="text"
                    value={formDesig}
                    onChange={(e) => setFormDesig(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    placeholder="e.g. Lead Engineer"
                  />
                </div>
              </div>

              {/* Form Row 4 */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">RFID UID Binding</label>
                  <input
                    type="text"
                    value={formRfidUid}
                    onChange={(e) => setFormRfidUid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                    placeholder="e.g. 53:66:CF:0F"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Credential Expiry Date</label>
                  <input
                    type="date"
                    value={formExpiry}
                    onChange={(e) => setFormExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    required
                  />
                </div>
              </div>

              {/* Form Row 5 */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Gender</label>
                  <select
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value as any)}
                    className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">System Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as any)}
                    className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none"
                  >
                    <option value="Viewer">Viewer</option>
                    <option value="Security Staff">Security Staff</option>
                    <option value="Admin">Admin</option>
                    <option value="Super Admin">Super Admin</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Access Level</label>
                  <select
                    value={formAccessLevel}
                    onChange={(e) => setFormAccessLevel(parseInt(e.target.value))}
                    className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none"
                  >
                    <option value={1}>1 (Viewer)</option>
                    <option value={2}>2 (Staff)</option>
                    <option value={3}>3 (Admin)</option>
                    <option value={4}>4 (Super)</option>
                  </select>
                </div>
              </div>

              {/* Status Selector */}
              <div className="flex gap-4 items-center p-2.5 rounded-xl border border-slate-800/60 bg-slate-900/40">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Account Active Status:</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="formStatus"
                    value="active"
                    checked={formStatus === 'active'}
                    onChange={() => setFormStatus('active')}
                    className="text-blue-500"
                  />
                  <span>Enabled</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="formStatus"
                    value="inactive"
                    checked={formStatus === 'inactive'}
                    onChange={() => setFormStatus('inactive')}
                    className="text-blue-500"
                  />
                  <span>Disabled</span>
                </label>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-2 border-t border-[#222235] pt-4">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Save Profile
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload CSV Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-blue-400" />
                <span>Bulk CSV Import</span>
              </h3>
              <button 
                onClick={() => setShowBulkModal(false)}
                className="p-1 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkUploadSubmit} className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl border border-[#2B2B3E] bg-slate-900/30 text-[10px] text-slate-400 space-y-1.5">
                <p className="font-semibold text-slate-300">Expected Format (Paste plain text CSV lines):</p>
                <code className="block font-mono bg-black/50 p-2 rounded text-blue-400 leading-tight">
                  Name, RFID_UID, Department, Email, Phone, Designation<br />
                  Luke Skywalker, C1:D2:E3:F4, Operations, luke@apex.com, +1 555-9000, Technician<br />
                  Bruce Banner, E2:D3:C4:B5, Research, banner@apex.com, +1 555-8000, Scientist
                </code>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">CSV Content</label>
                <textarea
                  value={bulkCsvText}
                  onChange={(e) => setBulkCsvText(e.target.value)}
                  rows={8}
                  placeholder="Name,RFID_UID,Department,Email,Phone,Designation..."
                  className="w-full p-3 rounded-xl font-mono glass-input text-[11px]"
                  required
                />
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end gap-2 border-t border-[#222235] pt-4">
                <button
                  type="button"
                  onClick={() => setShowBulkModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Process Upload
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
