'use client';

import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  CreditCard, 
  History, 
  Trash2, 
  RefreshCw, 
  ShieldAlert, 
  Check, 
  X, 
  Calendar, 
  UserPlus, 
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import { useAppState, RFIDCard, User } from '@/lib/store';

export default function CardsPage() {
  const { 
    cards, 
    users, 
    addCard, 
    updateCard, 
    deleteCard, 
    updateUser,
    currentUser 
  } = useAppState();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'lost' | 'visitor'>('all');
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  
  const [selectedCard, setSelectedCard] = useState<RFIDCard | null>(null);

  // Form Fields State (Add Card)
  const [formUid, setFormUid] = useState('');
  const [formStatus, setFormStatus] = useState<RFIDCard['status']>('inactive');
  const [formExpiry, setFormExpiry] = useState('');

  // Replacement Form State
  const [replaceOldCardUid, setReplaceOldCardUid] = useState('');
  const [replaceNewCardUid, setReplaceNewCardUid] = useState('');
  const [replaceReason, setReplaceReason] = useState<'lost' | 'damaged' | 'upgrade'>('lost');

  // Check Permissions
  const canModify = useMemo(() => {
    return currentUser?.role === 'Super Admin' || currentUser?.role === 'Admin';
  }, [currentUser]);

  // Filtered Cards
  const filteredCards = useMemo(() => {
    return cards.filter(c => {
      const matchSearch = 
        c.uid.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.assignedUserId && c.assignedUserId.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [cards, searchTerm, statusFilter]);

  // Map users list to map ID -> Name quickly
  const userMap = useMemo(() => {
    const map: { [key: string]: User } = {};
    users.forEach(u => { map[u.id] = u; });
    return map;
  }, [users]);

  const unassignedCards = useMemo(() => {
    return cards.filter(c => !c.assignedUserId && c.status !== 'lost');
  }, [cards]);

  const activeAssignedCards = useMemo(() => {
    return cards.filter(c => c.assignedUserId);
  }, [cards]);

  // Open Add Card modal
  const openAddModal = () => {
    if (!canModify) return alert('Unauthorized');
    setFormUid('');
    setFormStatus('inactive');
    setFormExpiry(new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0]);
    setShowAddModal(true);
  };

  // Submit Add Card
  const handleAddCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUid.trim()) return;

    // Check duplicate
    if (cards.some(c => c.uid.toLowerCase() === formUid.trim().toLowerCase())) {
      alert('Card UID already exists in database.');
      return;
    }

    const payload: RFIDCard = {
      uid: formUid.trim().toUpperCase(),
      status: formStatus,
      expiryDate: formExpiry,
      assignedUserId: null,
      assignmentHistory: []
    };

    addCard(payload);
    // Trigger sync
    fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    setShowAddModal(false);
  };

  // Delete Card
  const handleDeleteCard = (uid: string) => {
    if (!canModify) return;
    if (confirm(`Are you sure you want to delete card ${uid}?`)) {
      deleteCard(uid);
      fetch(`/api/cards?uid=${uid}`, { method: 'DELETE' }); // sync to api
    }
  };

  // Change Card Status (Mark lost, deactivate)
  const changeCardStatus = (card: RFIDCard, newStatus: RFIDCard['status']) => {
    if (!canModify) return;
    
    const updated = {
      ...card,
      status: newStatus,
      // If deactivating/blocking, unbind user
      assignedUserId: (newStatus === 'inactive' || newStatus === 'lost') ? null : card.assignedUserId
    };

    // If card was binded and status is lost/inactive, unbind user profile as well
    if (card.assignedUserId && (newStatus === 'inactive' || newStatus === 'lost')) {
      const user = users.find(u => u.id === card.assignedUserId);
      if (user) {
        const updatedUser = { ...user, rfidUid: '', lastUpdated: new Date().toISOString() };
        updateUser(updatedUser);
        fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatedUser)
        });
      }
      // Record revocation in history
      if (updated.assignmentHistory.length > 0 && !updated.assignmentHistory[0].revokedAt) {
        updated.assignmentHistory[0].revokedAt = new Date().toISOString();
      }
    }

    updateCard(updated);
    fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated)
    });
  };

  // Open Replace wizard
  const openReplaceWizard = (oldCard: RFIDCard) => {
    if (!canModify) return;
    setReplaceOldCardUid(oldCard.uid);
    setReplaceNewCardUid(unassignedCards[0]?.uid || '');
    setReplaceReason('lost');
    setShowReplaceModal(true);
  };

  // Submit Card Replacement
  const handleReplaceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replaceOldCardUid || !replaceNewCardUid) return;

    const oldCard = cards.find(c => c.uid === replaceOldCardUid);
    const newCard = cards.find(c => c.uid === replaceNewCardUid);
    
    if (!oldCard || !newCard) return;

    const userId = oldCard.assignedUserId;
    if (!userId) {
      alert('Card is not assigned to any user, cannot replace.');
      return;
    }

    const user = users.find(u => u.id === userId);
    if (!user) return;

    // 1. Update Old Card Status (Lost/Deactivated)
    const updatedOldCard: RFIDCard = {
      ...oldCard,
      status: replaceReason === 'lost' ? 'lost' : 'inactive',
      assignedUserId: null,
      assignmentHistory: oldCard.assignmentHistory.map((h, i) => 
        i === 0 ? { ...h, revokedAt: new Date().toISOString() } : h
      )
    };

    // 2. Update New Card binding
    const updatedNewCard: RFIDCard = {
      ...newCard,
      status: 'active',
      assignedUserId: user.id,
      assignmentHistory: [
        {
          userId: user.id,
          userName: user.name,
          assignedAt: new Date().toISOString()
        },
        ...newCard.assignmentHistory
      ]
    };

    // 3. Update User binding
    const updatedUser = {
      ...user,
      rfidUid: newCard.uid,
      lastUpdated: new Date().toISOString()
    };

    // Save changes
    updateCard(updatedOldCard);
    updateCard(updatedNewCard);
    updateUser(updatedUser);

    // Sync to API
    fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedOldCard)
    });
    fetch('/api/cards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedNewCard)
    });
    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedUser)
    });

    alert(`Successfully replaced card. ${user.name} is now binded to card UID ${newCard.uid}`);
    setShowReplaceModal(false);
  };

  // Inspect Card History
  const inspectCardHistory = (card: RFIDCard) => {
    setSelectedCard(card);
    setShowHistoryModal(true);
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">RFID Card Management</h1>
          <p className="text-xs text-slate-400">Register access credentials, assign temporary visitor passes, and trace allocation logs.</p>
        </div>

        {canModify && (
          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs text-white transition cursor-pointer font-semibold shadow-md shadow-blue-500/10"
          >
            <Plus className="w-4 h-4" />
            <span>Register Card</span>
          </button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5 shadow-md">
        
        {/* Search */}
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by card UID, assigned employee ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl glass-input placeholder-slate-500 font-medium"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="w-full bg-[#0E0E16]/80 border border-[#2B2B3E] rounded-xl text-xs px-2.5 py-2 text-slate-300 focus:outline-none focus:border-blue-500 font-semibold"
        >
          <option value="all">All Cards</option>
          <option value="active">Active Assigned</option>
          <option value="inactive">Inactive Stock</option>
          <option value="lost">Blocked / Lost</option>
          <option value="visitor">Visitor Badges</option>
        </select>
      </div>

      {/* Cards Table */}
      <div className="glass-panel rounded-2xl overflow-hidden shadow-lg border border-[#252538]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#252538] bg-white/2 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Card UID</th>
                <th className="py-3 px-4">Credential Status</th>
                <th className="py-3 px-4">Bound User</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Expiry Date</th>
                <th className="py-3 px-4">Allocation History</th>
                {canModify && <th className="py-3 px-4 text-center">Security Controls</th>}
              </tr>
            </thead>
            <tbody className="text-xs text-slate-300 divide-y divide-[#1D1D2C]">
              {filteredCards.length === 0 ? (
                <tr>
                  <td colSpan={canModify ? 7 : 6} className="py-16 text-center text-slate-500">
                    <p className="font-semibold text-slate-400">No RFID cards registered</p>
                    <p className="text-[10px]">Click Register Card at the top to add physical hardware UIDs.</p>
                  </td>
                </tr>
              ) : (
                filteredCards.map((card) => {
                  const assignedUser = card.assignedUserId ? userMap[card.assignedUserId] : null;
                  const isExpired = new Date(card.expiryDate) < new Date();
                  return (
                    <tr key={card.uid} className="hover:bg-white/2 transition-all">
                      {/* Card UID */}
                      <td className="py-3.5 px-4 font-mono flex items-center gap-2 text-white">
                        <CreditCard className="w-4 h-4 text-blue-400" />
                        <span>{card.uid}</span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] font-bold border ${
                          card.status === 'active' 
                            ? 'bg-emerald-500/10 border-emerald-500/15 text-emerald-400' 
                            : (card.status === 'lost' 
                              ? 'bg-rose-500/10 border-rose-500/15 text-rose-400' 
                              : (card.status === 'visitor' 
                                ? 'bg-cyan-500/10 border-cyan-500/15 text-cyan-400' 
                                : 'bg-slate-800 border-slate-700 text-slate-400'))
                        }`}>
                          {card.status.toUpperCase()}
                        </span>
                      </td>

                      {/* Assigned User */}
                      <td className="py-3.5 px-4 font-semibold">
                        {assignedUser ? (
                          <div className="leading-tight">
                            <p className="text-white">{assignedUser.name}</p>
                            <span className="text-[10px] text-slate-500 font-mono">({assignedUser.id})</span>
                          </div>
                        ) : (
                          <span className="text-slate-500 italic">Unassigned Card</span>
                        )}
                      </td>

                      {/* Department */}
                      <td className="py-3.5 px-4 text-slate-300">
                        {assignedUser ? assignedUser.department : <span className="text-slate-500 font-medium">Stock / Guest Pool</span>}
                      </td>

                      {/* Expiry Date */}
                      <td className="py-3.5 px-4 font-mono text-[10px]">
                        <span className={isExpired ? 'text-rose-400 font-semibold' : 'text-slate-400'}>
                          {card.expiryDate}
                        </span>
                      </td>

                      {/* History check button */}
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => inspectCardHistory(card)}
                          className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-white transition cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-blue-400" />
                          <span>Audit history ({card.assignmentHistory.length})</span>
                        </button>
                      </td>

                      {/* Action buttons */}
                      {canModify && (
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-center gap-2">
                            {/* Replace Card */}
                            {card.assignedUserId && (
                              <button
                                onClick={() => openReplaceWizard(card)}
                                className="p-1 rounded bg-slate-850 hover:bg-slate-800 text-blue-400 hover:text-blue-300 border border-slate-850 hover:border-slate-800 transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold px-2"
                                title="Replace card for user"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Replace</span>
                              </button>
                            )}

                            {/* Block / Lost */}
                            {card.status !== 'lost' && card.status !== 'inactive' && (
                              <button
                                onClick={() => changeCardStatus(card, 'lost')}
                                className="p-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/10 transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold px-2"
                                title="Mark as Lost/Stolen"
                              >
                                <ShieldAlert className="w-3 h-3" />
                                <span>Block</span>
                              </button>
                            )}

                            {/* Deactivate */}
                            {card.status === 'active' && (
                              <button
                                onClick={() => changeCardStatus(card, 'inactive')}
                                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold px-2"
                                title="Deactivate card"
                              >
                                <X className="w-3 h-3" />
                                <span>Deactivate</span>
                              </button>
                            )}

                            {/* Activate Stock */}
                            {card.status === 'inactive' && (
                              <button
                                onClick={() => changeCardStatus(card, 'active')}
                                className="p-1.5 rounded bg-emerald-500/15 text-emerald-400 transition cursor-pointer flex items-center gap-1 text-[10px] font-semibold"
                                title="Set back to Active"
                              >
                                <Check className="w-3 h-3" />
                              </button>
                            )}

                            {/* Delete Stock */}
                            {!card.assignedUserId && (
                              <button
                                onClick={() => handleDeleteCard(card.uid)}
                                className="p-1.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/10 transition cursor-pointer"
                                title="Delete Card"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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

      {/* Add Card Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-400" />
                <span>Register Access Card</span>
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCardSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">RFID UID (HEX)</label>
                <input
                  type="text"
                  placeholder="e.g. DE:AD:BE:EF"
                  value={formUid}
                  onChange={(e) => setFormUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Card Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none"
                  >
                    <option value="inactive">Inactive Stock</option>
                    <option value="visitor">Visitor Card</option>
                    <option value="temporary">Temporary Card</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Expiry Date</label>
                  <input
                    type="date"
                    value={formExpiry}
                    onChange={(e) => setFormExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#222235] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Register Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Replace Card Modal */}
      {showReplaceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-blue-400" />
                <span>Replace RFID Card</span>
              </h3>
              <button onClick={() => setShowReplaceModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReplaceSubmit} className="space-y-4 text-xs">
              
              <div className="p-3 rounded-xl border border-rose-500/10 bg-rose-500/5 text-[10px] text-rose-300 flex gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
                <p>Warning: Replacing this card will immediately flag card {replaceOldCardUid} as blocked/stolen, preventing any future scans, and unbinding the user.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Replacing Card (Old)</label>
                <input
                  type="text"
                  value={replaceOldCardUid}
                  disabled
                  className="w-full px-3 py-2 rounded-xl glass-input font-mono disabled:opacity-50"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Select New Card (Unassigned)</label>
                <select
                  value={replaceNewCardUid}
                  onChange={(e) => setReplaceNewCardUid(e.target.value)}
                  className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none font-mono"
                  required
                >
                  <option value="">-- Choose Card --</option>
                  {unassignedCards.map(c => (
                    <option key={c.uid} value={c.uid}>{c.uid} ({c.status})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Reason for Replacement</label>
                <select
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value as any)}
                  className="w-full bg-[#161625] border border-[#2B2B3E] rounded-xl px-2.5 py-2 text-slate-300 focus:outline-none"
                >
                  <option value="lost">Lost / Stolen</option>
                  <option value="damaged">Damaged Hardware</option>
                  <option value="upgrade">Administrative Upgrade</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#222235] pt-4">
                <button
                  type="button"
                  onClick={() => setShowReplaceModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Execute Replace
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Inspector Modal */}
      {showHistoryModal && selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#2B2B3E] bg-[#0C0C14] shadow-2xl p-6 space-y-4">
            <div className="flex justify-between items-center border-b border-[#222235] pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <History className="w-4 h-4 text-blue-400" />
                <span>Allocation Audit: Card {selectedCard.uid}</span>
              </h3>
              <button onClick={() => setShowHistoryModal(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs max-h-60 overflow-y-auto scrollbar-thin pr-1">
              {selectedCard.assignmentHistory.length === 0 ? (
                <p className="text-slate-500 italic text-center py-8">This card has no previous assignments.</p>
              ) : (
                selectedCard.assignmentHistory.map((hist, index) => (
                  <div key={index} className="p-3 rounded-xl border border-slate-800/80 bg-slate-900/20 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-white">{hist.userName}</span>
                      <span className="text-[10px] text-slate-500 font-mono">ID: {hist.userId}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 space-y-0.5">
                      <p>Issued: <span className="text-slate-300 font-mono">{new Date(hist.assignedAt).toLocaleString()}</span></p>
                      <p>Returned: <span className="font-mono">{
                        hist.revokedAt 
                          ? <span className="text-rose-400">{new Date(hist.revokedAt).toLocaleString()}</span> 
                          : <span className="text-emerald-400 font-semibold">Active Assignment</span>
                      }</span></p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end border-t border-[#222235] pt-3.5">
              <button
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-1.5 rounded-xl border border-[#27273C] bg-white/3 hover:bg-white/5 font-semibold text-slate-300 cursor-pointer"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
