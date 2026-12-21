import React, { useState } from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { RescueTeam, SOSRequest } from '../../types/crisis';
import { X, Navigation, Check, Radio, Shield, Users } from 'lucide-react';

interface AssignTeamModalProps {
  request: SOSRequest | null;
  isOpen: boolean;
  onClose: () => void;
}

export const AssignTeamModal: React.FC<AssignTeamModalProps> = ({
  request,
  isOpen,
  onClose
}) => {
  const { rescueTeams, assignRescueTeamToSOS } = useCrisisStore();
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);
  const [dispatchError, setDispatchError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  const handleConfirmAssignment = async () => {
    if (!selectedTeamId) return;
    setIsDispatching(true);
    setDispatchError(null);
    const result = await assignRescueTeamToSOS(request.id, selectedTeamId);
    setIsDispatching(false);
    if (!result.ok) {
      setDispatchError(result.error || 'Could not dispatch this team.');
      return;
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-lg bg-[#0B1F3A] border-2 border-[#1E3A5F] rounded-2xl p-6 text-white shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-[#1E3A5F]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00A6A6] animate-pulse" />
              <h3 className="font-bold text-base text-white">
                SEND RESCUE SQUAD TO {request.id}
              </h3>
            </div>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Location: {request.location.address} ({request.emergencyType} • {request.peopleAffected} trapped)
            </p>
          </div>

          <button onClick={onClose} className="text-[#94A3B8] hover:text-white p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rescue Teams Selector */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          <label className="text-xs font-bold text-[#CBD5E1] uppercase tracking-wider block">
            Choose Rescue Squad:
          </label>

          {rescueTeams.map(team => {
            const isSelected = selectedTeamId === team.id;

            return (
              <div
                key={team.id}
                onClick={() => setSelectedTeamId(team.id)}
                className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                  isSelected
                    ? 'bg-[#1565C0]/40 border-[#00A6A6] shadow-md ring-1 ring-[#00A6A6]'
                    : 'bg-[#071322] border-[#1E3A5F] hover:border-[#64748B]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{team.name}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                      team.status === 'AVAILABLE' ? 'bg-emerald-950 text-emerald-300 border border-emerald-700' :
                      team.status === 'ON SCENE' ? 'bg-blue-950 text-blue-300 border border-blue-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
                    }`}>
                      {team.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-[#94A3B8] flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#00A6A6]" /> {team.personnelCount} operators
                    </span>
                    <span className="flex items-center gap-1">
                      <Radio className="w-3 h-3 text-[#00A6A6]" /> {team.contactFreq}
                    </span>
                  </div>

                  <div className="text-[10px] text-[#64748B] font-mono">
                    Equip: {team.equipment.join(' • ')}
                  </div>
                </div>

                <div className="shrink-0 pl-3">
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    isSelected ? 'bg-[#00A6A6] border-[#00A6A6] text-[#071322]' : 'border-slate-600'
                  }`}>
                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {dispatchError && (
          <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-500 text-xs text-red-100">
            {dispatchError}
          </div>
        )}

        {/* Actions */}
        <div className="pt-3 border-t border-[#1E3A5F] flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
          >
            Cancel
          </button>
          <button
            onClick={() => void handleConfirmAssignment()}
            disabled={!selectedTeamId || isDispatching}
            className="px-5 py-2 bg-[#D32F2F] hover:bg-[#B71C1C] text-white text-xs font-bold rounded-xl transition-all shadow-md disabled:opacity-40 cursor-pointer"
          >
            {isDispatching ? 'DISPATCHING...' : 'CONFIRM & DISPATCH'}
          </button>
        </div>
      </div>
    </div>
  );
};
