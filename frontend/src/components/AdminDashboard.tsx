/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  User, 
  Student, 
  Teacher, 
  Section, 
  Subject, 
  Department, 
  Role,
  DepartmentSubject,
  ClassSession,
  Attendance
} from '../types';
import { 
  Building, 
  LayoutGrid, 
  BookOpen, 
  Users, 
  Plus, 
  Trash2, 
  Edit, 
  ShieldAlert, 
  Sparkles,
  Layers,
  Check,
  UserPlus
} from 'lucide-react';

interface AdminDashboardProps {
  allUsers: User[];
  allStudents: Student[];
  allTeachers: Teacher[];
  allDepartments: Department[];
  allSections: Section[];
  allSubjects: Subject[];
  allDeptSubjects: DepartmentSubject[];
  
  onAddDepartment: (newDept: Department) => void;
  onRemoveDepartment: (deptId: string) => void;
  onAddSection: (newSec: Section) => void;
  onEditSectionCapacity: (secId: string, newCap: number) => void;
  onAddSubject: (newSub: Subject, deptId: string, semester: number, isDefault: boolean) => void;
  onAddUser: (newUser: User, extra?: { usn?: string; departmentId?: string; designation?: string; is_hod?: boolean; semester?: number; batchYear?: string }) => void;
  onRemoveUser: (userId: string, role: Role) => void;
}

export default function AdminDashboard({
  allUsers,
  allStudents,
  allTeachers,
  allDepartments,
  allSections,
  allSubjects,
  allDeptSubjects,
  onAddDepartment,
  onRemoveDepartment,
  onAddSection,
  onEditSectionCapacity,
  onAddSubject,
  onAddUser,
  onRemoveUser
}: AdminDashboardProps) {

  // Current active admin sub-tab
  const [adminTab, setAdminTab] = useState<'departments' | 'sections' | 'subjects' | 'users'>('departments');

  // FORM STATES
  // Department form
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  // Section form
  const [secForm, setSecForm] = useState({ departmentId: '', semester: 6, name: '', capacity: 60 });
  // Subject form
  const [subForm, setSubForm] = useState({ name: '', code: '', credits: 3, type: 'CORE' as 'CORE' | 'ELECTIVE', departmentId: '', semester: 6 });
  // User form
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'STUDENT' as Role,
    // Student fields
    usn: '',
    semester: 6,
    batchYear: '2022-26',
    // Teacher fields
    departmentId: '',
    designation: 'Assistant Professor',
    is_hod: false
  });

  // Setup initial drop down lists
  React.useEffect(() => {
    if (allDepartments.length > 0) {
      if (!secForm.departmentId) setSecForm(prev => ({ ...prev, departmentId: allDepartments[0].id }));
      if (!subForm.departmentId) setSubForm(prev => ({ ...prev, departmentId: allDepartments[0].id }));
      if (!userForm.departmentId) setUserForm(prev => ({ ...prev, departmentId: allDepartments[0].id }));
    }
  }, [allDepartments]);

  // Handle department submit
  const handleDeptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptForm.name || !deptForm.code) return;

    if (allDepartments.some(d => d.code.toUpperCase() === deptForm.code.toUpperCase())) {
      alert(`Department with code ${deptForm.code.toUpperCase()} already exists.`);
      return;
    }

    const newDept: Department = {
      id: `dept_${deptForm.code.toLowerCase()}`,
      name: deptForm.name,
      code: deptForm.code.toUpperCase(),
      created_at: new Date().toISOString().substring(0, 10)
    };

    onAddDepartment(newDept);
    setDeptForm({ name: '', code: '' });
  };

  // Handle section submit
  const handleSecSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!secForm.departmentId || !secForm.name || !secForm.capacity) return;

    const newSec: Section = {
      id: `sec_${secForm.departmentId}_${secForm.semester}_${secForm.name.toLowerCase().replace(' ', '_')}`,
      department_id: secForm.departmentId,
      semester: Number(secForm.semester),
      name: secForm.name,
      capacity: Number(secForm.capacity),
      created_at: new Date().toISOString().substring(0, 10)
    };

    onAddSection(newSec);
    setSecForm(prev => ({ ...prev, name: '', capacity: 60 }));
  };

  // Edit section capacity
  const handleEditCapacity = (secId: string, currentVal: number) => {
    const val = prompt("Enter new class capacity limit number:", currentVal.toString());
    if (val && !isNaN(Number(val))) {
      onEditSectionCapacity(secId, Number(val));
    }
  };

  // Handle subject submit
  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subForm.name || !subForm.code || !subForm.departmentId) return;

    if (allSubjects.some(s => s.code.toUpperCase() === subForm.code.toUpperCase())) {
      alert(`Subject code ${subForm.code.toUpperCase()} is already defined.`);
      return;
    }

    const newSub: Subject = {
      id: `sub_${subForm.code.toLowerCase()}`,
      code: subForm.code.toUpperCase(),
      name: subForm.name,
      credits: Number(subForm.credits),
      type: subForm.type,
      created_at: new Date().toISOString().substring(0, 10)
    };

    // CORE is default offered, ELECTIVE is standard deactivated by default in HOD offerings
    onAddSubject(newSub, subForm.departmentId, Number(subForm.semester), subForm.type === 'CORE');
    setSubForm(prev => ({ ...prev, name: '', code: '', credits: 3 }));
  };

  // Handle user creation
  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name || !userForm.email) return;

    const emailTaken = allUsers.some(u => u.email.toLowerCase() === userForm.email.toLowerCase());
    if (emailTaken) {
      alert("This email is already linked with another user.");
      return;
    }

    const generatedUserId = `u_${Date.now()}`;
    const newUser: User = {
      id: generatedUserId,
      name: userForm.name,
      email: userForm.email,
      role: userForm.role,
      is_active: true,
      created_at: new Date().toISOString().substring(0, 10)
    };

    if (userForm.role === 'STUDENT') {
      const gUSN = userForm.usn || `1NT22CS${Math.floor(100 + Math.random() * 900)}`;
      onAddUser(newUser, {
        usn: gUSN,
        departmentId: userForm.departmentId,
        semester: Number(userForm.semester),
        batchYear: userForm.batchYear
      });
    } else if (userForm.role === 'TEACHER') {
      onAddUser(newUser, {
        departmentId: userForm.departmentId,
        designation: userForm.designation,
        is_hod: userForm.is_hod
      });
    } else {
      // PRINCIPAL or ADMIN
      onAddUser(newUser);
    }

    // Reset user form
    setUserForm(prev => ({
      ...prev,
      name: '',
      email: '',
      usn: '',
      is_hod: false
    }));
  };

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-natural-forest border border-transparent p-6 rounded-2xl text-white flex flex-col md:flex-row md:items-center justify-between gap-4 leading-normal">
        <div>
          <span className="text-xs font-semibold text-[#8AA682] bg-[#8AA682]/15 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            System Administrator Interface
          </span>
          <h2 className="text-3xl font-serif font-medium mt-2 text-white" id="admin_top_banner">
            NITK Global Structuring Console
          </h2>
          <p className="text-xs text-natural-clay/80 mt-1 leading-relaxed">
            System mapping and user management records.
          </p>
        </div>

        {/* COMPLIANCE WARNING */}
        <div className="p-3.5 bg-[#C97B63]/15 border border-[#C97B63]/25 rounded-xl max-w-sm flex items-start gap-2 text-[11px] text-[#C97B63]">
          <ShieldAlert className="h-4.5 w-4.5 text-[#C97B63] shrink-0 mt-0.5" />
          <p>
            <b className="font-bold">🔒 FERPA Compliance:</b> System Admins possess NO view-rights to student attendance data sheets. Your access is restricted strictly to schema and administrative allocation.
          </p>
        </div>
      </div>

      {/* Admin tabs */}
      <div className="flex border-b border-natural-sand">
        <button
          onClick={() => setAdminTab('departments')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'departments' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Building className="h-4 w-4 inline mr-1" />
          Departments ({allDepartments.length})
        </button>
        <button
          onClick={() => setAdminTab('sections')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'sections' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Layers className="h-4 w-4 inline mr-1" />
          Class Sections ({allSections.length})
        </button>
        <button
          onClick={() => setAdminTab('subjects')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'subjects' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <BookOpen className="h-4 w-4 inline mr-1" />
          Course Subjects ({allSubjects.length})
        </button>
        <button
          onClick={() => setAdminTab('users')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'users' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Users className="h-4 w-4 inline mr-1" />
          User Accounts ({allUsers.length})
        </button>
      </div>

      {/* TAB 1: DEPARTMENTS */}
      {adminTab === 'departments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8">
          
          {/* Create Dept */}
          <div className="lg:col-span-4 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand flex flex-col justify-between">
            <div>
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-4 flex items-center gap-1">
                <Plus className="h-4 w-4 text-rose-600" />
                Add Department
              </h3>

              <form onSubmit={handleDeptSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Department Name (Full)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Civil Engineering"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                    value={deptForm.name}
                    onChange={(e) => setDeptForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1 uppercase">Dept Short Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CV"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg uppercase focus:outline-none"
                    value={deptForm.code}
                    onChange={(e) => setDeptForm(prev => ({ ...prev, code: e.target.value }))}
                  />
                </div>

                <div className="pt-3">
                  <button
                    type="submit"
                    className="w-full bg-rose-600 hover:bg-rose-700 font-semibold text-white p-2.5 rounded-lg shadow-sm transition active:scale-98"
                  >
                    Create Department
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Department List */}
          <div className="lg:col-span-8 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand text-xs">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-4">
              Registered Departments ({allDepartments.length})
            </h3>

            <div className="space-y-3">
              {allDepartments.map(dept => {
                // count sections & subjects belonging to it
                const secCount = allSections.filter(s => s.department_id === dept.id).length;
                const subCount = allDeptSubjects.filter(ds => ds.department_id === dept.id).length;

                return (
                  <div key={dept.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-800 text-sm">{dept.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">Code: {dept.code} | ID: {dept.id}</div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500 font-medium">{secCount} Sections • {subCount} Courses</div>
                        <div className="text-[9px] text-slate-400 font-mono">Created on {dept.created_at || '2025-01-01'}</div>
                      </div>

                      <button
                        onClick={() => onRemoveDepartment(dept.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 bg-white hover:bg-rose-50 border border-slate-150 hover:border-rose-200 rounded-lg transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: SECTIONS & CAPACITY */}
      {adminTab === 'sections' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8">
          
          {/* Create Section */}
          <div className="lg:col-span-4 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1">
              <Plus className="h-4 w-4 text-rose-600" />
              Add Class Section
            </h3>

            <form onSubmit={handleSecSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Select Department</label>
                <select
                  required
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-medium"
                  value={secForm.departmentId}
                  onChange={(e) => setSecForm(prev => ({ ...prev, departmentId: e.target.value }))}
                >
                  {allDepartments.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1 font-mono">Target Semester</label>
                <select
                  required
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg font-mono"
                  value={secForm.semester}
                  onChange={(e) => setSecForm(prev => ({ ...prev, semester: Number(e.target.value) }))}
                >
                  <option value={6}>Semester 6</option>
                  <option value={5}>Semester 5</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Section Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sec A"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                  value={secForm.name}
                  onChange={(e) => setSecForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Class Capacity Limit</label>
                <input
                  type="number"
                  required
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                  value={secForm.capacity}
                  onChange={(e) => setSecForm(prev => ({ ...prev, capacity: Number(e.target.value) }))}
                />
              </div>

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 font-semibold text-white p-2.5 rounded-lg transition active:scale-98"
              >
                Create Section
              </button>
            </form>
          </div>

          {/* Sections List */}
          <div className="lg:col-span-8 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand text-xs text-slate-700 leading-normal">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-3">
              Configured Sections & Fill Capacity Limits ({allSections.length})
            </h3>
            <p className="text-[11px] text-slate-500 bg-slate-50 border border-slate-150 p-2.5 rounded-xl mb-4">
              💡 <b>Sequential Capacity Auto-Assignment:</b> When a new student is added into a department, the system auto-assigns the student to class sections sequentially based on the current section capacities. Once Section A fills to its capacity ceiling, registrations cascade into Section B.
            </p>

            <div className="space-y-3">
              {allSections.map(sec => {
                const dept = allDepartments.find(d => d.id === sec.department_id);
                const studentsJoined = allStudents.filter(st => st.section_id === sec.id).length;

                return (
                  <div key={sec.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-800 text-sm">
                        {dept?.code || 'Col'} • {sec.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">Semester {sec.semester} | ID: {sec.id}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-xs font-bold text-slate-700 font-mono">
                          {studentsJoined} / {sec.capacity} Students Filled
                        </div>
                        {/* Progress Bar */}
                        <div className="w-24 bg-slate-200 rounded-full h-1.5 mt-1.5 overflow-hidden ml-auto">
                          <div 
                            className={`h-full ${studentsJoined >= sec.capacity ? 'bg-rose-500' : 'bg-rose-600'}`} 
                            style={{ width: `${Math.min((studentsJoined / sec.capacity) * 100, 100)}%` }}
                          ></div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleEditCapacity(sec.id, sec.capacity)}
                        className="text-slate-400 hover:text-rose-600 p-1 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition"
                        title="Adjust Capacity Limit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: SUBJECT MANAGEMENT */}
      {adminTab === 'subjects' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8">
          
          {/* Create Subject */}
          <div className="lg:col-span-4 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1">
              <Plus className="h-4 w-4 text-rose-600" />
              Define Subject Course
            </h3>

            <form onSubmit={handleSubjectSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Subject Name (Full)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Operating Systems"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                  value={subForm.name}
                  onChange={(e) => setSubForm(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1 font-mono">Course Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CS602"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg uppercase focus:outline-none"
                    value={subForm.code}
                    onChange={(e) => setSubForm(prev => ({ ...prev, code: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Credits</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                    value={subForm.credits}
                    onChange={(e) => setSubForm(prev => ({ ...prev, credits: Number(e.target.value) }))}
                  >
                    <option value={1}>1 Credit</option>
                    <option value={2}>2 Credits</option>
                    <option value={3}>3 Credits</option>
                    <option value={4}>4 Credits</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Course Type</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                    value={subForm.type}
                    onChange={(e) => setSubForm(prev => ({ ...prev, type: e.target.value as any }))}
                  >
                    <option value="CORE">CORE (Default)</option>
                    <option value="ELECTIVE">ELECTIVE</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1 font-mono">Semester</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg font-mono"
                    value={subForm.semester}
                    onChange={(e) => setSubForm(prev => ({ ...prev, semester: Number(e.target.value) }))}
                  >
                    <option value={6}>6th Sem</option>
                    <option value={5}>5th Sem</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Associate Department</label>
                <select
                  required
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-medium"
                  value={subForm.departmentId}
                  onChange={(e) => setSubForm(prev => ({ ...prev, departmentId: e.target.value }))}
                >
                  {allDepartments.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 font-semibold text-white p-2.5 rounded-lg transition active:scale-98"
              >
                Define Course & Map Link
              </button>
            </form>
          </div>

          {/* Subjects List */}
          <div className="lg:col-span-8 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand text-xs text-slate-700">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-4">
              Global Subjects Library ({allSubjects.length})
            </h3>

            <div className="space-y-3">
              {allSubjects.map(sub => {
                // Find associated departments
                const dsMappings = allDeptSubjects.filter(ds => ds.subject_id === sub.id);
                
                return (
                  <div key={sub.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">{sub.code}</span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${
                          sub.type === 'CORE' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'
                        }`}>{sub.type}</span>
                      </div>
                      <div className="font-bold text-slate-800 text-sm mt-1.5">{sub.name}</div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-semibold text-slate-600">{sub.credits} Credits</div>
                      <div className="text-[10px] text-slate-400 mt-1 flex flex-wrap gap-1 justify-end">
                        {dsMappings.map(ds => {
                          const d = allDepartments.find(dp => dp.id === ds.department_id);
                          return (
                            <span key={ds.id} className="bg-white border border-slate-150 px-1.5 py-0.5 rounded text-[9px] text-slate-500">
                              {d?.code} Sem {ds.semester} {ds.is_default ? '(Core)' : '(Elective)'}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

      {/* TAB 4: USER ACCOUNTS */}
      {adminTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-8">
          
          {/* Create User Form */}
          <div className="lg:col-span-5 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-4 flex items-center gap-1">
              <UserPlus className="h-4 w-4 text-rose-600" />
              Register User Account
            </h3>

            <form onSubmit={handleUserSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Hegde"
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-semibold text-slate-700"
                    value={userForm.name}
                    onChange={(e) => setUserForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-slate-500 font-semibold mb-1 uppercase">Role Type</label>
                  <select
                    className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-bold"
                    value={userForm.role}
                    onChange={(e) => setUserForm(prev => ({ ...prev, role: e.target.value as Role }))}
                  >
                    <option value="STUDENT">STUDENT</option>
                    <option value="TEACHER">TEACHER/HOD</option>
                    <option value="PRINCIPAL">PRINCIPAL</option>
                    <option value="ADMIN">ADMINISTRATOR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Primary Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="ramesh.cs21@nitk.edu.in"
                  className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                  value={userForm.email}
                  onChange={(e) => setUserForm(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>

              {/* STUDENT FIELDS */}
              {userForm.role === 'STUDENT' && (
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 font-mono">USN / SEAT NUMBER (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. 1NT21CS099"
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg uppercase focus:outline-none font-mono"
                        value={userForm.usn}
                        onChange={(e) => setUserForm(prev => ({ ...prev, usn: e.target.value }))}
                      />
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 font-mono">Admission Batch Year</label>
                      <input
                        type="text"
                        required
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-mono"
                        value={userForm.batchYear}
                        onChange={(e) => setUserForm(prev => ({ ...prev, batchYear: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Direct Department</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-medium text-slate-700"
                        value={userForm.departmentId}
                        onChange={(e) => setUserForm(prev => ({ ...prev, departmentId: e.target.value }))}
                      >
                        {allDepartments.map(d => (
                          <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-505 font-semibold mb-1 font-mono">Semester</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg font-mono"
                        value={userForm.semester}
                        onChange={(e) => setUserForm(prev => ({ ...prev, semester: Number(e.target.value) }))}
                      >
                        <option value={6}>6th Semester</option>
                        <option value={5}>5th Semester</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* TEACHER FIELDS */}
              {userForm.role === 'TEACHER' && (
                <div className="space-y-4 pt-3 border-t border-slate-100">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Associate Department</label>
                      <select
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none font-medium text-slate-700"
                        value={userForm.departmentId}
                        onChange={(e) => setUserForm(prev => ({ ...prev, departmentId: e.target.value }))}
                      >
                        {allDepartments.map(d => (
                          <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-500 font-semibold mb-1">Designation Label</label>
                      <input
                        type="text"
                        required
                        className="w-full bg-slate-50 border border-slate-200 p-2.5 rounded-lg focus:outline-none"
                        value={userForm.designation}
                        onChange={(e) => setUserForm(prev => ({ ...prev, designation: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <input
                      type="checkbox"
                      id="is_hod_box"
                      className="h-4 w-4 rounded border-slate-300 pointer-events-auto"
                      checked={userForm.is_hod}
                      onChange={(e) => setUserForm(prev => ({ ...prev, is_hod: e.target.checked }))}
                    />
                    <label htmlFor="is_hod_box" className="font-bold text-slate-700 cursor-pointer select-none">
                      Appoint as Department Head of Department (HOD)
                    </label>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-rose-600 hover:bg-rose-700 font-semibold text-white p-2.5 rounded-lg transition active:scale-98 shadow-sm"
              >
                Register & Allocate
              </button>
            </form>
          </div>

          {/* User list */}
          <div className="lg:col-span-7 bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-natural-sand text-xs">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 mb-4">
              Registered Accounts ({allUsers.length})
            </h3>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {allUsers.map((user) => {
                // Find specifics
                const stud = allStudents.find(s => s.user_id === user.id);
                const teach = allTeachers.find(t => t.user_id === user.id);

                return (
                  <div key={user.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <div className="font-bold text-slate-800 text-[13px]">{user.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">{user.email}</div>
                      
                      {stud && (
                        <div className="text-[10px] font-semibold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-md inline-block mt-1.5 uppercase">
                          STUDENT ({stud.usn}) • Sem {stud.semester}
                        </div>
                      )}
                      {teach && (
                        <div className="text-[10px] font-semibold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-md inline-block mt-1.5 uppercase">
                          {teach.is_hod ? 'HOD' : 'TEACHER'} ({teach.designation})
                        </div>
                      )}
                      {!stud && !teach && (
                        <div className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md inline-block mt-1.5 uppercase">
                          {user.role} CODE SECURE
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onRemoveUser(user.id, user.role)}
                        className="text-slate-400 hover:text-rose-600 p-1 bg-white hover:bg-rose-50 border border-slate-150 hover:border-rose-200 rounded-lg transition"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
