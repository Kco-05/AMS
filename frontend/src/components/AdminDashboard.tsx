/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { adminApi } from '../api/admin';
import { 
  Building, 
  LayoutGrid, 
  BookOpen, 
  Users, 
  Plus, 
  Trash2, 
  Edit, 
  ShieldAlert, 
  AlertCircle,
  UserPlus
} from 'lucide-react';
import { Role } from '../types';

export default function AdminDashboard() {

  // Current active admin sub-tab
  const [adminTab, setAdminTab] = useState<'departments' | 'sections' | 'subjects' | 'users' | 'academicYears'>('departments');

  // API State
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [departments, setDepartments] = useState<any[]>([]);
  const [sections, setSections] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [academicYears, setAcademicYears] = useState<any[]>([]);

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSuccess, setFormSuccess] = useState<Record<string, string>>({});
  const [emailEdited, setEmailEdited] = useState(false);

  // Edit teacher state
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editTeacherForm, setEditTeacherForm] = useState({ name: '', email: '', departmentId: '', employeeId: '', isHod: false, isActive: true });

  // FORM STATES
  // Department form
  const [deptForm, setDeptForm] = useState({ name: '', code: '' });
  // Section form
  const [secForm, setSecForm] = useState({ departmentId: '', academicYearId: '', semester: 6, name: '', capacity: 60 });
  // Subject form
  const [subForm, setSubForm] = useState({ name: '', code: '', credits: 3, type: 'CORE' as 'CORE' | 'ELECTIVE', departmentId: '', semester: 6 });
  // Academic year form
  const [acaForm, setAcaForm] = useState({ yearName: '', startDate: '', endDate: '', isCurrent: false });
  // User form
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    role: 'STUDENT' as Role,
    // Student fields
    admissionYear: new Date().getFullYear(),
    currentSemester: 6,
    sectionId: '',
    academicYearId: '',
    // Teacher fields
    departmentId: '',
    employeeId: '',
    isHod: false
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [deptRes, secRes, subRes, studRes, teachRes, acaRes] = await Promise.all([
        adminApi.getDepartments(),
        adminApi.getSections(),
        adminApi.getSubjects(),
        adminApi.getStudents(),
        adminApi.getTeachers(),
        adminApi.getAcademicYears()
      ]);

      setDepartments(deptRes || []);
      setSections(secRes || []);
      setSubjects(subRes || []);
      setStudents(studRes || []);
      setTeachers(teachRes || []);
      setAcademicYears(acaRes || []);

      // Default drop-down assignments
      if (deptRes && deptRes.length > 0) {
        setSecForm(prev => prev.departmentId ? prev : { ...prev, departmentId: deptRes[0].id });
        setSubForm(prev => prev.departmentId ? prev : { ...prev, departmentId: deptRes[0].id });
        setUserForm(prev => prev.departmentId ? prev : { ...prev, departmentId: deptRes[0].id });
      }

      if (acaRes && acaRes.length > 0) {
        setSecForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: acaRes[0].id });
        setUserForm(prev => prev.academicYearId ? prev : { ...prev, academicYearId: acaRes[0].id });
      }

      if (secRes && secRes.length > 0) {
        setUserForm(prev => prev.sectionId ? prev : { ...prev, sectionId: secRes[0].id });
      }

    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load Admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const clearMessages = (form: string) => {
    setFormErrors(prev => ({...prev, [form]: ''}));
    setFormSuccess(prev => ({...prev, [form]: ''}));
  };

  // Handle department submit
  const handleDeptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('dept');
    if (!deptForm.name || !deptForm.code) return;
    
    try {
      await adminApi.createDepartment({
        name: deptForm.name,
        code: deptForm.code.toUpperCase()
      });
      setDeptForm({ name: '', code: '' });
      setFormSuccess(prev => ({...prev, dept: 'Department created successfully'}));
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, dept: err.response?.data?.message || err.message}));
    }
  };

  const handleDeptDelete = async (id: string) => {
    if (!window.confirm("Delete this department? This might cascade delete everything inside it!")) return;
    try {
      await adminApi.deleteDepartment(id);
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, dept: err.response?.data?.message || err.message}));
    }
  };

  // Handle academic year submit
  const handleAcaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('aca');
    if (!acaForm.yearName || !acaForm.startDate || !acaForm.endDate) return;
    
    try {
      await adminApi.createAcademicYear({
        yearName: acaForm.yearName,
        startDate: acaForm.startDate,
        endDate: acaForm.endDate,
        isCurrent: acaForm.isCurrent
      });
      setAcaForm({ yearName: '', startDate: '', endDate: '', isCurrent: false });
      setFormSuccess(prev => ({...prev, aca: 'Academic Year created successfully'}));
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, aca: err.response?.data?.message || err.message}));
    }
  };

  // Handle section submit
  const handleSecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('sec');
    if (!secForm.departmentId || !secForm.name || !secForm.capacity || !secForm.academicYearId) {
      setFormErrors(prev => ({...prev, sec: 'Please fill in all required fields'}));
      return;
    }

    try {
      await adminApi.createSection({
        departmentId: secForm.departmentId,
        academicYearId: secForm.academicYearId,
        name: secForm.name,
        semester: Number(secForm.semester),
        capacity: Number(secForm.capacity)
      });
      setSecForm(prev => ({ ...prev, name: '', capacity: 60 }));
      setFormSuccess(prev => ({...prev, sec: 'Section created successfully'}));
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, sec: err.response?.data?.message || err.message}));
    }
  };

  // Edit section capacity
  const handleEditCapacity = async (secId: string, currentVal: number) => {
    const val = prompt("Enter new class capacity limit number:", currentVal.toString());
    if (val && !isNaN(Number(val))) {
      try {
        const secToUpdate = sections.find(s => s.id === secId);
        if (!secToUpdate) return;
        await adminApi.updateSection(secId, { 
          departmentId: secToUpdate.departmentId,
          academicYearId: secToUpdate.academicYearId,
          semester: secToUpdate.semester,
          name: secToUpdate.name,
          isActive: secToUpdate.isActive,
          capacity: Number(val) 
        });
        fetchData();
      } catch (err: any) {
        setFormErrors(prev => ({...prev, sec: err.response?.data?.message || err.message}));
      }
    }
  };

  const handleSecDelete = async (id: string) => {
    if (!window.confirm("Delete this section?")) return;
    try {
       setFormErrors(prev => ({...prev, sec: "Section deletion is disabled in frontend due to complex cascading constraints."}));
    } catch (err: any) {
      setFormErrors(prev => ({...prev, sec: err.message}));
    }
  };

  // Handle subject submit
  const handleSubjectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('sub');
    if (!subForm.name || !subForm.code || !subForm.departmentId) {
      setFormErrors(prev => ({...prev, sub: 'Please fill in all required fields'}));
      return;
    }

    try {
      const newSub = await adminApi.createSubject({
        name: subForm.name,
        code: subForm.code.toUpperCase(),
        credits: Number(subForm.credits),
        type: subForm.type
      });

      // Also map it to the department
      await adminApi.createDepartmentSubject({
        departmentId: subForm.departmentId,
        subjectId: newSub.id, // now this works because newSub is data.subject
        semester: Number(subForm.semester),
        isDefault: subForm.type === 'CORE'
      });

      setSubForm(prev => ({ ...prev, name: '', code: '', credits: 3 }));
      setFormSuccess(prev => ({...prev, sub: 'Subject defined successfully'}));
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, sub: err.response?.data?.message || err.message}));
    }
  };

  const handleSubjectDelete = async (id: string) => {
    if (!window.confirm("Delete this subject?")) return;
    try {
      await adminApi.deleteSubject(id);
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, sub: err.response?.data?.message || err.message}));
    }
  };

  // Handle user creation
  const handleUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('user');
    
    try {
      if (userForm.role === 'STUDENT') {
        if (!userForm.name) {
          setFormErrors(prev => ({...prev, user: 'Name is required'}));
          return;
        }
        await adminApi.createStudent({
          name: userForm.name,
          departmentId: userForm.departmentId,
          sectionId: userForm.sectionId,
          academicYearId: userForm.academicYearId,
          admissionYear: Number(userForm.admissionYear),
          currentSemester: Number(userForm.currentSemester)
        });
      } else if (userForm.role === 'TEACHER' || userForm.role === 'HOD') {
        if (!userForm.name || !userForm.email || !userForm.employeeId) {
          setFormErrors(prev => ({...prev, user: 'Name, Email, and Employee ID are required for staff'}));
          return;
        }
        await adminApi.createTeacher({
          name: userForm.name,
          email: userForm.email,
          departmentId: userForm.departmentId,
          employeeId: userForm.employeeId,
          isHod: userForm.role === 'HOD' || userForm.isHod,
          isActive: true
        });
      } else {
        setFormErrors(prev => ({...prev, user: 'Creation of Principal or Admin roles is currently disabled'}));
        return;
      }

      setUserForm(prev => ({
        ...prev,
        name: '',
        email: '',
        employeeId: '',
        isHod: false
      }));
      setEmailEdited(false);
      setFormSuccess(prev => ({...prev, user: 'User provisioned successfully'}));
      
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, user: err.response?.data?.message || err.message}));
    }
  };

  const handleTeacherEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages('userList');
    if (!editingTeacherId) return;
    
    try {
      await adminApi.updateTeacher(editingTeacherId, {
        name: editTeacherForm.name,
        email: editTeacherForm.email,
        departmentId: editTeacherForm.departmentId,
        employeeId: editTeacherForm.employeeId,
        isHod: editTeacherForm.isHod,
        isActive: editTeacherForm.isActive
      });
      setEditingTeacherId(null);
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, userList: err.response?.data?.message || err.message}));
    }
  };

  const handleUserDelete = async (userId: string, role: string) => {
    if (!window.confirm(`Delete this ${role}?`)) return;
    try {
      if (role === 'STUDENT') {
        await adminApi.deleteStudent(userId);
      } else if (role === 'TEACHER') {
        await adminApi.deleteTeacher(userId);
      }
      fetchData();
    } catch (err: any) {
      setFormErrors(prev => ({...prev, userList: err.response?.data?.message || err.message}));
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 rounded-full border-4 border-[#8AA682] border-t-transparent animate-spin" />
          <p className="text-natural-muted font-medium animate-pulse">Loading administration data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex flex-col items-center">
        <AlertCircle className="h-10 w-10 mb-4" />
        <h3 className="text-lg font-bold">Error Loading Dashboard</h3>
        <p className="mt-2">{error || 'Unknown error'}</p>
        <button 
          onClick={fetchData}
          className="mt-4 px-4 py-2 bg-white rounded-lg shadow-sm font-semibold border border-red-200 hover:bg-red-50"
        >
          Try Again
        </button>
      </div>
    );
  }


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
      <div className="flex border-b border-natural-sand flex-wrap">
        <button
          onClick={() => setAdminTab('departments')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'departments' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Building className="h-3.5 w-3.5 inline mr-1.5" /> Departments
        </button>
        <button
          onClick={() => setAdminTab('sections')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'sections' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <LayoutGrid className="h-3.5 w-3.5 inline mr-1.5" /> Class Sections
        </button>
        <button
          onClick={() => setAdminTab('subjects')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'subjects' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 inline mr-1.5" /> Subjects Base
        </button>
        <button
          onClick={() => setAdminTab('users')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'users' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <Users className="h-3.5 w-3.5 inline mr-1.5" /> Users Registry
        </button>
        <button
          onClick={() => setAdminTab('academicYears')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
            adminTab === 'academicYears' ? 'border-[#8AA682] text-natural-dark font-bold' : 'border-transparent text-natural-muted hover:text-natural-dark'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 inline mr-1.5" /> Academic Years
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* LEFT COLUMN: Data Table */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-natural-sand overflow-hidden">
          
          {adminTab === 'departments' && (
            <div className="animate-fade-in">
              <div className="p-5 border-b border-natural-sand">
                <h3 className="font-bold text-natural-dark">Registered Departments</h3>
                <p className="text-xs text-natural-muted mt-1">Foundational hierarchy layers for all mapping.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-natural-clay/10 text-natural-muted uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Dept Code</th>
                      <th className="px-5 py-3">Department Name</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-natural-sand">
                    {departments.map(dept => (
                      <tr key={dept.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{dept.code}</td>
                        <td className="px-5 py-3.5 font-medium text-slate-600">{dept.name}</td>
                        <td className="px-5 py-3.5 text-right">
                          <button onClick={() => handleDeptDelete(dept.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Delete Department">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {departments.length === 0 && (
                      <tr><td colSpan={4} className="p-6 text-center text-natural-muted italic">No departments configured</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {adminTab === 'sections' && (
            <div className="animate-fade-in">
              <div className="p-5 border-b border-natural-sand">
                <h3 className="font-bold text-natural-dark">Class Sections Grid</h3>
                <p className="text-xs text-natural-muted mt-1">Student enrollment containers assigned to semesters.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-natural-clay/10 text-natural-muted uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Department</th>
                      <th className="px-5 py-3">Semester</th>
                      <th className="px-5 py-3">Section Name</th>
                      <th className="px-5 py-3 text-center">Capacity</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-natural-sand">
                    {sections.map(sec => {
                      const dept = departments.find(d => d.id === sec.departmentId) || sec.department;
                      return (
                        <tr key={sec.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5 font-mono font-bold text-slate-500">{dept?.code}</td>
                          <td className="px-5 py-3.5 font-bold">Sem {sec.semester}</td>
                          <td className="px-5 py-3.5 font-semibold text-slate-700">{sec.name}</td>
                          <td className="px-5 py-3.5 text-center">
                            <span className="bg-slate-100 px-2 py-0.5 rounded font-mono font-bold text-slate-600">{sec.capacity}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-1">
                            <button onClick={() => handleEditCapacity(sec.id, sec.capacity)} className="p-1.5 text-slate-400 hover:text-[#8AA682] hover:bg-[#8AA682]/10 rounded transition-colors" title="Edit Capacity">
                              <Edit className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleSecDelete(sec.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Delete Section">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {sections.length === 0 && (
                      <tr><td colSpan={5} className="p-6 text-center text-natural-muted italic">No sections mapped</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {adminTab === 'subjects' && (
            <div className="animate-fade-in">
              <div className="p-5 border-b border-natural-sand">
                <h3 className="font-bold text-natural-dark">Universal Subject Registry</h3>
                <p className="text-xs text-natural-muted mt-1">Core curricula configuration for dynamic assignment mapping.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-natural-clay/10 text-natural-muted uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Subj Code</th>
                      <th className="px-5 py-3">Subject Name</th>
                      <th className="px-5 py-3 text-center">Credits</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-natural-sand">
                    {subjects.map(sub => (
                      <tr key={sub.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{sub.code}</td>
                        <td className="px-5 py-3.5 font-semibold text-slate-700">{sub.name}</td>
                        <td className="px-5 py-3.5 text-center font-mono font-bold">{sub.credits}</td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            sub.type === 'CORE' ? 'bg-[#8AA682]/15 text-[#8AA682]' : 'bg-[#C97B63]/15 text-[#C97B63]'
                          }`}>
                            {sub.type}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button onClick={() => handleSubjectDelete(sub.id)} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Delete Subject">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {subjects.length === 0 && (
                      <tr><td colSpan={5} className="p-6 text-center text-natural-muted italic">No subjects registered</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {adminTab === 'users' && (
            <div className="animate-fade-in">
              <div className="p-5 border-b border-natural-sand flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-natural-dark">System Users Registry</h3>
                  <p className="text-xs text-natural-muted mt-1">Central management for all authenticated users across the institute.</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-natural-clay/10 text-natural-muted uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Name & Email</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Context Detail</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-natural-sand">
                    {teachers.map(teacher => {
                       const deptCode = departments.find(d => d.id === teacher.departmentId)?.code || teacher.department?.code || 'N/A';
                       return (
                        <tr key={teacher.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-700">{teacher.user?.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">{teacher.user?.email}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-purple-100 text-purple-700`}>
                              {teacher.isHod ? 'HOD' : 'TEACHER'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-[10.5px] text-slate-500">
                            Dept: {deptCode} <br/> {teacher.designation}
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-1">
                            <button onClick={() => {
                              setEditingTeacherId(teacher.id);
                              setEditTeacherForm({
                                name: teacher.user?.name || '',
                                email: teacher.user?.email || '',
                                departmentId: teacher.departmentId,
                                employeeId: teacher.employeeId,
                                isHod: teacher.isHod,
                                isActive: teacher.isActive
                              });
                            }} className="p-1.5 text-slate-400 hover:text-[#8AA682] hover:bg-[#8AA682]/10 rounded transition-colors" title="Edit Teacher">
                              <Edit className="h-4 w-4" />
                            </button>
                            <button onClick={() => handleUserDelete(teacher.id, 'TEACHER')} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Deactivate User">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                       )
                    })}
                    {students.map(student => {
                       const sec = sections.find(s => s.id === student.sectionId) || student.section;
                       return (
                        <tr key={student.id} className="hover:bg-slate-50">
                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-700">{student.user?.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">{student.user?.email}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-slate-200 text-slate-700">
                              STUDENT
                            </span>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-[10.5px] text-slate-500">
                            USN: {student.usn} <br/> Sec: {sec?.name || 'N/A'} (Sem {student.currentSemester})
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <button onClick={() => handleUserDelete(student.id, 'STUDENT')} className="p-1.5 text-rose-500 hover:bg-rose-50 rounded transition-colors" title="Deactivate User">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                       )
                    })}
                    {teachers.length === 0 && students.length === 0 && (
                      <tr><td colSpan={4} className="p-6 text-center text-natural-muted italic">No users configured</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {adminTab === 'academicYears' && (
            <div className="animate-fade-in">
              <div className="p-5 border-b border-natural-sand">
                <h3 className="font-bold text-natural-dark">Academic Years Registry</h3>
                <p className="text-xs text-natural-muted mt-1">Foundational time-blocks for sections and enrollment.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-natural-clay/10 text-natural-muted uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Year Name</th>
                      <th className="px-5 py-3">Start Date</th>
                      <th className="px-5 py-3">End Date</th>
                      <th className="px-5 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-natural-sand">
                    {academicYears.map(ay => (
                      <tr key={ay.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 font-bold text-slate-700">{ay.name || ay.yearName}</td>
                        <td className="px-5 py-3.5 font-mono text-slate-500">{new Date(ay.startDate).toLocaleDateString()}</td>
                        <td className="px-5 py-3.5 font-mono text-slate-500">{new Date(ay.endDate).toLocaleDateString()}</td>
                        <td className="px-5 py-3.5 text-center">
                          {ay.isCurrent ? (
                            <span className="bg-[#8AA682]/15 text-[#8AA682] px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[9px]">Current</span>
                          ) : (
                            <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[9px]">Past</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {academicYears.length === 0 && (
                      <tr><td colSpan={4} className="p-6 text-center text-natural-muted italic">No academic years registered</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: Action Forms */}
        <div className="bg-white rounded-2xl shadow-sm border border-natural-sand p-6">
          
          {adminTab === 'departments' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-natural-dark border-b border-natural-sand pb-3 mb-4 flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#8AA682]" /> Add New Department
              </h3>
              {formErrors.dept && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.dept}</div>}
              {formSuccess.dept && <div className="mb-4 p-2.5 bg-[#8AA682]/10 border border-[#8AA682]/20 text-[#8AA682] font-bold text-xs rounded-lg">{formSuccess.dept}</div>}
              <form onSubmit={handleDeptSubmit} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-slate-500 mb-1">Department Name <span className="text-rose-500">*</span></label>
                  <input required type="text" value={deptForm.name} onChange={e => setDeptForm(prev => ({...prev, name: e.target.value}))} placeholder="e.g. Computer Science" className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#8AA682]" />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Department Code <span className="text-rose-500">*</span></label>
                  <input required type="text" value={deptForm.code} onChange={e => setDeptForm(prev => ({...prev, code: e.target.value}))} placeholder="e.g. CSE" className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#8AA682] uppercase" />
                </div>
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors">
                  Create Department
                </button>
              </form>
            </div>
          )}

          {adminTab === 'sections' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-natural-dark border-b border-natural-sand pb-3 mb-4 flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#8AA682]" /> Construct Section
              </h3>
              {formErrors.sec && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.sec}</div>}
              {formSuccess.sec && <div className="mb-4 p-2.5 bg-[#8AA682]/10 border border-[#8AA682]/20 text-[#8AA682] font-bold text-xs rounded-lg">{formSuccess.sec}</div>}
              <form onSubmit={handleSecSubmit} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-slate-500 mb-1">Department</label>
                  <select value={secForm.departmentId} onChange={e => setSecForm(prev => ({...prev, departmentId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Academic Year</label>
                  {academicYears.length === 0 ? (
                    <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-bold">
                      ⚠️ Create an Academic Year first to add sections.
                    </div>
                  ) : (
                    <select value={secForm.academicYearId} onChange={e => setSecForm(prev => ({...prev, academicYearId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                      {academicYears.map(ay => <option key={ay.id} value={ay.id}>{ay.name || ay.yearName}</option>)}
                    </select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Semester</label>
                    <input type="number" min="1" max="8" value={secForm.semester} onChange={e => setSecForm(prev => ({...prev, semester: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Capacity</label>
                    <input type="number" min="10" max="200" value={secForm.capacity} onChange={e => setSecForm(prev => ({...prev, capacity: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Section Name (e.g. "A", "B", "Alpha") <span className="text-rose-500">*</span></label>
                  <input required type="text" value={secForm.name} onChange={e => setSecForm(prev => ({...prev, name: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                </div>
                <button type="submit" disabled={academicYears.length === 0} className="w-full py-2.5 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  Create Section
                </button>
              </form>
            </div>
          )}

          {adminTab === 'subjects' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-natural-dark border-b border-natural-sand pb-3 mb-4 flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#8AA682]" /> Define Subject Node
              </h3>
              {formErrors.sub && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.sub}</div>}
              {formSuccess.sub && <div className="mb-4 p-2.5 bg-[#8AA682]/10 border border-[#8AA682]/20 text-[#8AA682] font-bold text-xs rounded-lg">{formSuccess.sub}</div>}
              <form onSubmit={handleSubjectSubmit} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-slate-500 mb-1">Owning Department</label>
                  <select value={subForm.departmentId} onChange={e => setSubForm(prev => ({...prev, departmentId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Subject Name <span className="text-rose-500">*</span></label>
                  <input required type="text" value={subForm.name} onChange={e => setSubForm(prev => ({...prev, name: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Identifier Code <span className="text-rose-500">*</span></label>
                    <input required type="text" value={subForm.code} onChange={e => setSubForm(prev => ({...prev, code: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none uppercase" />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Credit Weight</label>
                    <input type="number" min="1" max="6" value={subForm.credits} onChange={e => setSubForm(prev => ({...prev, credits: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Sem Availability</label>
                    <input type="number" min="1" max="8" value={subForm.semester} onChange={e => setSubForm(prev => ({...prev, semester: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Subject Scope</label>
                    <select value={subForm.type} onChange={e => setSubForm(prev => ({...prev, type: e.target.value as any}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                      <option value="CORE">CORE (Mandatory)</option>
                      <option value="ELECTIVE">ELECTIVE (Opt-in)</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors mt-2">
                  Inject Subject
                </button>
              </form>
            </div>
          )}

          {adminTab === 'users' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-natural-dark border-b border-natural-sand pb-3 mb-4 flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-[#8AA682]" /> Provision User Access
              </h3>
              {formErrors.user && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.user}</div>}
              {formSuccess.user && <div className="mb-4 p-2.5 bg-[#8AA682]/10 border border-[#8AA682]/20 text-[#8AA682] font-bold text-xs rounded-lg">{formSuccess.user}</div>}
              <form onSubmit={handleUserSubmit} className="space-y-4 text-xs font-medium max-h-[600px] overflow-y-auto pr-2">
                
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-4">
                  <label className="block text-slate-500 mb-2 font-bold uppercase tracking-wider text-[10px]">Access Level / Role</label>
                  <select value={userForm.role} onChange={e => setUserForm(prev => ({...prev, role: e.target.value as any}))} className="w-full p-2 rounded border border-slate-200 focus:outline-none font-bold text-slate-700 bg-white">
                    <option value="STUDENT">Student</option>
                    <option value="FACULTY">Faculty</option>
                  </select>
                </div>

                {userForm.role === 'FACULTY' && (
                  <div className="bg-purple-50 p-3 rounded-lg border border-purple-200 mb-4 animate-fade-in">
                    <label className="block text-purple-700 mb-2 font-bold uppercase tracking-wider text-[10px]">Faculty Role</label>
                    <select value={userForm.isHod ? 'HOD' : 'TEACHER'} onChange={e => setUserForm(prev => ({...prev, isHod: e.target.value === 'HOD'}))} className="w-full p-2 rounded border border-purple-200 focus:outline-none font-bold text-purple-900 bg-white">
                      <option value="TEACHER">Instructor (Teacher)</option>
                      <option value="HOD">Head of Department (HOD)</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-slate-500 mb-1">Full Name <span className="text-rose-500">*</span></label>
                  <input required type="text" value={userForm.name} onChange={e => setUserForm(prev => ({...prev, name: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                </div>
                
                {userForm.role !== 'STUDENT' && (
                  <div>
                    <label className="block text-slate-500 mb-1">Login Email <span className="text-rose-500">*</span></label>
                    <input required type="email" value={userForm.email} onChange={e => {
                      setUserForm(prev => ({...prev, email: e.target.value}));
                      setEmailEdited(true);
                    }} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                )}

                {userForm.role === 'STUDENT' && (
                  <div className="space-y-3 animate-fade-in pt-2 border-t border-slate-100">
                    <div className="text-[10px] uppercase font-bold text-natural-muted tracking-wider mb-2">Student Particulars</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">Admission Year <span className="text-rose-500">*</span></label>
                        <input type="number" min="1900" max="2100" required value={userForm.admissionYear} onChange={e => setUserForm(prev => ({...prev, admissionYear: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Current Semester <span className="text-rose-500">*</span></label>
                        <input type="number" min="1" max="8" required value={userForm.currentSemester} onChange={e => setUserForm(prev => ({...prev, currentSemester: Number(e.target.value)}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Academic Year</label>
                      <select value={userForm.academicYearId} onChange={e => setUserForm(prev => ({...prev, academicYearId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                        {academicYears.map(ay => <option key={ay.id} value={ay.id}>{ay.name || ay.yearName}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Department</label>
                      <select value={userForm.departmentId} onChange={e => setUserForm(prev => ({...prev, departmentId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-500 mb-1">Section Assignment</label>
                      <select value={userForm.sectionId} onChange={e => setUserForm(prev => ({...prev, sectionId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                        {sections.filter(s => s.departmentId === userForm.departmentId).map(s => <option key={s.id} value={s.id}>{s.name} (Sem {s.semester})</option>)}
                        {sections.filter(s => s.departmentId === userForm.departmentId).length === 0 && (
                          <option value="" disabled>No sections available</option>
                        )}
                      </select>
                    </div>
                  </div>
                )}

                {userForm.role === 'FACULTY' && (
                  <div className="space-y-3 animate-fade-in pt-2 border-t border-slate-100">
                    <div className="text-[10px] uppercase font-bold text-natural-muted tracking-wider mb-2">Staff Particulars</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 mb-1">Employee ID <span className="text-rose-500">*</span></label>
                        <input required type="text" value={userForm.employeeId} onChange={e => {
                          const val = e.target.value;
                          setUserForm(prev => {
                            const updates: any = { employeeId: val };
                            if (!emailEdited) {
                              updates.email = `${val.toLowerCase()}@nitk.edu.in`;
                            }
                            return {...prev, ...updates};
                          });
                        }} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none uppercase" />
                      </div>
                      <div>
                        <label className="block text-slate-500 mb-1">Assigned Department</label>
                        <select value={userForm.departmentId} onChange={e => setUserForm(prev => ({...prev, departmentId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                          {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors mt-4">
                  Provision Account
                </button>
              </form>
            </div>
          )}

          {adminTab === 'academicYears' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-natural-dark border-b border-natural-sand pb-3 mb-4 flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#8AA682]" /> Create Academic Year
              </h3>
              {formErrors.aca && <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.aca}</div>}
              {formSuccess.aca && <div className="mb-4 p-2.5 bg-[#8AA682]/10 border border-[#8AA682]/20 text-[#8AA682] font-bold text-xs rounded-lg">{formSuccess.aca}</div>}
              <form onSubmit={handleAcaSubmit} className="space-y-4 text-xs font-medium">
                <div>
                  <label className="block text-slate-500 mb-1">Year Name (e.g. "2025-26") <span className="text-rose-500">*</span></label>
                  <input required type="text" value={acaForm.yearName} onChange={e => setAcaForm(prev => ({...prev, yearName: e.target.value}))} placeholder="e.g. 2025-26" className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-[#8AA682]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 mb-1">Start Date <span className="text-rose-500">*</span></label>
                    <input required type="date" value={acaForm.startDate} onChange={e => setAcaForm(prev => ({...prev, startDate: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">End Date <span className="text-rose-500">*</span></label>
                    <input required type="date" value={acaForm.endDate} onChange={e => setAcaForm(prev => ({...prev, endDate: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="isCurrent" checked={acaForm.isCurrent} onChange={e => setAcaForm(prev => ({...prev, isCurrent: e.target.checked}))} className="rounded border-slate-300 text-[#8AA682] focus:ring-[#8AA682]" />
                  <label htmlFor="isCurrent" className="text-slate-600 font-bold">Set as Current Year</label>
                </div>
                <button type="submit" className="w-full py-2.5 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors">
                  Initialize Year
                </button>
              </form>
            </div>
          )}

        </div>

      </div>

      {/* Teacher Edit Modal */}
      {editingTeacherId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-natural-dark text-lg">Edit Faculty details</h3>
              <button onClick={() => setEditingTeacherId(null)} className="text-slate-400 hover:text-slate-600">×</button>
            </div>
            
            <form onSubmit={handleTeacherEditSubmit} className="p-5 space-y-4 text-xs font-medium">
              {formErrors.userList && <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">{formErrors.userList}</div>}
              
              <div>
                <label className="block text-slate-500 mb-1">Full Name</label>
                <input required type="text" value={editTeacherForm.name} onChange={e => setEditTeacherForm(prev => ({...prev, name: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
              </div>
              
              <div>
                <label className="block text-slate-500 mb-1">Email</label>
                <input required type="email" value={editTeacherForm.email} onChange={e => setEditTeacherForm(prev => ({...prev, email: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none" />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">Employee ID (Read Only)</label>
                <input readOnly type="text" value={editTeacherForm.employeeId} className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-400 outline-none" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">Assigned Department</label>
                  <select value={editTeacherForm.departmentId} onChange={e => setEditTeacherForm(prev => ({...prev, departmentId: e.target.value}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Role Type</label>
                  <select value={editTeacherForm.isHod ? 'HOD' : 'TEACHER'} onChange={e => setEditTeacherForm(prev => ({...prev, isHod: e.target.value === 'HOD'}))} className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none">
                    <option value="TEACHER">Instructor</option>
                    <option value="HOD">HOD</option>
                  </select>
                </div>
              </div>
              
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                <input type="checkbox" id="isActive" checked={editTeacherForm.isActive} onChange={e => setEditTeacherForm(prev => ({...prev, isActive: e.target.checked}))} className="rounded border-slate-300 text-[#8AA682] focus:ring-[#8AA682]" />
                <label htmlFor="isActive" className="text-slate-600 font-bold">Account Active</label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setEditingTeacherId(null)} className="px-4 py-2 text-slate-500 hover:text-slate-700 font-bold">Cancel</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#8AA682] text-white font-bold tracking-wide hover:bg-[#728c6a] transition-colors">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
