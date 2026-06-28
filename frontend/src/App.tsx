/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useAuth, AuthProvider } from './context/AuthContext';
import LoginPage from './components/LoginPage';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import HODDashboard from './components/HODDashboard';
import PrincipalDashboard from './components/PrincipalDashboard';
import AdminDashboard from './components/AdminDashboard';
import { 
  UserCheck, 
  ShieldCheck, 
  History, 
  Sliders, 
  Menu,
  X,
  Sparkles
} from 'lucide-react';

function AppContent() {
  const { user, logout } = useAuth();
  
  // --- COMPONENT NAVIGATION / LAYOUT STATE ---
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeHODView, setActiveHODView] = useState<'TEACHER' | 'HOD'>('TEACHER');

  if (!user) {
    return <LoginPage />;
  }

  const activeRole = user.role;
  const isHOD = activeRole === 'TEACHER' && (user as any).is_hod === true; // Note: Teacher API will need to populate this or we fetch teacher profile

  return (
    <div className="min-h-screen bg-natural-bg flex flex-col text-natural-text antialiased">
      
      {/* NAVBAR MOBILE HEADER */}
      <header className="bg-natural-forest text-white p-4 flex items-center justify-between lg:hidden border-b border-natural-sand/20 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-natural-sage rounded flex items-center justify-center font-serif font-bold text-natural-dark text-sm italic">N</div>
          <span className="font-bold text-sm tracking-widest font-mono text-natural-clay/90">NITK PORTAL</span>
        </div>

        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1 hover:bg-natural-dark/40 rounded transition text-natural-clay"
        >
          {sidebarOpen ? <X className="h-5.5 w-5.5" /> : <Menu className="h-5.5 w-5.5" />}
        </button>
      </header>

      <div className="flex flex-1 relative">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className={`fixed inset-y-0 left-0 bg-natural-forest text-natural-clay/80 w-64 p-5 z-40 transform transition-transform duration-200 ease-in-out border-r border-[#2D362D] flex flex-col justify-between shadow-2xl lg:translate-x-0 lg:static lg:h-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <div className="space-y-6">
            
            {/* Institution Brand logo */}
            <div className="hidden lg:flex items-center gap-3 pb-4 border-b border-white/10 select-none">
              <div className="w-8 h-8 bg-natural-sage rounded-lg flex items-center justify-center font-serif font-bold text-lg italic text-natural-dark">
                N
              </div>
              <div>
                <h1 className="font-bold text-white text-sm tracking-wide font-mono">NITK SURATHKAL</h1>
                <p className="text-[10px] text-natural-sage font-semibold tracking-widest uppercase">Presence Core</p>
              </div>
            </div>

            {/* USER INFO */}
            <div className="bg-[#2D362D] p-3.5 rounded-xl border border-white/5 leading-normal">
              <div className="flex items-center gap-1.5 text-natural-sage font-bold text-[10px] tracking-widest uppercase mb-2">
                <Sparkles className="h-3 w-3 text-natural-sage" />
                Logged In As:
              </div>

              <div className="text-white text-sm font-medium mb-1">
                {user.name}
              </div>

              <div className="text-[10px] text-natural-cream/60 mt-2 italic font-mono pl-0.5 flex justify-between items-center">
                <span>Role: <span className="text-white/80 font-semibold">{activeRole}</span></span>
                <button 
                  onClick={logout}
                  className="text-red-400 hover:text-red-300 font-sans not-italic text-xs"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Nav context links indicator depending of role */}
            <div className="space-y-2">
              <div className="text-[10px] font-bold text-natural-sage/70 uppercase tracking-widest pl-2">Navigation Scope</div>
              
              {/* STUDENT SIDE MENU */}
              {activeRole === 'STUDENT' && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 text-xs font-semibold bg-natural-sage/20 border-r-4 border-natural-sage text-white p-2.5 rounded-l-lg">
                    <UserCheck className="h-4 w-4 text-natural-sage" />
                    <span>My Sheets & Calendar</span>
                  </div>
                </div>
              )}

              {/* TEACHER/HOD SIDE MENU */}
              {activeRole === 'TEACHER' && (
                <div className="space-y-1.5">
                  {isHOD && (
                    <div className="flex bg-[#2D362D] p-1 rounded-lg border border-white/5 mb-2">
                      <button
                        onClick={() => setActiveHODView('TEACHER')}
                        className={`text-[10px] uppercase font-bold flex-1 py-1 rounded transition ${
                          activeHODView === 'TEACHER' ? 'bg-natural-forest text-natural-sage' : 'text-white/40 hover:text-white/60'
                        }`}
                      >
                        Teacher
                      </button>
                      <button
                        onClick={() => setActiveHODView('HOD')}
                        className={`text-[10px] uppercase font-bold flex-1 py-1 rounded transition ${
                          activeHODView === 'HOD' ? 'bg-natural-forest text-natural-sage' : 'text-white/40 hover:text-white/60'
                        }`}
                      >
                        HOD Dept
                      </button>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2.5 text-xs font-semibold bg-natural-sage/20 border-r-4 border-natural-sage text-white p-2.5 rounded-l-lg">
                    <History className="h-4 w-4 text-natural-sage" />
                    <span>
                      {activeHODView === 'HOD' ? 'Department Head Scope' : 'Faculty Instructor Scope'}
                    </span>
                  </div>
                </div>
              )}

              {/* PRINCIPAL SIDE MENU */}
              {activeRole === 'PRINCIPAL' && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 text-xs font-semibold bg-natural-sage/20 border-r-4 border-natural-sage text-white p-2.5 rounded-l-lg">
                    <ShieldCheck className="h-4 w-4 text-natural-sage" />
                    <span>College-Wide Auditing</span>
                  </div>
                </div>
              )}

              {/* ADMIN SIDE MENU */}
              {activeRole === 'ADMIN' && (
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 text-xs font-semibold bg-natural-sage/20 border-r-4 border-natural-sage text-white p-2.5 rounded-l-lg">
                    <Sliders className="h-4 w-4 text-natural-sage" />
                    <span>Structure & Accounts</span>
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* Footer of sidebar */}
          <div className="pt-4 border-t border-white/10 text-[10px] text-white/40 font-mono flex items-center justify-between leading-none">
            <span>NITK Presence</span>
            <span className="text-natural-sage">● Active Instance</span>
          </div>
        </aside>

        {/* MAIN CORRIDOR VIEW CONTAINER */}
        <main className="flex-1 p-6 md:p-10 lg:p-12 overflow-y-auto max-w-7xl mx-auto w-full leading-relaxed">
          
          <div className="animate-fade-in space-y-8 md:space-y-10">
            
            {activeRole === 'PRINCIPAL' && (
              // @ts-ignore: Dashboard will be refactored in Phase 2
              <PrincipalDashboard />
            )}
            {activeRole === 'ADMIN' && (
              // @ts-ignore: Dashboard will be refactored in Phase 5
              <AdminDashboard />
            )}
            {activeRole === 'STUDENT' && <StudentDashboard />}
            {activeRole === 'TEACHER' && (
              <>
                {isHOD && activeHODView === 'HOD' ? (
                  <HODDashboard currentTeacherUser={user!} />
                ) : (
                  <TeacherDashboard currentTeacherUser={user!} />
                )}
              </>
            )}

          </div>

        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
