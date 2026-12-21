import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HandHeart,
  Package,
  RefreshCw,
  Users,
  Wrench,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import type {
  DonationRecord,
  RecoveryTask,
  ReliefAllocation,
  RiskLevel,
  VolunteerRecord,
} from '../../types/crisis';

interface CommunityOpsViewProps {
  isOfficer: boolean;
}

export const CommunityOpsView: React.FC<CommunityOpsViewProps> = ({ isOfficer }) => {
  const [relief, setRelief] = useState<ReliefAllocation[]>([]);
  const [volunteers, setVolunteers] = useState<VolunteerRecord[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [recovery, setRecovery] = useState<RecoveryTask[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Public forms (Volunteer & Donor)
  const [volForm, setVolForm] = useState({ name: '', phone: '', district: 'Pune', skills: '' });
  const [donForm, setDonForm] = useState({
    donorName: '',
    contact: '',
    category: 'Food' as DonationRecord['category'],
    itemDescription: '',
    quantity: 25,
    unit: 'packs',
    district: 'Mumbai',
  });

  // Officer forms (Relief & Recovery)
  const [relForm, setRelForm] = useState({
    itemName: '',
    category: 'Water' as ReliefAllocation['category'],
    quantity: 100,
    unit: 'kits',
    destinationZone: '',
    priority: 'HIGH' as RiskLevel,
  });
  const [recForm, setRecForm] = useState({
    title: '',
    category: 'Power' as RecoveryTask['category'],
    district: 'Chiplun',
    agency: 'Municipal Response Unit',
    progressPct: 10,
  });

  const flash = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadOperations = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/operations');
      if (res.ok) {
        const data = await res.json();
        setRelief(Array.isArray(data.reliefAllocations) ? data.reliefAllocations : []);
        setVolunteers(Array.isArray(data.volunteers) ? data.volunteers : []);
        setDonations(Array.isArray(data.donations) ? data.donations : []);
        setRecovery(Array.isArray(data.recoveryTasks) ? data.recoveryTasks : []);
      }
    } catch {
      flash('err', 'Unable to load relief and recovery records right now.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOperations();
  }, []);

  const handleVolunteerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/volunteers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(volForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('err', data.error || 'Could not register volunteer.');
        return;
      }
      setVolunteers((prev) => [data.volunteer, ...prev]);
      setVolForm({ name: '', phone: '', district: 'Pune', skills: '' });
      flash('ok', 'Thank you! Your volunteer registration is saved.');
    } catch {
      flash('err', 'Network error saving volunteer registration.');
    }
  };

  const handleDonationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(donForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('err', data.error || 'Could not save donation pledge.');
        return;
      }
      setDonations((prev) => [data.donation, ...prev]);
      setDonForm({ ...donForm, donorName: '', contact: '', itemDescription: '', quantity: 25 });
      flash('ok', 'Donation pledge logged for officer matching.');
    } catch {
      flash('err', 'Network error saving donation pledge.');
    }
  };

  const handleAddRelief = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/relief', {
        method: 'POST',
        body: JSON.stringify(relForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('err', data.error || 'Could not allocate relief supplies.');
        return;
      }
      setRelief((prev) => [data.relief, ...prev]);
      setRelForm({ ...relForm, itemName: '', destinationZone: '', quantity: 100 });
      flash('ok', 'Relief allocation added.');
    } catch {
      flash('err', 'Officer sign-in required to allocate relief.');
    }
  };

  const handleReliefStatus = async (id: string, status: ReliefAllocation['status']) => {
    try {
      const res = await authFetch(`/api/relief/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.relief) {
        setRelief((prev) => prev.map((r) => (r.id === id ? data.relief : r)));
      }
    } catch {
      flash('err', 'Unable to update relief status.');
    }
  };

  const handleVolunteerPatch = async (id: string, availability: VolunteerRecord['availability'], assignedTask?: string) => {
    try {
      const res = await authFetch(`/api/volunteers/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ availability, assignedTask }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.volunteer) {
        setVolunteers((prev) => prev.map((v) => (v.id === id ? data.volunteer : v)));
      }
    } catch {
      flash('err', 'Unable to update volunteer assignment.');
    }
  };

  const handleDonationPatch = async (id: string, status: DonationRecord['status'], matchedToZone?: string) => {
    try {
      const res = await authFetch(`/api/donations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, matchedToZone }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.donation) {
        setDonations((prev) => prev.map((d) => (d.id === id ? data.donation : d)));
      }
    } catch {
      flash('err', 'Unable to update donation match.');
    }
  };

  const handleAddRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await authFetch('/api/recovery', {
        method: 'POST',
        body: JSON.stringify(recForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        flash('err', data.error || 'Could not create recovery task.');
        return;
      }
      setRecovery((prev) => [data.task, ...prev]);
      setRecForm({ ...recForm, title: '', progressPct: 10 });
      flash('ok', 'Recovery task added.');
    } catch {
      flash('err', 'Officer sign-in required to add recovery tasks.');
    }
  };

  const handleRecoveryProgress = async (id: string, progressPct: number) => {
    try {
      const res = await authFetch(`/api/recovery/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ progressPct }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.task) {
        setRecovery((prev) => prev.map((t) => (t.id === id ? data.task : t)));
      }
    } catch {
      flash('err', 'Unable to update recovery progress.');
    }
  };

  const avgRecovery = recovery.length
    ? Math.round(recovery.reduce((sum, t) => sum + t.progressPct, 0) / recovery.length)
    : 0;

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[#172033] tracking-tight">
            {isOfficer ? 'RELIEF, VOLUNTEERS & RECOVERY DESK' : 'RELIEF, VOLUNTEER & RECOVERY HUB'}
          </h2>
          <p className="text-xs sm:text-sm text-[#667085] mt-0.5">
            Track emergency supplies, register to volunteer, pledge donations, and follow district restoration.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOperations()}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#172033] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#1565C0] ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase">Relief Shipments</div>
          <div className="text-2xl font-black text-[#1565C0] mt-1">{relief.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase">Volunteers</div>
          <div className="text-2xl font-black text-[#00A6A6] mt-1">{volunteers.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase">Donor Pledges</div>
          <div className="text-2xl font-black text-[#2E7D32] mt-1">{donations.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="text-[11px] font-bold text-[#667085] uppercase">Avg. Recovery</div>
          <div className="text-2xl font-black text-[#172033] mt-1">{avgRecovery}%</div>
        </div>
      </div>

      {/* 1. Relief Allocation */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Package className="w-5 h-5 text-[#1565C0]" />
          <h3 className="font-extrabold text-[#172033] text-base">1. RELIEF ALLOCATION</h3>
        </div>

        {isOfficer && (
          <form onSubmit={(e) => void handleAddRelief(e)} className="grid grid-cols-1 sm:grid-cols-6 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <input
              required
              placeholder="Supply item name"
              value={relForm.itemName}
              onChange={(e) => setRelForm({ ...relForm, itemName: e.target.value })}
              className="sm:col-span-2 p-2 rounded-lg border border-slate-300 bg-white"
            />
            <select
              value={relForm.category}
              onChange={(e) => setRelForm({ ...relForm, category: e.target.value as ReliefAllocation['category'] })}
              className="p-2 rounded-lg border border-slate-300 bg-white"
            >
              {['Water', 'Food', 'Medical', 'Shelter Kit', 'Clothing'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              required
              type="number"
              min={1}
              value={relForm.quantity}
              onChange={(e) => setRelForm({ ...relForm, quantity: Number(e.target.value) })}
              className="p-2 rounded-lg border border-slate-300 bg-white"
            />
            <input
              required
              placeholder="Destination zone/shelter"
              value={relForm.destinationZone}
              onChange={(e) => setRelForm({ ...relForm, destinationZone: e.target.value })}
              className="p-2 rounded-lg border border-slate-300 bg-white"
            />
            <button type="submit" className="px-3 py-2 bg-[#1565C0] hover:bg-[#0D47A1] text-white font-bold rounded-lg cursor-pointer">
              Allocate
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {relief.map((item) => (
            <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-[#1565C0]">{item.id}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                  item.status === 'DELIVERED' ? 'bg-emerald-100 text-[#2E7D32]' :
                  item.status === 'DISPATCHED' ? 'bg-blue-100 text-[#1565C0]' : 'bg-amber-100 text-amber-900'
                }`}>
                  {item.status}
                </span>
              </div>
              <div className="font-bold text-sm text-[#172033]">{item.itemName}</div>
              <div className="text-[#667085]">
                <strong>{item.quantity} {item.unit}</strong> ({item.category}) → {item.destinationZone}
              </div>
              {isOfficer && (
                <div className="pt-1 flex gap-1.5">
                  {(['PLANNED', 'DISPATCHED', 'DELIVERED'] as ReliefAllocation['status'][]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleReliefStatus(item.id, st)}
                      className={`flex-1 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                        item.status === st ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. Volunteer & Donor Matching */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Volunteers */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Users className="w-5 h-5 text-[#00A6A6]" />
            <h3 className="font-extrabold text-[#172033] text-base">2. VOLUNTEER MATCHING</h3>
          </div>

          <form onSubmit={(e) => void handleVolunteerSubmit(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <input required placeholder="Full name" value={volForm.name} onChange={(e) => setVolForm({ ...volForm, name: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <input required placeholder="Phone number" value={volForm.phone} onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <input required placeholder="District (e.g. Pune)" value={volForm.district} onChange={(e) => setVolForm({ ...volForm, district: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <input required placeholder="Skills (e.g. First Aid, Boat)" value={volForm.skills} onChange={(e) => setVolForm({ ...volForm, skills: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <button type="submit" className="sm:col-span-2 py-2 bg-[#00A6A6] hover:bg-[#008F8F] text-[#071322] font-black rounded-lg cursor-pointer">
              Register as Volunteer
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {volunteers.map((v) => (
              <div key={v.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#172033]">{v.name} ({v.district})</strong>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    v.availability === 'AVAILABLE' ? 'bg-emerald-100 text-[#2E7D32]' :
                    v.availability === 'ASSIGNED' ? 'bg-blue-100 text-[#1565C0]' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {v.availability}
                  </span>
                </div>
                <div className="text-[#667085]">Skills: {v.skills} • {v.phone}</div>
                {v.assignedTask && <div className="text-[#1565C0] font-semibold">Task: {v.assignedTask}</div>}
                {isOfficer && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleVolunteerPatch(v.id, 'ASSIGNED', `${v.district} Relief Shelter Support`)}
                      className="px-2 py-1 rounded bg-[#1565C0] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Match to {v.district} Shelter
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleVolunteerPatch(v.id, 'AVAILABLE', '')}
                      className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 text-[10px] font-bold cursor-pointer"
                    >
                      Mark Available
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Donors */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <HandHeart className="w-5 h-5 text-[#2E7D32]" />
            <h3 className="font-extrabold text-[#172033] text-base">3. DONOR MATCHING</h3>
          </div>

          <form onSubmit={(e) => void handleDonationSubmit(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <input required placeholder="Donor / Org name" value={donForm.donorName} onChange={(e) => setDonForm({ ...donForm, donorName: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <input required placeholder="Contact phone" value={donForm.contact} onChange={(e) => setDonForm({ ...donForm, contact: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <input required placeholder="Item description" value={donForm.itemDescription} onChange={(e) => setDonForm({ ...donForm, itemDescription: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <div className="flex gap-1.5">
              <input required type="number" min={1} value={donForm.quantity} onChange={(e) => setDonForm({ ...donForm, quantity: Number(e.target.value) })} className="w-20 p-2 rounded-lg border border-slate-300 bg-white" />
              <select value={donForm.category} onChange={(e) => setDonForm({ ...donForm, category: e.target.value as DonationRecord['category'] })} className="flex-1 p-2 rounded-lg border border-slate-300 bg-white">
                {['Food', 'Water', 'Medical', 'Clothing', 'Funds'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <input required placeholder="District" value={donForm.district} onChange={(e) => setDonForm({ ...donForm, district: e.target.value })} className="sm:col-span-2 p-2 rounded-lg border border-slate-300 bg-white" />
            <button type="submit" className="sm:col-span-2 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-black rounded-lg cursor-pointer">
              Pledge Relief Supplies
            </button>
          </form>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {donations.map((d) => (
              <div key={d.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#172033]">{d.donorName}</strong>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    d.status === 'DELIVERED' ? 'bg-emerald-100 text-[#2E7D32]' :
                    d.status === 'MATCHED' ? 'bg-blue-100 text-[#1565C0]' : 'bg-amber-100 text-amber-900'
                  }`}>
                    {d.status}
                  </span>
                </div>
                <div className="text-[#667085]">{d.quantity} {d.unit} {d.category}: {d.itemDescription} ({d.district})</div>
                {d.matchedToZone && <div className="text-[#2E7D32] font-semibold">Matched: {d.matchedToZone}</div>}
                {isOfficer && (
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleDonationPatch(d.id, 'MATCHED', `${d.district} Central Relief Camp`)}
                      className="px-2 py-1 rounded bg-[#1565C0] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Match
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDonationPatch(d.id, 'DELIVERED', d.matchedToZone || `${d.district} Central Relief Camp`)}
                      className="px-2 py-1 rounded bg-[#2E7D32] text-white text-[10px] font-bold cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Recovery Tracking */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <Wrench className="w-5 h-5 text-[#0B1F3A]" />
          <h3 className="font-extrabold text-[#172033] text-base">4. RECOVERY & RESTORATION TRACKING</h3>
        </div>

        {isOfficer && (
          <form onSubmit={(e) => void handleAddRecovery(e)} className="grid grid-cols-1 sm:grid-cols-5 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
            <input required placeholder="Recovery task title" value={recForm.title} onChange={(e) => setRecForm({ ...recForm, title: e.target.value })} className="sm:col-span-2 p-2 rounded-lg border border-slate-300 bg-white" />
            <select value={recForm.category} onChange={(e) => setRecForm({ ...recForm, category: e.target.value as RecoveryTask['category'] })} className="p-2 rounded-lg border border-slate-300 bg-white">
              {['Power', 'Roads', 'Water Supply', 'Debris Clearing', 'Shelter Rehab'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input required placeholder="District" value={recForm.district} onChange={(e) => setRecForm({ ...recForm, district: e.target.value })} className="p-2 rounded-lg border border-slate-300 bg-white" />
            <button type="submit" className="px-3 py-2 bg-[#0B1F3A] hover:bg-[#1565C0] text-white font-bold rounded-lg cursor-pointer">
              Add Task
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {recovery.map((task) => (
            <div key={task.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[10px] text-[#667085] uppercase">{task.category} • {task.district}</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black flex items-center gap-0.5 ${
                  task.status === 'COMPLETED' ? 'bg-emerald-100 text-[#2E7D32]' :
                  task.status === 'IN PROGRESS' ? 'bg-blue-100 text-[#1565C0]' : 'bg-slate-200 text-slate-700'
                }`}>
                  {task.status === 'COMPLETED' && <CheckCircle2 className="w-3 h-3" />}
                  {task.status}
                </span>
              </div>
              <div className="font-bold text-sm text-[#172033]">{task.title}</div>
              <div className="text-[#667085]">Agency: {task.agency}</div>
              <div className="space-y-1">
                <div className="flex justify-between font-bold text-[#172033]">
                  <span>Progress</span>
                  <span>{task.progressPct}%</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${task.progressPct >= 100 ? 'bg-[#2E7D32]' : 'bg-[#1565C0]'}`}
                    style={{ width: `${Math.min(100, task.progressPct)}%` }}
                  />
                </div>
              </div>
              {task.notes && <div className="text-[11px] text-[#667085]">{task.notes}</div>}
              {isOfficer && (
                <div className="flex gap-1 pt-1">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => void handleRecoveryProgress(task.id, pct)}
                      className={`flex-1 py-1 rounded text-[10px] font-bold border cursor-pointer ${
                        task.progressPct === pct ? 'bg-[#2E7D32] text-white border-[#2E7D32]' : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
