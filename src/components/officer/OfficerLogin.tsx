import React from 'react';
import { useCrisisStore } from '../../data/crisisStore';
import { ShieldAlert, AlertCircle, Lock, ArrowRight, Loader2 } from 'lucide-react';

export const OfficerLogin: React.FC = () => {
  const { officerAuth, loginOfficerWithGoogle, logoutOfficer, setRole } = useCrisisStore();

  const handleGoogleSignIn = async () => {
    await loginOfficerWithGoogle();
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#0B1F3A] border-2 border-[#1E3A5F] rounded-3xl p-6 sm:p-8 shadow-2xl text-white space-y-6 relative overflow-hidden">
        {/* Background glow lines */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#00A6A6]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-[#D32F2F]/20 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header Badge */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1565C0] to-[#00A6A6] p-0.5 mx-auto shadow-lg">
            <div className="w-full h-full bg-[#071322] rounded-[14px] flex items-center justify-center text-[#00A6A6]">
              <ShieldAlert className="w-7 h-7 text-[#00A6A6]" />
            </div>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              RESQAI
            </h2>
            <p className="text-xs font-mono text-[#00E5E5] tracking-widest uppercase mt-0.5">
              EMERGENCY OPERATIONS ACCESS
            </p>
          </div>
          <p className="text-xs text-[#94A3B8]">
            Authorized incident commanders, dispatchers, and rescue officers only.
          </p>
        </div>

        {/* Access Policy Notice */}
        <div className="p-3.5 rounded-xl bg-[#071322] border border-[#1E3A5F] text-xs space-y-1.5">
          <div className="flex items-center gap-1.5 text-[#00E5E5] font-bold">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Role-Protected Command Center</span>
          </div>
          <p className="text-[#CBD5E1] leading-relaxed pl-5">
            Sign in with your verified Google account to claim emergency requests, verify AI triage reports, and dispatch rescue squads.
          </p>
        </div>

        {officerAuth.authError && (
          <div className="p-3 rounded-xl bg-red-950/70 border border-red-500 text-xs text-red-100 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="leading-relaxed">{officerAuth.authError}</p>
              {officerAuth.email && (
                <button
                  type="button"
                  onClick={() => void logoutOfficer()}
                  className="text-[11px] font-bold text-red-200 underline hover:text-white cursor-pointer"
                >
                  Sign out ({officerAuth.email})
                </button>
              )}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => void handleGoogleSignIn()}
            disabled={officerAuth.isLoading}
            className="w-full py-3 px-4 bg-white hover:bg-slate-100 text-[#0B1F3A] font-black text-xs sm:text-sm uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            {officerAuth.isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#1565C0]" />
                <span>VERIFYING ACCESS...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                <span>Sign in with Google</span>
                <ArrowRight className="w-4 h-4 text-[#1565C0]" />
              </>
            )}
          </button>
        </div>

        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => setRole('citizen')}
            className="text-xs text-[#94A3B8] hover:text-[#00E5E5] transition-colors cursor-pointer"
          >
            ← Return to Citizen Interface
          </button>
        </div>
      </div>
    </div>
  );
};
