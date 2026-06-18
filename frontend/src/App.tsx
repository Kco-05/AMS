/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Role, 
  User, 
  Student, 
  Teacher, 
  Department, 
  Section, 
  Subject, 
  DepartmentSubject, 
  SemesterOffering, 
  TeachingAssignment, 
  ClassSession, 
  Attendance, 
  AttendanceAudit 
} from './types';
import {
  mockUsers,
  mockStudents,
  mockTeachers,
  mockDepartments,
  mockSections,
  mockSubjects,
  mockDepartmentSubjects,
  mockSemesterOfferings,
  mockClassSessions,
  mockTeachingAssignments,
  mockAttendance,
  mockAttendanceAudits
} from './mockData';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeacherDashboard';
import HODDashboard from './components/HODDashboard';
import PrincipalDashboard from './components/PrincipalDashboard';
import AdminDashboard from './components/AdminDashboard';
import { 
  GraduationCap, 
  Users, 
  UserCheck, 
  ShieldCheck, 
  BookOpen, 
  Layers, 
  History, 
  Sliders, 
  HelpCircle,
  Menu,
  X,
  Sparkles,
  Info
} from 'lucide-react';

export default function App() {
  // --- IN-MEMORY DATABASE STATES ---
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [students, setStudents] = useState<Student[]>(mockStudents);
  const [teachers, setTeachers] = useState<Teacher[]>(mockTeachers);
  const [departments, setDepartments] = useState<Department[]>(mockDepartments);
  const [sections, setSections] = useState<Section[]>(mockSections);
  const [subjects, setSubjects] = useState<Subject[]>(mockSubjects);
  const [deptSubjects, setDeptSubjects] = useState<DepartmentSubject[]>(mockDepartmentSubjects);
  const [semesterOfferings, setSemesterOfferings] = useState<SemesterOffering[]>(mockSemesterOfferings);
  const [teachingAssignments, setTeachingAssignments] = useState<TeachingAssignment[]>(mockTeachingAssignments);
  const [sessions, setSessions] = useState<ClassSession[]>(mockClassSessions);
  const [attendance, setAttendance] = useState<Attendance[]>(mockAttendance);
  const [audits, setAudits] = useState<AttendanceAudit[]>(mockAttendanceAudits);

  // --- COMPONENT NAVIGATION / LAYOUT STATE ---
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeHODView, setActiveHODView] = useState<'TEACHER' | 'HOD'>('TEACHER'); // Unique flag as HOD role is additive, can toggle of roles!

  // --- PERSISTENT USER PERSONA SELECTED STATE ---
  // Personas representing different actors for testing
  const [personaId, setPersonaId] = useState<string>('p_rahul');

  // Computed active role, user, student, teacher ids based on active persona
  const activePersonaDetails = React.useMemo(() => {
    switch (personaId) {
      case 'p_rahul': // Student Rahul
        return {
          role: 'STUDENT' as Role,
          userId: 'u_rahul',
          studentId: 's_rahul',
          teacherId: null
        };
      case 'p_anjali': // Student Anjali
        return {
          role: 'STUDENT' as Role,
          userId: 'u_anjali',
          studentId: 's_anjali',
          teacherId: null
        };
      case 'p_rajesh': // Faculty Rajesh
        return {
          role: 'TEACHER' as Role,
          userId: 'u_rajesh',
          studentId: null,
          teacherId: 't_rajesh'
        };
      case 'p_anand': // Faculty & HOD CSE Anand
        return {
          role: 'TEACHER' as Role, // has additive HOD
          userId: 'u_anand',
          studentId: null,
          teacherId: 't_anand'
        };
      case 'p_principal': // Principal Shivakumar
        return {
          role: 'PRINCIPAL' as Role,
          userId: 'u_principal',
          studentId: null,
          teacherId: null
        };
      case 'p_admin': // Admin Gagan
        return {
          role: 'ADMIN' as Role,
          userId: 'u_admin',
          studentId: null,
          teacherId: null
        };
      default:
        return {
          role: 'STUDENT' as Role,
          userId: 'u_rahul',
          studentId: 's_rahul',
          teacherId: null
        };
    }
  }, [personaId]);

  const activeRole = activePersonaDetails.role;
  const activeUserId = activePersonaDetails.userId;
  const activeStudentId = activePersonaDetails.studentId;
  const activeTeacherId = activePersonaDetails.teacherId;

  const currentUserObj = React.useMemo(() => {
    return users.find(u => u.id === activeUserId) || users[0];
  }, [users, activeUserId]);

  const currentStudentObj = React.useMemo(() => {
    return students.find(s => s.id === activeStudentId);
  }, [students, activeStudentId]);

  const currentTeacherObj = React.useMemo(() => {
    return teachers.find(t => t.id === activeTeacherId);
  }, [teachers, activeTeacherId]);

  // HOD check for active teacher to allow unified tab toggles list
  const isHOD = React.useMemo(() => {
    if (activeRole !== 'TEACHER' || !currentTeacherObj) return false;
    return currentTeacherObj.is_hod;
  }, [activeRole, currentTeacherObj]);

  // --- STATE MODIFICATION CALLBACKS ---

  // ADMIN: Add department
  const handleAddDepartment = (newDept: Department) => {
    setDepartments(prev => [...prev, newDept]);
  };

  // ADMIN: Delete department
  const handleRemoveDepartment = (deptId: string) => {
    if (window.confirm("Are you sure you want to delete this department? Doing so will log out related section configurations in sandbox.")) {
      setDepartments(prev => prev.filter(d => d.id !== deptId));
    }
  };

  // ADMIN: Add class section
  const handleAddSection = (newSec: Section) => {
    setSections(prev => [...prev, newSec]);
  };

  // ADMIN: Adjust Class section capacity
  const handleEditSectionCapacity = (secId: string, newCap: number) => {
    setSections(prev => prev.map(s => s.id === secId ? { ...s, capacity: newCap } : s));
  };

  // ADMIN: Add subject
  const handleAddSubject = (newSub: Subject, deptId: string, semester: number, isDefault: boolean) => {
    setSubjects(prev => [...prev, newSub]);

    // Create DepartmentSubject mapping
    const dsId = `ds_mapped_${Date.now()}`;
    const newDS: DepartmentSubject = {
      id: dsId,
      department_id: deptId,
      subject_id: newSub.id,
      semester: semester,
      is_default: isDefault,
      created_at: new Date().toISOString().substring(0, 10)
    };
    setDeptSubjects(prev => [...prev, newDS]);

    // Create a generic active SemesterOffering (if it is CORE, otherwise elective requires active toggle by HOD)
    if (isDefault) {
      const offeringId = `so_mapped_${Date.now()}`;
      setSemesterOfferings(prev => [...prev, {
        id: offeringId,
        dept_subject_id: dsId,
        academic_year_id: 'ay_2',
        is_active: true,
        activated_by: 'system',
        created_at: new Date().toISOString().substring(0, 10)
      }]);
    }
  };

  // ADMIN: Create user accounts (Student auto sequential section logic is placed here!)
  const handleAddUser = (newUser: User, extra?: { usn?: string; departmentId?: string; designation?: string; is_hod?: boolean; semester?: number; batchYear?: string }) => {
    setUsers(prev => [...prev, newUser]);

    if (newUser.role === 'STUDENT' && extra?.departmentId) {
      // SEQUENTIAL auto-assignment of student to class sections!
      // 1. Gather all sections of that department and semester
      const deptSecs = sections.filter(s => s.department_id === extra.departmentId && s.semester === (extra.semester || 6));
      
      // Sorted alphabetically or sequential so A comes first
      const sortedSecs = [...deptSecs].sort((a,b) => a.name.localeCompare(b.name));
      
      let targetSectionId = '';

      if (sortedSecs.length > 0) {
        // Find first section where students loaded count < capacity limit
        for (const sec of sortedSecs) {
          const currentCount = students.filter(s => s.section_id === sec.id).length;
          if (currentCount < sec.capacity) {
            targetSectionId = sec.id;
            break;
          }
        }
        // If all are full, default back to first section as overflow fallback
        if (!targetSectionId) {
          targetSectionId = sortedSecs[0].id;
        }
      } else {
        // Fallback or dynamic section mapping if none exist
        targetSectionId = 'sec_cse_6a';
      }

      const studId = `s_${Date.now()}`;
      const newStudent: Student = {
        id: studId,
        user_id: newUser.id,
        section_id: targetSectionId,
        usn: extra.usn || `1NT21CS${Math.floor(100 + Math.random() * 899)}`,
        batch_year: extra.batchYear || '2021-25',
        semester: extra.semester || 6,
        created_at: new Date().toISOString().substring(0, 10)
      };

      setStudents(prev => [...prev, newStudent]);
      
      const secObj = sections.find(s => s.id === targetSectionId);
      setTimeout(() => {
        alert(`Academic Enrollment Success!\nStudent ${newUser.name} has been auto-assigned to [${secObj?.name || 'Section A'}] sequentially based on capacity limits.`);
      }, 100);

    } else if (newUser.role === 'TEACHER' && extra?.departmentId) {
      const teachId = `t_${Date.now()}`;
      const newTeacher: Teacher = {
        id: teachId,
        user_id: newUser.id,
        department_id: extra.departmentId,
        designation: extra.designation || 'Assistant Professor',
        is_hod: extra.is_hod || false,
        is_active: true,
        created_at: new Date().toISOString().substring(0, 10)
      };
      setTeachers(prev => [...prev, newTeacher]);
    }
  };

  // ADMIN: Remove user account
  const handleRemoveUser = (userId: string, role: Role) => {
    if (window.confirm(`Are you sure you want to deactivate and remove this ${role} user?`)) {
      setUsers(prev => prev.filter(u => u.id !== userId));
      if (role === 'STUDENT') {
        setStudents(prev => prev.filter(s => s.user_id !== userId));
      } else if (role === 'TEACHER') {
        setTeachers(prev => prev.filter(t => t.user_id !== userId));
      }
    }
  };

  // TEACHER: Add Class Session (prefilled to ABSENT is handled in components submit)
  const handleAddSession = (newSession: ClassSession, attendanceList: Attendance[]) => {
    setSessions(prev => [...prev, newSession]);
    setAttendance(prev => [...prev, ...attendanceList]);
  };

  // TEACHER: Mark/Update Attendance & append Audits
  const handleUpdateAttendance = (sessionId: string, updatedAttendance: Attendance[], auditsToAdd: AttendanceAudit[]) => {
    // 1. Filter out old attendance records of this session
    setAttendance(prev => {
      const filtered = prev.filter(a => a.session_id !== sessionId);
      return [...filtered, ...updatedAttendance];
    });

    // 2. Add audits if any changes occurred
    if (auditsToAdd.length > 0) {
      setAudits(prev => [...prev, ...auditsToAdd]);
    }
  };

  // TEACHER: Delete mock session
  const handleDeleteSession = (sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    setAttendance(prev => prev.filter(a => a.session_id !== sessionId));
  };

  // HOD: Add Teaching allocation
  const handleAddTeachingAssignment = (ta: TeachingAssignment) => {
    setTeachingAssignments(prev => [...prev, ta]);
    alert("New department class-instructor allocation mapping added successfully.");
  };

  // HOD: Toggle Elective Activation
  const handleUpdateSemesterOffering = (offeringId: string, isActive: boolean) => {
    setSemesterOfferings(prev => prev.map(
      o => o.id === offeringId ? { ...o, is_active: isActive } : o
    ));
  };

  // Student list callback (when clicking student switcher)
  const handleSelectStudent = (studentId: string) => {
    const sObj = students.find(s => s.id === studentId);
    if (sObj) {
      if (sObj.id === 's_rahul') setPersonaId('p_rahul');
      else if (sObj.id === 's_anjali') setPersonaId('p_anjali');
      else {
        // generic mapper fallback
        alert("Switched client student session viewport.");
      }
    }
  };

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

            {/* PERSONA / SANDBOX TESTING SWITCHER */}
            <div className="bg-[#2D362D] p-3.5 rounded-xl border border-white/5 leading-normal">
              <div className="flex items-center gap-1.5 text-natural-sage font-bold text-[10px] tracking-widest uppercase mb-2">
                <Sparkles className="h-3 w-3 text-natural-sage" />
                Select Actor View:
              </div>

              <select
                className="w-full text-xs bg-natural-forest border border-natural-sage/20 px-2 py-1.5 rounded text-white focus:outline-none focus:ring-1 focus:ring-natural-sage font-semibold select-all"
                value={personaId}
                onChange={(e) => {
                  setPersonaId(e.target.value);
                  setSidebarOpen(false);
                  setActiveHODView('TEACHER'); // Reset
                }}
              >
                <option value="p_rahul">🎓 Student: Rahul (CSE)</option>
                <option value="p_anjali">🎓 Student: Anjali (CSE)</option>
                <option value="p_rajesh">👨‍🏫 Teacher: Prof. Rajesh</option>
                <option value="p_anand">👑 HOD Department: Dr. Anand</option>
                <option value="p_principal">🏛️ Principal: Shivakumar</option>
                <option value="p_admin">⚙️ Sys Administrator</option>
              </select>

              <div className="text-[9px] text-natural-cream/60 mt-2 italic font-mono pl-0.5">
                Role: <span className="text-white/80 font-semibold">{activeRole}</span>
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
            <span className="text-natural-sage">● Active Sandbox</span>
          </div>
        </aside>

        {/* MAIN CORRIDOR VIEW CONTAINER */}
        <main className="flex-1 p-6 md:p-10 lg:p-12 overflow-y-auto max-w-7xl mx-auto w-full leading-relaxed">
          
          <div className="animate-fade-in space-y-8 md:space-y-10">
            
            {/* RENDER PRINCIPAL VIEW */}
            {activeRole === 'PRINCIPAL' && (
              <PrincipalDashboard
                currentPrincipalUser={currentUserObj}
                allStudents={students}
                allUsers={users}
                allSessions={sessions}
                allAttendance={attendance}
                allSubjects={subjects}
                allSections={sections}
                allDepartments={departments}
                allTeachingAssignments={teachingAssignments}
                allSemesterOfferings={semesterOfferings}
                allDeptSubjects={deptSubjects}
              />
            )}

            {/* RENDER ADMIN VIEW */}
            {activeRole === 'ADMIN' && (
              <AdminDashboard
                allUsers={users}
                allStudents={students}
                allTeachers={teachers}
                allDepartments={departments}
                allSections={sections}
                allSubjects={subjects}
                allDeptSubjects={deptSubjects}
                onAddDepartment={handleAddDepartment}
                onRemoveDepartment={handleRemoveDepartment}
                onAddSection={handleAddSection}
                onEditSectionCapacity={handleEditSectionCapacity}
                onAddSubject={handleAddSubject}
                onAddUser={handleAddUser}
                onRemoveUser={handleRemoveUser}
              />
            )}

            {/* RENDER STUDENT VIEW */}
            {activeRole === 'STUDENT' && currentStudentObj && (
              <StudentDashboard
                currentStudent={currentStudentObj}
                currentStudentUser={currentUserObj}
                allStudents={students}
                allUsers={users}
                allSessions={sessions}
                allAttendance={attendance}
                allSubjects={subjects}
                allSections={sections}
                allDepartments={departments}
                allTeachingAssignments={teachingAssignments}
                allSemesterOfferings={semesterOfferings}
                allDeptSubjects={deptSubjects}
                onSelectStudent={handleSelectStudent}
              />
            )}

            {/* RENDER TEACHER OR HOD VIEW */}
            {activeRole === 'TEACHER' && currentTeacherObj && (
              <>
                {isHOD && activeHODView === 'HOD' ? (
                  <HODDashboard
                    currentTeacher={currentTeacherObj}
                    currentTeacherUser={currentUserObj}
                    allTeachers={teachers}
                    allStudents={students}
                    allUsers={users}
                    allSessions={sessions}
                    allAttendance={attendance}
                    allSubjects={subjects}
                    allSections={sections}
                    allDepartments={departments}
                    allTeachingAssignments={teachingAssignments}
                    allSemesterOfferings={semesterOfferings}
                    allDeptSubjects={deptSubjects}
                    onAddTeachingAssignment={handleAddTeachingAssignment}
                    onUpdateSemesterOffering={handleUpdateSemesterOffering}
                  />
                ) : (
                  <TeacherDashboard
                    currentTeacher={currentTeacherObj}
                    currentTeacherUser={currentUserObj}
                    allStudents={students}
                    allUsers={users}
                    allSessions={sessions}
                    allAttendance={attendance}
                    allSubjects={subjects}
                    allSections={sections}
                    allDepartments={departments}
                    allTeachingAssignments={teachingAssignments}
                    allSemesterOfferings={semesterOfferings}
                    allDeptSubjects={deptSubjects}
                    allAudits={audits}
                    onAddSession={handleAddSession}
                    onUpdateAttendance={handleUpdateAttendance}
                    onDeleteSession={handleDeleteSession}
                  />
                )}
              </>
            )}

          </div>

        </main>
      </div>
    </div>
  );
}
